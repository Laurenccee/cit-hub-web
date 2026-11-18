"use client";

import { useState } from "react";
import { toast } from "sonner";
import { UserPlus } from "lucide-react";

import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import type {
  ClassSectionOption,
  EnrollmentType,
  StudentOption,
  StudentSubjectEnrollment,
  Subject,
} from "../types";
import {
  createStudentEnrollmentAction,
  updateStudentEnrollmentAction,
} from "../action";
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

const ENROLLMENT_TYPE_OPTIONS: Array<{
  value: EnrollmentType;
  label: string;
  hint: string;
}> = [
  {
    value: "sit_in",
    label: "Sit-in (irregular retake)",
    hint: "Failed or deficient subject taken together with another class section.",
  },
  {
    value: "added",
    label: "Added subject",
    hint: "Extra subject on top of the student's regular class load.",
  },
  {
    value: "dropped",
    label: "Dropped subject",
    hint: "Removes a regular class subject from the student's timetable.",
  },
];

interface StudentEnrollmentDialogProps {
  enrollment?: StudentSubjectEnrollment | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
  students: StudentOption[];
  subjects: Subject[];
  classSections: ClassSectionOption[];
  defaultAcademicYear: string;
}

export default function StudentEnrollmentDialog({
  enrollment,
  open,
  onOpenChange,
  onSuccess,
  students,
  subjects,
  classSections,
  defaultAcademicYear,
}: StudentEnrollmentDialogProps) {
  const [isPending, setIsPending] = useState(false);
  const [studentId, setStudentId] = useState(
    enrollment?.student_id ?? students[0]?.id ?? "",
  );
  const [subjectId, setSubjectId] = useState(
    enrollment?.subject_id ?? subjects[0]?.id ?? "",
  );
  const [classSectionId, setClassSectionId] = useState(
    enrollment?.class_section_id ?? classSections[0]?.id ?? "",
  );
  const [enrollmentType, setEnrollmentType] = useState<EnrollmentType>(
    enrollment?.enrollment_type ?? "sit_in",
  );
  const isEdit = !!enrollment;

  const selectedStudent = students.find((student) => student.id === studentId);
  const selectedSubject = subjects.find((subject) => subject.id === subjectId);
  const selectedSection = classSections.find(
    (section) => section.id === classSectionId,
  );

  const missingStudents = students.length === 0;
  const missingSubjects = subjects.length === 0;
  const missingSections = classSections.length === 0;
  const needsSection = enrollmentType !== "dropped";
  const blocked =
    missingStudents || missingSubjects || (needsSection && missingSections);
  const typeOption = ENROLLMENT_TYPE_OPTIONS.find(
    (option) => option.value === enrollmentType,
  );

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!studentId) {
      toast.error("Select a student");
      return;
    }
    if (!subjectId) {
      toast.error("Select a subject");
      return;
    }
    if (needsSection && !classSectionId) {
      toast.error("Select the class section the student will attend");
      return;
    }

    setIsPending(true);
    try {
      const payload = {
        studentId,
        subjectId,
        classSectionId: needsSection ? classSectionId : "",
        enrollmentType,
        academicYear: defaultAcademicYear,
      };

      const result =
        isEdit && enrollment
          ? await updateStudentEnrollmentAction({
              id: enrollment.id,
              ...payload,
              isActive: enrollmentType !== "dropped",
            })
          : await createStudentEnrollmentAction(payload);

      if (!result.success) {
        toast.error("Could not save the enrollment", {
          description: result.message,
        });
        return;
      }

      toast.success(isEdit ? "Enrollment updated" : "Enrollment recorded", {
        description:
          enrollmentType === "dropped"
            ? `${selectedSubject?.code ?? "Subject"} removed from the student's load.`
            : `${selectedStudent?.first_name ?? "Student"} attached to ${
                selectedSubject?.code ?? "the subject"
              }.`,
      });
      onSuccess();
      onOpenChange(false);
    } finally {
      setIsPending(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <ScheduleDialogContent className="sm:max-w-160">
        <ScheduleDialogHeader
          icon={UserPlus}
          eyebrow={isEdit ? "Exception Revision" : "Registrar Form 4"}
          title={isEdit ? "Amend Student Enrollment" : "Record Student Enrollment"}
          description="Regular load follows the class timetable automatically. Record a row here only for an irregular exception: a sit-in, an added subject, or a dropped subject."
          meta={`AY ${defaultAcademicYear}`}
        />

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <ScheduleDialogBody className="space-y-6">
            <PrerequisiteNotice
              items={[
                ...(missingStudents
                  ? ["No students are registered yet — add the student record first."]
                  : []),
                ...(missingSubjects
                  ? ["The subject catalog is empty — register a subject first."]
                  : []),
                ...(needsSection && missingSections
                  ? [
                      "No class sections exist — create the section the student will attend, or choose “Dropped subject”.",
                    ]
                  : []),
              ]}
            />

            <FormSection index="1" title="Student">
              <Field
                label="Student"
                htmlFor="enrollment-student"
                hint={
                  selectedStudent
                    ? `Home cohort: ${selectedStudent.course ?? "No course"} — ${
                        selectedStudent.year_level ?? "Year not set"
                      } Section ${selectedStudent.section ?? "—"}`
                    : undefined
                }
              >
                <Select
                  id="enrollment-student"
                  value={studentId}
                  onChange={(event) => setStudentId(event.target.value)}
                  required
                >
                  <option value="">— Select Student —</option>
                  {students.map((student) => (
                    <option key={student.id} value={student.id}>
                      {student.last_name}, {student.first_name}
                      {student.student_id ? ` (#${student.student_id})` : ""} —{" "}
                      {student.course ?? "No course"}{" "}
                      {student.year_level ?? ""} Sec {student.section ?? "—"}
                    </option>
                  ))}
                </Select>
              </Field>
            </FormSection>

            <Separator />

            <FormSection index="2" title="Subject & Class">
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Subject" htmlFor="enrollment-subject">
                  <Select
                    id="enrollment-subject"
                    value={subjectId}
                    onChange={(event) => setSubjectId(event.target.value)}
                    required
                  >
                    <option value="">— Select Subject —</option>
                    {subjects.map((subject) => (
                      <option key={subject.id} value={subject.id}>
                        {subject.code} — {subject.name} ({subject.units} units)
                      </option>
                    ))}
                  </Select>
                </Field>

                <Field
                  label="Class Section to Attend"
                  htmlFor="enrollment-section"
                  optional={enrollmentType === "dropped"}
                  hint={
                    enrollmentType === "dropped"
                      ? "Not used — a dropped row hides the subject from the student's regular class load."
                      : "The student's timetable picks up this section's scheduled slots."
                  }
                >
                  <Select
                    id="enrollment-section"
                    value={classSectionId}
                    onChange={(event) => setClassSectionId(event.target.value)}
                    disabled={enrollmentType === "dropped"}
                  >
                    <option value="">
                      {enrollmentType === "dropped"
                        ? "— Student's own class is used —"
                        : "— Select Class Section —"}
                    </option>
                    {classSections.map((section) => (
                      <option key={section.id} value={section.id}>
                        {section.label}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>
            </FormSection>

            <Separator />

            <FormSection index="3" title="Exception Type">
              <Field
                label="Enrollment Type"
                htmlFor="enrollment-type"
                hint={typeOption?.hint}
              >
                <Select
                  id="enrollment-type"
                  value={enrollmentType}
                  onChange={(event) =>
                    setEnrollmentType(event.target.value as EnrollmentType)
                  }
                >
                  {ENROLLMENT_TYPE_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </Select>
              </Field>
            </FormSection>

            <DialogDocket
              rows={[
                {
                  label: "Student",
                  value: selectedStudent
                    ? `${selectedStudent.first_name} ${selectedStudent.last_name}`
                    : "Not selected",
                },
                {
                  label: "Subject",
                  value: selectedSubject
                    ? `${selectedSubject.code} — ${selectedSubject.name}`
                    : "Not selected",
                },
                {
                  label: "Class",
                  value:
                    enrollmentType === "dropped"
                      ? "Student's home class"
                      : selectedSection?.label ?? "Not selected",
                },
              ]}
              footer={`${typeOption?.label ?? "Enrollment"} • AY ${defaultAcademicYear}`}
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
            <Button type="submit" disabled={isPending || blocked}>
              {isPending
                ? "Saving…"
                : isEdit
                  ? "Save Enrollment"
                  : "Record Enrollment"}
            </Button>
          </ScheduleDialogFooter>
        </form>
      </ScheduleDialogContent>
    </Dialog>
  );
}
