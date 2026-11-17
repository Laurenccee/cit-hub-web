"use client";

import Image from "next/image";
import Link from "next/link";
import { HugeiconsIcon } from "@hugeicons/react";
import { UserIcon } from "@hugeicons/core-free-icons";
import { Skeleton } from "@/components/ui/skeleton";
import { Card } from "@/components/ui/card";
import { useAuth } from "@/features/auth/hooks/useAuth";
import type {
  Designation,
  EducationEntry,
  PersonnelCardProps,
  Rank,
} from "../types";

function resolveName(
  embedded: { name: string } | null | undefined,
  list: { id: string; name: string }[],
  id: string | null | undefined,
) {
  return embedded?.name ?? list.find((item) => item.id === id)?.name ?? null;
}

function PersonnelPhoto({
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

function PersonName({ first, last }: { first: string; last: string }) {
  if (!first && !last) return <Skeleton className="h-6 w-3/4" />;
  return (
    <h3 className="mb-2 font-grotesque text-2xl font-bold uppercase leading-tight tracking-tight text-foreground transition-colors">
      {first} {last}
    </h3>
  );
}

/** One press-serif line summarising the highest academic credential on file. */
function credentialLine(education: EducationEntry | undefined) {
  if (!education?.degree) return null;
  const parts = [
    education.major ? `${education.degree} • ${education.major}` : education.degree,
  ];
  if (education.institution) {
    parts.push(
      education.onGoing || !education.yearGraduated
        ? education.institution
        : `${education.institution}, ${education.yearGraduated}`,
    );
  }
  return parts.join(" — ");
}

export default function PersonnelCard({
  data,
  ranks,
  designations,
  editTarget,
  actions,
}: PersonnelCardProps) {
  const { isAdmin, isFaculty } = useAuth();
  const canEdit = !!editTarget && (isAdmin || isFaculty);

  const firstName = data.first_name?.trim() ?? "";
  const lastName = data.last_name?.trim() ?? "";
  const rankName = resolveName(data.ranks, ranks, data.rank_id);
  const designationName = resolveName(
    data.designations,
    designations,
    data.designation_id,
  );
  const featuredEdu =
    data.education.find((entry) => entry.onGoing) ?? data.education.at(-1);
  const credential = credentialLine(featuredEdu);
  const employeeId = data.employee_id ?? null;
  const profileId = data.id ?? editTarget?.id;

  return (
    <Card className="flex flex-col justify-between gap-0 py-0 press-shadow">
      <div>
        {/* SLUG BANNER — rank stamp + office of record */}
        <div className="flex items-center justify-between gap-2 border-b-2 border-foreground bg-foreground px-3 py-1.5 font-teletype text-[11px] uppercase tracking-widest text-background">
          <span className="shrink-0 bg-primary px-1.5 py-0.5 font-bold text-primary-foreground">
            {rankName ?? "Faculty"}
          </span>
          <span className="min-w-0 truncate text-background/80">
            Office: {data.office ?? "Unassigned"}
          </span>
        </div>

        <PersonnelPhoto
          url={data.profile_picture_url}
          alt={firstName || lastName ? `${firstName} ${lastName}` : "Faculty portrait"}
        />

        <div className="p-4">
          {/* DESK / CHAIR EYEBROW */}
          <div className="mb-1 font-teletype text-[10px] font-bold uppercase tracking-widest text-primary">
            {designationName ?? "General Faculty"}
          </div>

          <PersonName first={firstName} last={lastName} />

          <div className="mb-2 font-teletype text-[10px] uppercase tracking-wide text-muted-foreground">
            {employeeId ? `Employee ID ${employeeId}` : "Employee ID pending"}
          </div>

          <p className="mb-3 line-clamp-3 font-press-serif text-sm leading-relaxed text-foreground">
            {credential ?? "No academic credentials on record."}
          </p>

          {/* RECORD BLOCK */}
          <div className="space-y-1 border-y border-foreground bg-background px-2 py-2 font-teletype text-xs">
            <div className="flex justify-between gap-2">
              <span className="shrink-0 text-muted-foreground">OFFICE:</span>
              <span className="truncate font-bold text-foreground">
                {data.office || "—"}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="shrink-0 text-muted-foreground">CONTACT:</span>
              <span className="truncate font-bold text-primary">
                {data.contact_number || "—"}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* WIRE ACTIONS — view profile with the edit control on its right */}
      {(profileId || canEdit) && (
        <div className="mt-auto flex items-center gap-2 p-4 pt-0">
          {profileId && (
            <Link
              href={`/personnel/${profileId}`}
              className="block min-w-0 flex-1 border-2 border-foreground bg-foreground py-2 text-center font-teletype text-xs font-bold uppercase tracking-widest text-background transition-colors hover:border-primary hover:bg-primary hover:text-primary-foreground"
            >
              View Profile &amp; Consultation
            </Link>
          )}
          {canEdit && actions}
        </div>
      )}
    </Card>
  );
}
