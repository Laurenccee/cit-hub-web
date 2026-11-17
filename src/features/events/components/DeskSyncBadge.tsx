"use client";

import { CloudOff, RefreshCw, Wifi } from "lucide-react";
import { cn } from "@/lib/utils";
import type { DeskSyncStatus } from "../types";

function syncLabel({ online, pending, syncing }: DeskSyncStatus) {
  const queued = `${pending} scan${pending === 1 ? "" : "s"}`;
  if (!online) {
    return pending > 0 ? `Offline — ${queued} saved` : "Offline — scans are saved here";
  }
  if (syncing) return "Syncing saved scans…";
  if (pending > 0) return `${queued} waiting to sync`;
  return "Online";
}

function SyncIcon({ status }: { status: DeskSyncStatus }) {
  const { online, syncing } = status;
  const className = cn("h-3.5 w-3.5", syncing && online && "animate-spin");
  if (!online) return <CloudOff className={className} />;
  return syncing ? <RefreshCw className={className} /> : <Wifi className={className} />;
}

function syncTone({ online, pending }: DeskSyncStatus) {
  if (!online) return "border-warning bg-warning/10 text-warning";
  if (pending > 0) return "border-primary bg-accent text-primary";
  return "border-foreground bg-background text-muted-foreground";
}

function cacheTitle(rosterSyncedAt: DeskSyncStatus["rosterSyncedAt"]) {
  return rosterSyncedAt
    ? `Student list saved ${new Date(rosterSyncedAt).toLocaleString()}`
    : "Student list not saved on this device yet";
}

/**
 * Connectivity + queue readout for the check-in desk. Taps keep working while
 * offline, so the badge exists to make that visible rather than to warn.
 */
export default function DeskSyncBadge({
  status,
  className,
}: {
  status: DeskSyncStatus;
  className?: string;
}) {
  const { rosterSyncedAt } = status;

  return (
    <span
      title={cacheTitle(rosterSyncedAt)}
      className={cn(
        "inline-flex items-center gap-1.5 border-2 px-2 py-0.5 font-teletype text-[10px] font-bold uppercase tracking-wider",
        syncTone(status),
        className,
      )}
    >
      <SyncIcon status={status} />
      {syncLabel(status)}
    </span>
  );
}
