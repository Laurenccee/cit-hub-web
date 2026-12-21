"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { HugeiconsIcon } from "@hugeicons/react";
import { Edit01Icon } from "@hugeicons/core-free-icons";
import type { Course, Major, Student } from "../types";

const EditStudentDialogBody = dynamic(() => import("./EditStudentDialogBody"), {
  ssr: false,
  loading: () => (
    <>
      <DialogTitle className="sr-only">Edit Student Record</DialogTitle>
      <DialogDescription className="sr-only">
        Loading student form.
      </DialogDescription>
      <Skeleton className="h-72 w-full" />
    </>
  ),
});

interface EditStudentDialogProps {
  student: Student;
  courses: Course[];
  majors: Major[];
}

export default function EditStudentDialog({
  student,
  courses,
  majors,
}: EditStudentDialogProps) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          size="icon-sm"
          variant="ghost"
          className="text-muted-foreground hover:text-foreground"
          aria-label={`Edit ${student.first_name} ${student.last_name}`}
        >
          <HugeiconsIcon icon={Edit01Icon} className="h-3 w-3" />
        </Button>
      </DialogTrigger>
      <DialogContent className="flex max-h-[88vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-7xl">
        {open && (
          <EditStudentDialogBody
            student={student}
            courses={courses}
            majors={majors}
            onClose={() => setOpen(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
