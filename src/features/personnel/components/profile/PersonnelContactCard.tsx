"use client";

import type { ReactNode } from "react";
import { MapPin, Phone } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { PanelHeader } from "@/components/shared/PanelHeader";
import { PersonnelContactCardProps } from "../../types";

function ContactTile({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center gap-2 border-2 border-foreground bg-background p-2">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center border-2 border-foreground bg-primary text-primary-foreground">
        {icon}
      </div>
      <div className="min-w-0">
        <p className="font-teletype text-micro font-bold uppercase tracking-label-wider text-muted-foreground">
          {label}
        </p>
        <p className="truncate text-sm font-semibold text-foreground">{value}</p>
      </div>
    </div>
  );
}

/** The directory contact channels — only fields that exist on the record. */
export default function PersonnelContactCard({
  personnel,
}: PersonnelContactCardProps) {
  return (
    <Card className="gap-0 py-0 press-shadow">
      <PanelHeader
        title="Contact & Office Information"
        subtitle="Official directory channels"
      />
      <CardContent className="p-3">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <ContactTile
            icon={<Phone className="h-4 w-4" />}
            label="Mobile Phone"
            value={personnel.contact_number || "Not on file"}
          />
          <ContactTile
            icon={<MapPin className="h-4 w-4" />}
            label="Office Assignment"
            value={personnel.office || "Not on file"}
          />
        </div>
      </CardContent>
    </Card>
  );
}
