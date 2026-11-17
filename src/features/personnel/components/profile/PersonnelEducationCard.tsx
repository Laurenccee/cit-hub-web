"use client";

import { Building2, Calendar, GraduationCap } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { PanelHeader } from "@/components/shared/PanelHeader";
import { Badge } from "@/components/ui/badge";
import { CardEmptyState } from "@/components/shared/CardEmptyState";
import { PersonnelEducationCardProps } from "../../types";

export default function PersonnelEducationCard({
  education,
}: PersonnelEducationCardProps) {
  return (
    <Card className="gap-0 py-0 press-shadow">
      <PanelHeader
        title="Education & Credentials"
        subtitle={education.length ? `${education.length} on record` : undefined}
      />
      <CardContent className="p-3">
        {education.length > 0 ? (
          <div className="flex flex-col gap-2">
            {education.map((edu, index) => (
              <div
                key={index}
                className="flex gap-3 border-2 border-foreground bg-background p-2"
              >
                <div className="flex h-8 w-8 shrink-0 items-center justify-center border-2 border-foreground bg-primary text-primary-foreground">
                  <GraduationCap className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <Badge
                    variant={edu.onGoing ? "default" : "secondary"}
                    className="mb-1 gap-1 text-micro"
                  >
                    <Calendar className="h-3 w-3" />
                    {edu.onGoing
                      ? "Currently pursuing"
                      : `Class of ${edu.yearGraduated || "N/A"}`}
                  </Badge>
                  <p className="font-grotesque text-sm font-bold uppercase tracking-wider text-foreground">
                    {edu.degree || "Degree not on file"}
                  </p>
                  {edu.major ? (
                    <p className="font-press-serif text-xs italic text-primary">
                      Major in {edu.major}
                    </p>
                  ) : null}
                  <p className="mt-0.5 flex min-w-0 items-center gap-1 font-teletype text-micro uppercase tracking-label-wider text-muted-foreground">
                    <Building2 className="h-3 w-3 shrink-0" />
                    <span className="truncate">
                      {edu.institution || "Institution not on file"}
                    </span>
                  </p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <CardEmptyState
            icon={<GraduationCap className="h-6 w-6" />}
            title="No credentials on record"
            description="Degrees added to the personnel record will be listed here."
          />
        )}
      </CardContent>
    </Card>
  );
}
