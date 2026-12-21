"use client";

import Link from "next/link";
import { ChevronLeft, MapPin, ScanLine } from "lucide-react";
import { LiveDot } from "@/components/shared/LiveDot";
import { PanelHeader } from "@/components/shared/PanelHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { HugeiconsIcon } from "@hugeicons/react";
import { RotateCcw } from "@hugeicons/core-free-icons";
import type {
  DeskCheckin,
  DeskDirection,
  EventAttendance,
  EventItem,
  ScanState,
} from "../types";
import LiveEntryRoster from "./LiveEntryRoster";
import VerifiedIdCard from "./VerifiedIdCard";
import DeskSyncBadge from "./DeskSyncBadge";
import { useScanTerminal } from "../hooks/useScanTerminal";

interface GateTerminalProps {
  event: EventItem;
  mode: DeskDirection;
  initialCheckins: DeskCheckin[];
  initialAttendance: EventAttendance;
}

function statusPill(
  scan: ScanState,
  isLogin: boolean,
): { text: string; className: string } {
  switch (scan.kind) {
    case "processing":
      return {
        text: "READING ID CARD…",
        className: "border-primary bg-accent text-primary",
      };
    case "success":
      return {
        text: `${isLogin ? "CHECKED IN" : "CHECKED OUT"} • READY FOR THE NEXT STUDENT`,
        className: "border-success bg-success/10 text-success",
      };
    case "warning":
      return {
        text: "NOT RECORDED • SEE THE MESSAGE BELOW",
        className: "border-warning bg-warning/10 text-warning",
      };
    case "queued":
      return {
        text: "OFFLINE • SAVED ON THIS DEVICE",
        className: "border-primary bg-accent text-primary",
      };
    case "error":
      return {
        text: "SCAN FAILED • TRY AGAIN",
        className: "border-destructive bg-destructive/10 text-destructive",
      };
    case "idle":
    default:
      return {
        text: "READY TO SCAN",
        className: "border-foreground/40 bg-background text-muted-foreground",
      };
  }
}

export default function GateTerminal({
  event,
  mode,
  initialCheckins,
  initialAttendance,
}: GateTerminalProps) {
  const isLogin = mode === "in";

  const {
    scan,
    manualUid,
    setManualUid,
    checkins,
    attendance,
    syncStatus,
    lastResult,
    handleManualSubmit,
    resetTerminal,
    removeCheckin,
  } = useScanTerminal({
    eventId: event.id,
    direction: mode,
    initialCheckins,
    initialAttendance,
  });

  const pill = statusPill(scan, isLogin);
  const locationLabel = (event.location ?? "CIT Campus").toUpperCase();
  const digits = String(attendance.total).padStart(3, "0").split("");

  return (
    <div className="flex flex-col gap-6">
      <section className="border-4 border-foreground bg-card press-shadow-heavy">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-foreground bg-foreground px-3 py-2 text-background sm:px-4">
          <span className="flex items-center gap-2 font-teletype text-2xs font-bold uppercase tracking-widest">
            <span className="bg-primary px-1.5 py-0.5 text-primary-foreground">
              ATTENDANCE SCANNER
            </span>
            <span>{isLogin ? "CHECK-IN MODE" : "CHECK-OUT MODE"}</span>
          </span>
          <span className="font-teletype text-[9px] uppercase tracking-widest text-background/70">
            EVENT: {event.slug.toUpperCase()} • {locationLabel}
          </span>
        </div>

        <div className="flex flex-col gap-5 p-4 sm:p-6 lg:flex-row lg:items-stretch lg:justify-between">
          <div className="min-w-0">
            <Link
              href="/events"
              className="inline-flex items-center gap-1 font-teletype text-2xs font-bold uppercase tracking-widest text-muted-foreground transition-colors hover:text-primary"
            >
              <ChevronLeft className="h-3 w-3" />
              Back to events
            </Link>

            <h2 className="mt-2 font-grotesque text-3xl font-bold uppercase leading-[0.95] tracking-tight text-foreground sm:text-4xl">
              {event.title}
            </h2>

            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-foreground pb-2 font-teletype text-[10px] uppercase tracking-widest text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3 w-3 text-primary" />
                {locationLabel}
              </span>
              <span className="text-foreground/40">•</span>
              <span>{isLogin ? "Check-in list" : "Check-out list"}</span>
              <span className="ml-auto font-bold text-foreground">
                Event ID {event.id.slice(0, 6).toUpperCase()}
              </span>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-3">
              <DeskSyncBadge status={syncStatus} />
              <Link
                href={
                  isLogin
                    ? `/events/${event.slug}/logout`
                    : `/events/${event.slug}/login`
                }
                className="border-b-2 border-primary px-1 py-0.5 font-teletype text-[10px] font-bold uppercase tracking-widest text-primary transition-colors hover:bg-primary hover:text-primary-foreground"
              >
                {isLogin ? "Switch to check-out →" : "Switch to check-in →"}
              </Link>
            </div>
          </div>

          <div className="w-full shrink-0 border-2 border-foreground bg-background px-4 py-3 lg:w-64">
            <div className="flex items-center justify-between gap-2 border-b border-foreground pb-1 font-teletype text-[9px] uppercase tracking-widest text-muted-foreground">
              <span>Total on record</span>
              <span className="inline-flex items-center gap-1.5 font-bold text-primary">
                <LiveDot size="sm" />
                Live
              </span>
            </div>

            <div className="my-2 flex items-center justify-center gap-1.5">
              {digits.map((digit, index) => (
                <span
                  key={index}
                  className={cn(
                    "nixie-digit border-2 border-foreground px-2.5 py-1 font-teletype text-3xl font-bold sm:text-4xl",
                    index === digits.length - 1 && "text-primary",
                  )}
                >
                  {digit}
                </span>
              ))}
            </div>

            <div className="text-center font-teletype text-[9px] uppercase tracking-widest text-muted-foreground">
              Students scanned at this event
            </div>
            <div className="mt-2 flex items-center justify-between border-t border-foreground/30 pt-1.5 font-teletype text-[9px] font-bold uppercase tracking-wider">
              <span className="text-foreground">
                Checked in {attendance.present.toLocaleString()}
              </span>
              <span className="text-muted-foreground">
                Checked out {attendance.departed.toLocaleString()}
              </span>
            </div>
          </div>
        </div>
      </section>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,460px)_minmax(0,1fr)]">
        {/* ── SCANNER COLUMN ────────────────────────────────────────────── */}
        <Card className="gap-0 py-0">
          <PanelHeader
            tone="crimson"
            title={isLogin ? "Check-In Desk" : "Check-Out Desk"}
            subtitle="ID scanner"
            actions={
              <Badge variant="outline" size="sm" className="bg-background text-primary">
                Scanner online
              </Badge>
            }
          />

          <div className="flex flex-col gap-4 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span
                aria-live="polite"
                className={cn(
                  "inline-flex items-center border-2 px-2.5 py-1 font-teletype text-2xs font-bold uppercase tracking-widest",
                  pill.className,
                )}
              >
                {pill.text}
              </span>
              <span className="font-teletype text-3xs uppercase tracking-widest text-muted-foreground">
                Mode: {isLogin ? "check-in" : "check-out"}
              </span>
            </div>

            <VerifiedIdCard result={lastResult} />

            <Button type="button" variant="outline" size="lg" onClick={resetTerminal}>
              <HugeiconsIcon icon={RotateCcw} />
              Clear and reset
            </Button>

            <form
              onSubmit={handleManualSubmit}
              className="border-t-2 border-foreground pt-3"
            >
              <Label htmlFor="manual-uid" className="mb-1">
                Enter a student ID by hand
              </Label>
              <div className="flex gap-1.5">
                <Input
                  id="manual-uid"
                  value={manualUid}
                  onChange={(e) => setManualUid(e.target.value)}
                  placeholder="CIT ID (E.G. CIT-2023-8812)"
                  aria-label="Manual student ID or card UID"
                  className="font-bold uppercase tracking-wider"
                />
                <Button type="submit" size="lg" disabled={!manualUid.trim()}>
                  Submit
                </Button>
              </div>
            </form>

            {scan.kind === "idle" && !lastResult && (
              <p className="flex items-center justify-center gap-2 border-t border-dashed border-foreground/30 pt-3 font-teletype text-2xs uppercase tracking-wider text-muted-foreground">
                <ScanLine className="h-3.5 w-3.5" />
                Waiting for the ID scanner…
              </p>
            )}
          </div>
        </Card>

        {/* ── ROSTER COLUMN ─────────────────────────────────────────────── */}
        <LiveEntryRoster
          checkins={checkins}
          totalRecords={attendance.total}
          eventSlug={event.slug}
          onDelete={removeCheckin}
        />
      </div>
    </div>
  );
}
