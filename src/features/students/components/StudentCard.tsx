import Image from "next/image";
import { HugeiconsIcon } from "@hugeicons/react";
import { UserIcon } from "@hugeicons/core-free-icons";
import { Card } from "@/components/ui/card";
import type { StudentPreviewData } from "../types";

function StudentPhoto({
  url,
  alt,
}: {
  url: string | null | undefined;
  alt: string;
}) {
  return (
    <div className="relative h-44 overflow-hidden border-b-2 border-foreground bg-foreground grayscale contrast-125">
      {url ? (
        <Image
          src={url}
          alt={alt}
          fill
          loading="eager"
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

function RecordRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-2">
      <span className="shrink-0 text-muted-foreground">{label}:</span>
      <span className="truncate font-bold text-foreground">{value}</span>
    </div>
  );
}

/**
 * The directory-style student card shown in the edit dialog's proof sheet.
 * Mirrors `PersonnelCard` so both edit surfaces preview the same way.
 */
export default function StudentCard({ data }: { data: StudentPreviewData }) {
  const firstName = data.first_name?.trim() ?? "";
  const lastName = data.last_name?.trim() ?? "";
  const fullName = `${firstName} ${lastName}`.trim();

  return (
    <Card className="flex flex-col justify-between gap-0 py-0 press-shadow">
      <div>
        {/* SLUG BANNER — year stamp + programme */}
        <div className="flex items-center justify-between gap-2 border-b-2 border-foreground bg-foreground px-3 py-1.5 font-teletype text-[11px] uppercase tracking-widest text-background">
          <span className="shrink-0 bg-primary px-1.5 py-0.5 font-bold text-primary-foreground">
            {data.year_level ?? "Student"}
          </span>
          <span className="min-w-0 truncate text-background/80">
            {data.course_code ? `${data.course_code} • Directory` : "Campus directory"}
          </span>
        </div>

        <StudentPhoto
          url={data.profile_picture_url}
          alt={fullName || "Student portrait"}
        />

        <div className="p-4">
          <div className="mb-1 font-teletype text-[10px] font-bold uppercase tracking-widest text-primary">
            {data.course ?? "No course on file"}
          </div>

          <h3 className="mb-2 font-grotesque text-2xl font-bold uppercase leading-tight tracking-tight text-foreground">
            {fullName || "Unnamed student"}
          </h3>

          <div className="mb-2 font-teletype text-[10px] uppercase tracking-wide text-muted-foreground">
            {data.student_id ? `Student ID ${data.student_id}` : "Student ID pending"}
          </div>

          <p className="mb-3 line-clamp-3 font-press-serif text-sm leading-relaxed text-foreground">
            {data.major ? `Major in ${data.major}` : "No major on file."}
          </p>

          {/* RECORD BLOCK */}
          <div className="space-y-1 border-y border-foreground bg-background px-2 py-2 font-teletype text-xs">
            <RecordRow label="YEAR" value={data.year_level || "—"} />
            <RecordRow
              label="SECTION"
              value={data.section ? `Section ${data.section}` : "—"}
            />
            <RecordRow label="CONTACT" value={data.contact_number || "—"} />
            <RecordRow
              label="CARD"
              value={data.rfid_uid ? `UID: ${data.rfid_uid}` : "Not linked"}
            />
          </div>
        </div>
      </div>
    </Card>
  );
}
