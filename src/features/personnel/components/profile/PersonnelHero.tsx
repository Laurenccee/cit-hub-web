"use client";

import type { ReactNode } from "react";
import Image from "next/image";
import { Building2, Hash, Phone, User } from "lucide-react";
import { PersonnelHeroProps } from "../../types";

function MetaCell({
  label,
  icon,
  children,
}: {
  label: string;
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="min-w-0 px-4 py-3">
      <p className="font-teletype text-micro font-bold uppercase tracking-label-wider text-muted-foreground">
        {label}
      </p>
      <div className="mt-1 flex min-w-0 items-center gap-1.5 font-teletype text-xs font-bold uppercase tracking-label-wide text-foreground">
        {icon}
        <span className="min-w-0 truncate leading-tight">{children}</span>
      </div>
    </div>
  );
}

/**
 * The dossier front page: slug banner with the designation stamp and service
 * status, the portrait plate beside the nameplate, and a dateline strip of the
 * real record fields.
 */
export default function PersonnelHero({
  personnel,
  rankName,
  designationName,
}: PersonnelHeroProps) {
  const fullName = `${personnel.first_name} ${personnel.last_name}`.trim();

  return (
    <section className="border-4 border-foreground bg-card press-shadow-heavy">
      {/* SLUG BANNER */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-foreground bg-foreground px-4 py-2 text-background">
        <div className="flex min-w-0 items-center gap-2">
          <span className="shrink-0 bg-primary px-2 py-0.5 font-teletype text-micro font-bold uppercase tracking-label-wider text-primary-foreground">
            Faculty Dossier
          </span>
          <span className="truncate font-teletype text-micro font-bold uppercase tracking-label-wider text-background/80">
            {designationName ?? "Faculty"}
          </span>
        </div>
        {typeof personnel.is_active === "boolean" ? (
          <span className="flex items-center gap-1.5 border-2 border-background/50 px-2 py-0.5 font-teletype text-micro font-bold uppercase tracking-label-wider text-background">
            <span
              className={`h-2 w-2 shrink-0 border-2 border-background ${
                personnel.is_active ? "bg-success" : "bg-destructive"
              }`}
            />
            {personnel.is_active ? "Active" : "Inactive"}
          </span>
        ) : null}
      </div>

      {/* PORTRAIT PLATE + NAMEPLATE */}
      <div className="grid border-b-2 border-foreground sm:grid-cols-[220px_minmax(0,1fr)]">
        <div className="relative h-64 overflow-hidden border-b-2 border-foreground bg-foreground sm:h-56 sm:border-r-2 sm:border-b-0">
          {personnel.profile_picture_url ? (
            <Image
              src={personnel.profile_picture_url}
              alt={fullName || "Faculty portrait"}
              fill
              priority
              className="object-cover grayscale contrast-125"
              sizes="(max-width: 640px) 100vw, 220px"
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center">
              <User className="h-16 w-16 text-background/30" strokeWidth={1.5} />
            </div>
          )}
          <div className="press-halftone pointer-events-none absolute inset-0 opacity-40" />
        </div>

        <div className="flex min-w-0 flex-col justify-center gap-2 p-4 sm:p-6">
          <p className="font-teletype text-micro font-bold uppercase tracking-label-wider text-primary">
            {rankName ?? "Instructor"}
          </p>
          <h1 className="font-grotesque text-3xl font-bold uppercase leading-none tracking-tight text-foreground sm:text-4xl">
            {fullName}
          </h1>
          <p className="flex min-w-0 items-center gap-1.5 font-teletype text-micro font-bold uppercase tracking-label-wide text-muted-foreground">
            <Building2 className="h-3.5 w-3.5 shrink-0 text-primary" />
            <span className="truncate">{personnel.office || "Office not on file"}</span>
          </p>
        </div>
      </div>

      {/* DATELINE STRIP */}
      <div className="grid divide-y-2 divide-foreground sm:grid-cols-3 sm:divide-x-2 sm:divide-y-0">
        <MetaCell
          label="Employee ID"
          icon={<Hash className="h-3.5 w-3.5 shrink-0 text-primary" />}
        >
          {personnel.employee_id || "Not on file"}
        </MetaCell>
        <MetaCell
          label="Office of Record"
          icon={<Building2 className="h-3.5 w-3.5 shrink-0 text-primary" />}
        >
          {personnel.office || "Not on file"}
        </MetaCell>
        <MetaCell
          label="Directory Contact"
          icon={<Phone className="h-3.5 w-3.5 shrink-0 text-primary" />}
        >
          {personnel.contact_number || "Not on file"}
        </MetaCell>
      </div>
    </section>
  );
}
