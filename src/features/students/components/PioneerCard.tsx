import Image from "next/image";
import { HugeiconsIcon } from "@hugeicons/react";
import { UserIcon } from "@hugeicons/core-free-icons";
import { Card } from "@/components/ui/card";
import { formatDate } from "@/utils/formatters";
import type { PioneerRecord } from "../types";

function PioneerPhoto({ url, alt }: { url: string | null; alt: string }) {
  return (
    <div className="relative h-44 overflow-hidden border-b-2 border-foreground bg-foreground grayscale contrast-125">
      {url ? (
        <Image
          src={url}
          alt={alt}
          fill
          className="object-cover"
          sizes="(max-width: 640px) 100vw, (max-width: 1200px) 50vw, 380px"
        />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center">
          <HugeiconsIcon
            icon={UserIcon}
            className="h-14 w-14 text-background/30"
            strokeWidth={1.5}
          />
        </div>
      )}
      <div className="press-halftone pointer-events-none absolute inset-0 opacity-40" />
    </div>
  );
}

/** One label / value line in the card's record block. Wraps instead of clipping. */
function RecordRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3">
      <span className="shrink-0 text-muted-foreground">{label}:</span>
      <span className="min-w-0 break-words text-right font-bold text-foreground">
        {value}
      </span>
    </div>
  );
}

/**
 * One seat in the public Pioneers register: a row from `pioneers` joined to the
 * student it belongs to. There is no bench number or mandate because the
 * database does not record one.
 */
export default function PioneerCard({ pioneer }: { pioneer: PioneerRecord }) {
  const fullName = `${pioneer.firstName} ${pioneer.lastName}`.trim();
  const programme = pioneer.courseCode ?? pioneer.course;

  return (
    <Card className="flex flex-col justify-between gap-0 py-0 press-shadow">
      <div>
        {/* SLUG BANNER — corps stamp + student ID */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-foreground bg-foreground px-3 py-1.5 font-teletype text-[11px] uppercase tracking-widest text-background">
          <span className="shrink-0 bg-primary px-1.5 py-0.5 font-bold text-primary-foreground">
            Pioneer
          </span>
          <span className="min-w-0 break-words text-background/80">
            {pioneer.studentId
              ? `Student ID ${pioneer.studentId}`
              : "Student ID pending"}
          </span>
        </div>

        <PioneerPhoto
          url={pioneer.photoUrl}
          alt={fullName || "Pioneer portrait"}
        />

        <div className="p-4">
          <div className="mb-1 break-words font-teletype text-[10px] font-bold uppercase tracking-widest text-primary">
            {pioneer.position}
          </div>

          <h3 className="mb-1 break-words font-grotesque text-2xl font-bold uppercase leading-tight tracking-tight text-foreground">
            {fullName || "Unnamed pioneer"}
          </h3>

          <div className="mb-3 break-words font-teletype text-[10px] uppercase tracking-wide text-muted-foreground">
            {pioneer.yearLevel}
            {programme ? ` • ${programme}` : ""}
          </div>

          {/* RECORD BLOCK */}
          <div className="space-y-1 border-y border-foreground bg-background px-2 py-2 font-teletype text-xs">
            <RecordRow label="MAJOR" value={pioneer.major ?? "—"} />
            <RecordRow
              label="SECTION"
              value={pioneer.section ? `Section ${pioneer.section}` : "—"}
            />
            <RecordRow
              label="ENROLLED"
              value={pioneer.enrolledAt ? formatDate(pioneer.enrolledAt) : "—"}
            />
            <RecordRow label="TERM" value={pioneer.academicYear} />
          </div>
        </div>
      </div>
    </Card>
  );
}
