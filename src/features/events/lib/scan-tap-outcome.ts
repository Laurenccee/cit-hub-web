import type {
  DeskCheckinRecord,
  DeskCheckinResult,
  DeskDirection,
  DeskStudent,
  LastTapResult,
  ScanState,
} from "../types";

type AppliedTapResult = DeskCheckinResult & { record: DeskCheckinRecord; student: DeskStudent };

export interface TapOutcome {
  scan: ScanState;
  lastResult: LastTapResult;
}

export type ReplayVerdict = "synced" | "rejected" | "retry";

const TRANSPORT_MESSAGE_RE =
  /\b(failed to fetch|network\s?error|network request failed|load failed|fetch failed|internet disconnected|err_network|err_internet_disconnected|econnrefused|econnreset|etimedout|enotfound)\b/i;

const NEXT_PROD_DIGEST_RE = /an error occurred in the server components render/i;

/**
 * Distinguish a client/network transport failure from a thrown server-action
 * error so server bugs surface to the operator and do not poison the offline
 * retry queue.
 */
export function isTransportError(
  error: unknown,
  isOnline: boolean = typeof navigator !== "undefined" ? navigator.onLine : true,
): boolean {
  if (!isOnline) return true;
  if (error == null) return false;
  if (typeof error === "object" && "digest" in error && error.digest) {
    return false;
  }
  if (error instanceof TypeError) return true;

  const message =
    error instanceof Error
      ? error.message
      : typeof error === "string"
        ? error
        : "";
  return TRANSPORT_MESSAGE_RE.test(message);
}

/** Build a clear operator-facing error message from a thrown server exception. */
export function formatServerTapError(error: unknown): string {
  const raw =
    error instanceof Error
      ? error.message.trim()
      : typeof error === "string"
        ? error.trim()
        : "";

  if (!raw || NEXT_PROD_DIGEST_RE.test(raw)) {
    return "Server error while recording scan. Please try again or contact an administrator.";
  }
  return raw;
}

/** Build the error outcome shown on the gate when a live tap fails server-side. */
export function buildServerErrorOutcome(
  error: unknown,
  identifier: string,
  student: DeskStudent | null = null,
  at: string = new Date().toISOString(),
): TapOutcome {
  const message = formatServerTapError(error);
  return {
    scan: { kind: "error", message },
    lastResult: {
      student,
      identifier,
      message,
      tone: "error",
      at,
    },
  };
}

/** A write that succeeded and returned both the record and the student. */
export function isAppliedTap(result: DeskCheckinResult): result is AppliedTapResult {
  return Boolean(result.success && result.record && result.student);
}

function isRejectedTap(result: DeskCheckinResult) {
  return Boolean(result.alreadyInside || result.noActiveVisit);
}

/** Applied taps that belong to the event currently on screen. */
export function isAppliedForEvent(
  result: DeskCheckinResult,
  eventId: string,
): result is AppliedTapResult {
  return isAppliedTap(result) && result.record.event_id === eventId;
}

function buildSuccessOutcome(
  result: AppliedTapResult,
  identifier: string,
  direction: DeskDirection,
): TapOutcome {
  const { record, student, message } = result;
  return {
    scan: { kind: "success", message, direction },
    lastResult: {
      student,
      identifier,
      message,
      tone: "success",
      at: (direction === "in" ? record.check_in : record.check_out) ?? record.created_at,
    },
  };
}

function buildFailureOutcome(result: DeskCheckinResult, identifier: string): TapOutcome {
  const tone = isRejectedTap(result) ? "warning" : "error";
  const { message } = result;
  return {
    scan: { kind: tone, message },
    lastResult: {
      student: result.student ?? null,
      identifier,
      message,
      tone,
      at: new Date().toISOString(),
    },
  };
}

/** What the gate shows for one server answer: success, duplicate or error. */
export function buildTapOutcome(
  result: DeskCheckinResult,
  identifier: string,
  direction: DeskDirection,
): TapOutcome {
  return isAppliedTap(result)
    ? buildSuccessOutcome(result, identifier, direction)
    : buildFailureOutcome(result, identifier);
}

/** How a replayed tap should be treated: drop it, drop it as hopeless, or keep it. */
export function classifyReplay(result: DeskCheckinResult): ReplayVerdict {
  if (result.success) return "synced";
  return isRejectedTap(result) ? "rejected" : "retry";
}

export type QueuedTapAttempt =
  | { kind: "result"; result: DeskCheckinResult }
  | { kind: "unreachable" }
  | { kind: "server_error"; reason: string };

/**
 * Execute one queued tap replay and classify any thrown rejection into
 * `unreachable` (transport outage -> keep queued) vs `server_error` (server bug
 * -> move to dead-letter so later taps proceed).
 */
export async function attemptQueuedTap<T extends { id: string }>(
  tap: T,
  send: (tap: T) => Promise<DeskCheckinResult>,
  isOnline?: boolean,
): Promise<QueuedTapAttempt> {
  try {
    const result = await send(tap);
    return { kind: "result", result };
  } catch (error) {
    console.error("Failed to replay queued desk tap:", tap.id, error);
    if (isTransportError(error, isOnline)) {
      return { kind: "unreachable" };
    }
    return { kind: "server_error", reason: formatServerTapError(error) };
  }
}
