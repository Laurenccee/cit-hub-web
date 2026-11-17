"use client";

import { BookOpen } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { PanelHeader } from "@/components/shared/PanelHeader";
import { Badge } from "@/components/ui/badge";
import { CardEmptyState } from "@/components/shared/CardEmptyState";
import { PersonnelTeachingLoadCardProps } from "../../types";

export default function PersonnelTeachingLoadCard({
  loads = [],
  semester,
}: PersonnelTeachingLoadCardProps = {}) {
  const hasLoads = loads.length > 0;

  return (
    <Card className="gap-0 py-0 press-shadow">
      <PanelHeader
        title="Current Semester Teaching Load"
        subtitle={semester}
        actions={
          hasLoads && (
            <Badge
              variant="outline"
              size="sm"
              className="border-background/50 bg-transparent text-background"
            >
              {loads.length} Section{loads.length === 1 ? "" : "s"} Active
            </Badge>
          )
        }
      />
      <CardContent className="p-3 space-y-2">
        {hasLoads ? (
          loads.map((item) => (
            <div
              key={item.courseCode}
              className="flex items-center justify-between gap-2 border-2 border-foreground p-2 bg-background"
            >
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="text-micro">
                  {item.courseCode}
                </Badge>
                <div>
                  <p className="text-sm font-grotesque font-bold uppercase tracking-wider text-foreground">
                    {item.courseTitle}
                  </p>
                  <p className="text-micro text-muted-foreground">
                    {item.section}
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-xs font-teletype font-bold uppercase tracking-wider text-foreground">
                  {item.schedule}
                </p>
                <p className="text-micro text-muted-foreground">
                  {item.room}
                </p>
              </div>
            </div>
          ))
        ) : (
          <CardEmptyState
            icon={<BookOpen className="h-8 w-8 text-muted-foreground" />}
            title="No teaching load on record"
            description="Course assignments for the current semester will appear here once posted."
          />
        )}
      </CardContent>
    </Card>
  );
}
