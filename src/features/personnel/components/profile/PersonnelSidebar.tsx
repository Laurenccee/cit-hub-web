"use client";

import { Share2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { PanelHeader } from "@/components/shared/PanelHeader";
import { CardEmptyState } from "@/components/shared/CardEmptyState";
import { PersonnelSidebarProps } from "../../types";

const CHANNELS = [
  { key: "facebook", label: "Facebook" },
  { key: "twitter", label: "Twitter / X" },
  { key: "instagram", label: "Instagram" },
  { key: "linkedin", label: "LinkedIn" },
] as const;

function DetailRow({
  label,
  value,
  accent,
}: {
  label: string;
  value: string;
  accent?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-foreground/20 py-2 last:border-b-0">
      <dt className="font-teletype text-[10px] font-bold uppercase tracking-label-wider text-muted-foreground">
        {label}
      </dt>
      <dd
        className={`min-w-0 truncate text-sm font-semibold ${
          accent ? "text-primary" : "text-foreground"
        }`}
      >
        {value}
      </dd>
    </div>
  );
}

/** The dossier record rail: senate record fields and the linked channels. */
export default function PersonnelSidebar({
  personnel,
  rankName,
  designationName,
}: PersonnelSidebarProps) {
  const social = personnel.social_media ?? {};
  const channels = CHANNELS.filter((channel) => Boolean(social[channel.key]));

  return (
    <div className="flex flex-col gap-6">
      <Card className="gap-0 py-0 press-shadow">
        <PanelHeader title="Profile Details" subtitle="Senate record" />
        <CardContent className="p-3">
          <dl className="flex flex-col">
            <DetailRow label="Academic Rank" value={rankName || "Instructor"} />
            <DetailRow
              label="Designation"
              value={designationName || "Faculty"}
              accent
            />
            <DetailRow
              label="Department"
              value={personnel.office || "Not on file"}
            />
            <DetailRow
              label="Employee ID"
              value={personnel.employee_id || "Not on file"}
            />
            <DetailRow
              label="Primary Contact"
              value={personnel.contact_number || "Not on file"}
            />
          </dl>
        </CardContent>
      </Card>

      <Card className="gap-0 py-0 press-shadow">
        <PanelHeader
          title="Channels"
          subtitle={channels.length ? `${channels.length} linked` : undefined}
        />
        <CardContent className="p-3">
          {channels.length > 0 ? (
            <div className="flex flex-col gap-2">
              {channels.map((channel) => (
                <a
                  key={channel.key}
                  href={social[channel.key] ?? "#"}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-between gap-2 border-2 border-foreground bg-background px-2 py-1.5 font-teletype text-micro font-bold uppercase tracking-label-wider text-foreground transition-colors hover:bg-foreground hover:text-background"
                >
                  {channel.label}
                  <span aria-hidden="true">↗</span>
                </a>
              ))}
            </div>
          ) : (
            <CardEmptyState
              icon={<Share2 className="h-6 w-6" />}
              title="No channels on record"
              description="Social profiles added to the personnel record will be listed here."
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
