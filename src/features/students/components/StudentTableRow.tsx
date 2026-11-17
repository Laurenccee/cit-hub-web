"use client";

import Image from "next/image";
import { Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { StudentTableRowProps } from "../types";
import EditStudentDialog from "./EditStudentDialog";
import SeatAppointmentButton from "./SeatAppointmentButton";
import RfidLinkButton from "./RfidLinkButton";
import { SEAT_DESKS } from "../constants/seats";
import { cn } from "@/lib/utils";

const avatarPalette = [
  "bg-primary text-primary-foreground",
  "bg-secondary text-secondary-foreground",
  "bg-accent text-accent-foreground",
  "bg-primary/5 text-primary",
];

function avatarColor(name: string) {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1)
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  return avatarPalette[hash % avatarPalette.length];
}

function initials(first: string, last: string) {
  return `${first.charAt(0)}${last.charAt(0)}`.toUpperCase();
}

type RowStudent = StudentTableRowProps["student"];

function StudentAvatar({ student: s }: { student: RowStudent }) {
  return (
    <span className="relative shrink-0">
      <span
        className={cn(
          "flex h-9 w-9 items-center justify-center overflow-hidden rounded-none border-2 border-foreground text-[10px] font-bold",
          !s.photoUrl && avatarColor(`${s.firstName} ${s.lastName}`),
        )}
      >
        {s.photoUrl ? (
          <Image
            src={s.photoUrl}
            alt={`${s.firstName} ${s.lastName}`}
            fill
            className="object-cover w-full h-full"
            sizes="40px"
          />
        ) : (
          initials(s.firstName, s.lastName)
        )}
      </span>
    </span>
  );
}

function RfidCell({ student: s }: { student: RowStudent }) {
  return (
    <td className="px-3 py-3">
      {s.rfidStatus === "linked" ? (
        <Badge variant="outline" className="text-micro font-teletype font-bold uppercase tracking-wider text-success border-success">
          UID: {s.rfidUid ?? "Linked"}
        </Badge>
      ) : (
        <Badge variant="outline" className="text-micro font-teletype font-bold uppercase tracking-wider text-muted-foreground border-dashed border-foreground/50 bg-transparent">
          Not Linked
        </Badge>
      )}
      {s.rfidNote && (
        <p className="mt-1 text-micro text-muted-foreground">
          {s.rfidNote}
        </p>
      )}
    </td>
  );
}

export default function StudentTableRow({
  student: s,
  courses,
  majors,
}: StudentTableRowProps) {
  return (
    <tr className="transition-colors hover:bg-background">
      <td className="px-3 py-3 sm:px-5">
        <div className="flex items-center gap-2">
          <StudentAvatar student={s} />
          <span className="min-w-0">
            <span className="block truncate text-sm font-grotesque font-bold uppercase leading-tight tracking-wide text-foreground">
              {s.firstName} {s.lastName}
            </span>
            <span className="mt-0.5 block text-micro font-teletype uppercase tracking-wider text-muted-foreground">
              {s.yearLevel}
              {s.courseCode ? ` • ${s.courseCode}` : ""}
            </span>
          </span>
        </div>
      </td>
      <td className="whitespace-nowrap px-3 py-3">
        <span className="inline-flex rounded-none border-2 border-foreground px-2 py-0.5 font-teletype text-xs font-bold uppercase tracking-widest text-primary">
          {s.studentId}
        </span>
      </td>
      <td className="px-3 py-3">
        <p className="text-sm font-semibold text-foreground truncate">{s.course}</p>
        {s.major && (
          <p className="text-micro text-muted-foreground truncate">Major in {s.major}</p>
        )}
      </td>
      <RfidCell student={s} />
      <td className="whitespace-nowrap px-2 py-3 text-right">
        <span className="inline-flex items-center justify-end gap-1">
          {s.source ? (
            <EditStudentDialog
              student={s.source}
              courses={courses}
              majors={majors}
            />
          ) : (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={`Edit ${s.firstName} ${s.lastName}`}
              className="text-muted-foreground hover:text-foreground"
            >
              <Pencil className="h-3 w-3" />
            </Button>
          )}
          <RfidLinkButton
            studentId={s.id}
            studentName={`${s.firstName} ${s.lastName}`}
          />
          {s.source && (
            <>
              <SeatAppointmentButton
                student={s.source}
                desk={SEAT_DESKS.PIONEER}
              />
              <SeatAppointmentButton
                student={s.source}
                desk={SEAT_DESKS.TECH_FORGE}
              />
            </>
          )}
        </span>
      </td>
    </tr>
  );
}
