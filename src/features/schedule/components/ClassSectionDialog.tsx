"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Building2 } from "lucide-react";

import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import Combobox from "@/components/shared/forms/Combobox";
import type {
  ClassSection,
  CourseOption,
  FacultyOption,
  MajorOption,
} from "../types";
import { createClassSectionAction, updateClassSectionAction } from "../action";
import { formatCohortCode } from "../utils/schedule-view";
import {
  DialogDocket,
  Field,
  FormSection,
  PrerequisiteNotice,
  ScheduleDialogBody,
  ScheduleDialogContent,
  ScheduleDialogFooter,
  ScheduleDialogHeader,
} from "./DialogFrame";

const YEAR_LEVELS = ["1st Year", "2nd Year", "3rd Year", "4th Year"] as const;

interface ClassSectionDialogProps {
  section?: ClassSection | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
  courses: CourseOption[];
  majors: MajorOption[];
  faculty: FacultyOption[];
  defaultAcademicYear: string;
}

export default function ClassSectionDialog({
  section,
  open,
  onOpenChange,
  onSuccess,
  courses,
  majors,
  faculty,
  defaultAcademicYear,
}: ClassSectionDialogProps) {
  const [isPending, setIsPending] = useState(false);
  const [courseId, setCourseId] = useState(section?.course_id ?? "");
  const [majorId, setMajorId] = useState(section?.major_id ?? "");
  const [yearLevel, setYearLevel] = useState(section?.year_level ?? "1st Year");
  const [sectionName, setSectionName] = useState(section?.section ?? "A");
  const [adviserId, setAdviserId] = useState(section?.adviser_id ?? "");
  const [academicYear, setAcademicYear] = useState(
    section?.academic_year ?? defaultAcademicYear,
  );
  const isEdit = !!section;

  const course = courses.find((option) => option.id === courseId);
  const major = majors.find((option) => option.id === majorId);
  const adviser = faculty.find((person) => person.id === adviserId);
  const normalisedSection = sectionName.trim().toUpperCase();
  const cohortLabel = formatCohortCode({
    courseCode: course?.code,
    majorCode: major?.code,
    yearLevel,
    section: normalisedSection || "?",
  });

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!yearLevel) {
      toast.error("Year level is required");
      return;
    }
    if (!normalisedSection) {
      toast.error("Section is required");
      return;
    }
    if (academicYear.trim().length < 4) {
      toast.error("Academic year is required", {
        description: "Use the term format, for example 2026-27.",
      });
      return;
    }

    setIsPending(true);
    try {
      const payload = {
        courseId: courseId || "",
        majorId: majorId || "",
        yearLevel,
        section: normalisedSection,
        adviserId: adviserId || "",
        academicYear: academicYear.trim(),
      };

      const result =
        isEdit && section
          ? await updateClassSectionAction({ id: section.id, ...payload })
          : await createClassSectionAction(payload);

      if (!result.success) {
        toast.error("Could not save class section", {
          description: result.message,
        });
        return;
      }

      toast.success(isEdit ? "Class section updated" : "Class section created", {
        description: `${cohortLabel} is ready for subject assignments.`,
      });
      onSuccess();
      onOpenChange(false);
    } finally {
      setIsPending(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <ScheduleDialogContent>
        <ScheduleDialogHeader
          icon={Building2}
          eyebrow={isEdit ? "Section Revision" : "Registrar Form 1"}
          title={isEdit ? "Amend Class Section" : "Create Class Section"}
          description="A class groups every student sharing the same course, major, year, and section. The adviser is optional and never appears on the timetable."
          meta={`AY ${academicYear}`}
        />

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <ScheduleDialogBody className="space-y-6">
            <PrerequisiteNotice
              items={
                courses.length === 0
                  ? [
                      "No degree programs are on file, so this class will carry no course.",
                    ]
                  : []
              }
            />

            <FormSection index="1" title="Cohort Identity">
              <div className="grid gap-3 sm:grid-cols-2">
                <Field
                  label="Course / Degree Program"
                  htmlFor="section-course"
                  hint="Leave blank for a general class with no program."
                >
                  <Combobox
                    id="section-course"
                    value={courseId}
                    onValueChange={setCourseId}
                    placeholder="— No Course —"
                    searchPlaceholder="Search degree programs…"
                    options={[
                      { value: "", label: "— No Course —" },
                      ...courses.map((option) => ({
                        value: option.id,
                        label: `${option.code} — ${option.name}`,
                      })),
                    ]}
                  />
                </Field>

                <Field
                  label="Major"
                  htmlFor="section-major"
                  hint="Blank for a program without major tracks."
                >
                  <Combobox
                    id="section-major"
                    value={majorId}
                    onValueChange={setMajorId}
                    placeholder="— No Major —"
                    searchPlaceholder="Search majors…"
                    options={[
                      { value: "", label: "— No Major —" },
                      ...majors.map((option) => ({
                        value: option.id,
                        label: `${option.code} — ${option.name}`,
                      })),
                    ]}
                  />
                </Field>

                <Field label="Year Level" htmlFor="section-year">
                  <Combobox
                    id="section-year"
                    value={yearLevel}
                    onValueChange={setYearLevel}
                    searchPlaceholder="Search year levels…"
                    options={YEAR_LEVELS.map((year) => ({
                      value: year,
                      label: year,
                    }))}
                  />
                </Field>

                <Field label="Section" htmlFor="section-name">
                  <Input
                    id="section-name"
                    value={sectionName}
                    onChange={(event) => setSectionName(event.target.value)}
                    placeholder="A"
                    maxLength={4}
                    className="uppercase"
                  />
                </Field>

                <Field
                  label="Academic Year"
                  htmlFor="section-term"
                  className="sm:col-span-2"
                  hint="The term this class belongs to, for example 2026-27."
                >
                  <Input
                    id="section-term"
                    value={academicYear}
                    onChange={(event) => setAcademicYear(event.target.value)}
                    placeholder="2026-27"
                  />
                </Field>
              </div>
            </FormSection>

            <Separator />

            <FormSection
              index="2"
              title="Class Adviser"
              hint="Optional faculty member who owns this class record."
            >
              <Combobox
                id="section-adviser"
                value={adviserId}
                onValueChange={setAdviserId}
                placeholder="— No Adviser Assigned —"
                searchPlaceholder="Search faculty…"
                options={[
                  { value: "", label: "— No Adviser Assigned —" },
                  ...faculty.map((person) => ({
                    value: person.id,
                    label: `${person.first_name} ${person.last_name}`,
                    hint: person.employee_id
                      ? `EMP #${person.employee_id}`
                      : undefined,
                  })),
                ]}
              />
            </FormSection>

            <DialogDocket
              rows={[
                { label: "Class", value: cohortLabel },
                {
                  label: "Adviser",
                  value: adviser
                    ? `${adviser.first_name} ${adviser.last_name}`
                    : "Unassigned",
                },
              ]}
              footer={`${yearLevel} · Section ${normalisedSection || "?"} · AY ${academicYear.trim()}`}
            />
          </ScheduleDialogBody>

          <ScheduleDialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending
                ? "Saving…"
                : isEdit
                  ? "Save Class Section"
                  : "Create Class Section"}
            </Button>
          </ScheduleDialogFooter>
        </form>
      </ScheduleDialogContent>
    </Dialog>
  );
}
