"use client";

import { useState } from "react";
import Image from "next/image";
import { BadgeCheck, ScanLine } from "lucide-react";
import { cn } from "@/lib/utils";
import type { DeskStudent, LastTapResult } from "../types";

interface VerifiedIdCardProps {
  result: LastTapResult | null;
}

const FOOTER_TONE_CLASSES: Record<LastTapResult["tone"] | "idle", string> = {
  idle: "border-foreground bg-secondary/60 text-muted-foreground",
  success: "border-foreground bg-success/10 text-success",
  warning: "border-foreground bg-warning/10 text-warning",
  error: "border-foreground bg-destructive/10 text-destructive",
  queued: "border-foreground bg-accent text-primary",
};

const LABEL_CLASS =
  "font-teletype text-[9px] font-bold uppercase tracking-widest text-muted-foreground";

function formatYearStatus(yearLevel?: string | null) {
  const raw = (yearLevel ?? "").trim();
  if (!raw) return "—";
  if (/year/i.test(raw)) return raw;
  return `${raw} Year`;
}

function fullName(student: DeskStudent) {
  return (
    `${student.first_name} ${student.last_name}`.trim() || "Unnamed Student"
  );
}

function getInitials(student: DeskStudent) {
  return `${student.first_name.charAt(0)}${student.last_name.charAt(0)}`.toUpperCase();
}

function CardHeaderBand() {
  return (
    <div className="flex items-center gap-2.5 border-b-2 border-foreground bg-primary px-4 py-2.5 text-primary-foreground">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center border-2 border-primary-foreground/70 font-grotesque text-sm font-bold tracking-tight text-primary-foreground">
        CIT
      </span>
      <span className="min-w-0 flex-1 leading-tight">
        <span className="block truncate font-teletype text-[9px] font-bold uppercase tracking-widest text-primary-foreground/80">
          COLLEGE OF INDUSTRIAL TECHNOLOGY
        </span>
        <span className="block font-grotesque text-base font-bold uppercase tracking-wide text-primary-foreground">
          Student Identification Card
        </span>
      </span>
      <span className="hidden shrink-0 border border-primary-foreground/60 px-1.5 py-0.5 font-teletype text-[8px] font-bold uppercase tracking-wider text-primary-foreground sm:inline-flex">
        CIT RFID
      </span>
    </div>
  );
}

function AwaitingScan() {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-6 py-12 text-center">
      <span className="flex h-14 w-14 items-center justify-center border-2 border-dashed border-foreground/40 bg-background">
        <ScanLine className="h-6 w-6 text-muted-foreground/60" />
      </span>
      <p className="font-teletype text-2xs font-bold uppercase tracking-widest text-foreground">
        Ready to scan
      </p>
      <p className="max-w-60 font-press-serif text-xs italic leading-relaxed text-muted-foreground">
        Scan an RFID card, or type a student RFID to look someone up.
      </p>
    </div>
  );
}

function UnknownCard({ identifier }: { identifier: string }) {
  return (
    <div className="px-4 py-4">
      <div className="flex gap-4">
        <div className="flex h-36 w-28 shrink-0 items-center justify-center border-2 border-destructive/40 bg-destructive/10 text-3xl font-black text-destructive/40">
          ?
        </div>
        <div className="min-w-0 flex-1">
          <p className={LABEL_CLASS}>Scan result</p>
          <p className="font-grotesque text-xl font-bold uppercase leading-tight tracking-tight text-destructive">
            ID not found
          </p>
          <p className={cn("mt-2", LABEL_CLASS)}>Scanned ID</p>
          <p className="truncate font-teletype text-sm font-bold text-primary">
            {identifier}
          </p>
          <p className="mt-2 font-press-serif text-xs italic leading-relaxed text-muted-foreground">
            No student record matches this ID. Register the card in the student
            directory, then scan again.
          </p>
        </div>
      </div>
    </div>
  );
}

interface StudentPhotoProps {
  student: DeskStudent;
  photoFailed: boolean;
  onPhotoError: () => void;
}

function StudentPhoto({
  student,
  photoFailed,
  onPhotoError,
}: StudentPhotoProps) {
  const showImage = student.profile_picture_url && !photoFailed;

  return (
    <div className="relative h-36 w-28 shrink-0 overflow-hidden border-2 border-foreground bg-muted">
      {showImage ? (
        <Image
          src={student.profile_picture_url as string}
          alt={fullName(student)}
          fill
          sizes="112px"
          className="object-cover grayscale contrast-125"
          onError={onPhotoError}
        />
      ) : (
        <span className="flex h-full w-full items-center justify-center bg-accent text-2xl font-black text-primary">
          {getInitials(student) || "?"}
        </span>
      )}
      <span className="absolute bottom-0 left-0 bg-foreground px-1.5 py-0.5 font-teletype text-[8px] font-bold uppercase tracking-wider text-background">
        VALID {new Date().getFullYear()}
      </span>
    </div>
  );
}

function StudentDetails({ student }: { student: DeskStudent }) {
  return (
    <div className="min-w-0 flex-1">
      <p className={LABEL_CLASS}>Full Name</p>
      <p className="truncate font-grotesque text-xl font-bold uppercase leading-tight tracking-tight text-foreground">
        {fullName(student)}
      </p>

      <div className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-2">
        <div className="min-w-0">
          <p className={LABEL_CLASS}>Student ID</p>
          <p className="truncate font-teletype text-sm font-bold text-primary">
            {student.student_id ?? "—"}
          </p>
        </div>
        <div className="min-w-0">
          <p className={LABEL_CLASS}>Year Level</p>
          <p className="truncate font-teletype text-xs font-bold uppercase tracking-wider text-foreground">
            {formatYearStatus(student.year_level)}
          </p>
        </div>
      </div>

      <div className="mt-2">
        <p className={LABEL_CLASS}>Program</p>
        <p className="truncate font-teletype text-xs font-bold uppercase tracking-wider text-foreground">
          {student.course_name ?? student.major_name ?? "—"}
        </p>
      </div>
    </div>
  );
}

interface CardBodyProps extends Omit<StudentPhotoProps, "student"> {
  result: LastTapResult | null;
}

function CardBody({ result, photoFailed, onPhotoError }: CardBodyProps) {
  if (!result) return <AwaitingScan />;
  if (!result.student) return <UnknownCard identifier={result.identifier} />;

  return (
    <div className="px-4 py-4">
      <div className="flex gap-4">
        <StudentPhoto
          student={result.student}
          photoFailed={photoFailed}
          onPhotoError={onPhotoError}
        />
        <StudentDetails student={result.student} />
      </div>
    </div>
  );
}

function FooterStrip({ result }: { result: LastTapResult | null }) {
  return (
    <div
      className={cn(
        "flex items-center justify-center gap-1.5 border-t-2 px-4 py-2 text-center font-teletype text-[10px] font-bold uppercase tracking-wider",
        FOOTER_TONE_CLASSES[result?.tone ?? "idle"],
      )}
    >
      <BadgeCheck className="h-4 w-4 shrink-0" />
      {result ? result.message : "No one has scanned yet"}
    </div>
  );
}

export default function VerifiedIdCard({ result }: VerifiedIdCardProps) {
  const [photoFailed, setPhotoFailed] = useState(false);

  return (
    <div className="overflow-hidden border-2 border-foreground bg-card press-shadow">
      <CardHeaderBand />
      <CardBody
        result={result}
        photoFailed={photoFailed}
        onPhotoError={() => setPhotoFailed(true)}
      />
      <FooterStrip result={result} />
    </div>
  );
}
