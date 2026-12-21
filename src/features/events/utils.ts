/**
 * Canonical form of a card UID: trimmed, separators stripped, upper-cased.
 * Used as the cache key so a card resolves the same way offline and online.
 */
export function normalizeUid(cardUid: string) {
  return cardUid.trim().replace(/[\s:.-]/g, "").toUpperCase();
}

/**
 * Every spelling a card UID might arrive in: as scanned, upper-cased, and
 * compacted. Shared by the server lookup and the offline roster cache so both
 * resolve the same card.
 */
export function uidVariants(cardUid: string) {
  const raw = cardUid.trim();
  return Array.from(new Set([raw, raw.toUpperCase(), normalizeUid(raw)]));
}

/**
 * Idempotency key for one tap, generated on the device so a replay can be
 * recognised as the same tap. `crypto.randomUUID` needs a secure context, and
 * a kiosk may be served over plain HTTP on a LAN address, so fall back to
 * `getRandomValues` and finally to a timestamp+counter.
 */
export function createClientId() {
  if (typeof crypto !== "undefined") {
    if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
    if (typeof crypto.getRandomValues === "function") {
      const bytes = crypto.getRandomValues(new Uint8Array(16));
      return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
    }
  }
  return `tap-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Subscribes to `event_attendance` changes for one event. Realtime is an
 * enhancement over each caller's poll, so the Supabase client is loaded on
 * demand to keep it out of the route's first-load JS. Returns an unsubscribe
 * function; callers keep owning their own debouncer and poll.
 */
export function subscribeToAttendance(
  eventId: string,
  channelName: string,
  onChange: () => void,
): () => void {
  let cancelled = false;
  let unsubscribe: (() => void) | undefined;

  void import("@/lib/supabase/client").then(({ createClient }) => {
    if (cancelled) return;
    const supabase = createClient();
    const channel = supabase
      .channel(`${channelName}:${eventId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "event_attendance",
          filter: `event_id=eq.${eventId}`,
        },
        onChange,
      )
      .subscribe();
    unsubscribe = () => void supabase.removeChannel(channel);
  });

  return () => {
    cancelled = true;
    unsubscribe?.();
  };
}

/**
 * Trailing-edge debouncer for realtime bursts. `window` is only touched when
 * the returned functions run, so this is safe to import from server code.
 */
export function createDebouncer(delay = 300) {
  let timer: number | null = null;

  const cancel = () => {
    if (timer !== null) {
      window.clearTimeout(timer);
      timer = null;
    }
  };

  const schedule = (callback: () => void) => {
    cancel();
    timer = window.setTimeout(() => {
      timer = null;
      callback();
    }, delay);
  };

  return { schedule, cancel };
}
