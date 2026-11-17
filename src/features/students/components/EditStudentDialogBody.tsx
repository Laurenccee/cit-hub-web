"use client";

import { useState } from "react";
import { useWatch, type FieldValues } from "react-hook-form";
import { toast } from "sonner";
import InputField from "@/components/shared/forms/InputField";
import ImageDropzone from "@/components/shared/media/ImageDropzone";
import { DeleteConfirmDialog } from "@/components/shared/DeleteConfirmDialog";
import {
  EditRecordShell,
  RecordActionBar,
  RecordIdentityPlate,
  RecordSection,
  recordDeleteTrigger,
} from "@/components/shared/edit-record";
import { uploadAvatarAction } from "@/actions/image";
import { useStudentForm } from "../hooks/useStudentForm";
import { updateStudentAction, deleteStudentAction } from "../action";
import {
  hasPioneerSeat,
  hasTechForgeSeat,
  resolvePioneerSeat,
  resolveTechForgeSeat,
} from "../utils/seats";
import { SEAT_DESKS } from "../constants/seats";
import { useAuth } from "@/features/auth/hooks/useAuth";
import type {
  Course,
  Major,
  Student,
  StudentPreviewData,
} from "../types";
import { StudentStepContent } from "./setup-steps/StudentStepContent";
import { STUDENT_STEPS } from "./setup-steps/steps";
import { StudentSeatFields } from "./StudentSeatFields";
import StudentCard from "./StudentCard";

const FORM_ID = "edit-student-form";

/** The photo lives in the record plate, so it is not a form section. */
const EDIT_SECTIONS = STUDENT_STEPS.filter((step) => step.id !== "profile").map(
  (step, index) => ({
    ...step,
    index: String(index + 1).padStart(2, "0"),
  }),
);

function trimmedOrEmpty(value?: string) {
  return value?.trim() || "";
}

function buildPreviewData(
  watched: FieldValues | undefined,
  photoUrl: string,
  student: Student,
  courses: Course[],
  majors: Major[],
): StudentPreviewData {
  const values = watched ?? {};
  const course =
    courses.find((item) => item.id === values.courseId) ??
    student.courses ??
    null;
  const major =
    majors.find((item) => item.id === values.majorId) ??
    student.majors ??
    null;

  return {
    first_name: trimmedOrEmpty(values.firstName),
    last_name: trimmedOrEmpty(values.lastName),
    student_id: trimmedOrEmpty(values.studentId),
    course: course?.name ?? null,
    course_code: course?.code ?? null,
    major: major?.name ?? null,
    year_level: trimmedOrEmpty(values.yearLevel),
    section: trimmedOrEmpty(values.section),
    contact_number: trimmedOrEmpty(values.contactNumber),
    rfid_uid: trimmedOrEmpty(values.rfidUid),
    profile_picture_url: photoUrl || student.profile_picture_url || null,
  };
}

interface EditStudentDialogBodyProps {
  student: Student;
  courses: Course[];
  majors: Major[];
  onClose: () => void;
}

export default function EditStudentDialogBody({
  student,
  courses,
  majors,
  onClose,
}: EditStudentDialogBodyProps) {
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [isDeletePending, setIsDeletePending] = useState(false);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState(
    student.profile_picture_url ?? "",
  );
  const { isAdmin } = useAuth();

  // Seat placement is admin-managed, and a past term does not count as
  // membership — so the sections appear only for current seat holders.
  const pioneerSeat =
    isAdmin && hasPioneerSeat(student) ? resolvePioneerSeat(student) : null;
  const techForgeSeat =
    isAdmin && hasTechForgeSeat(student)
      ? resolveTechForgeSeat(student)
      : null;
  const seatSectionCount = (pioneerSeat ? 1 : 0) + (techForgeSeat ? 1 : 0);

  const { control, isPending, pendingBlobRef, onSubmit } = useStudentForm({
    student,
    mode: "edit",
    submitAction: updateStudentAction,
    uploadAvatarAction,
    onSuccess: onClose,
  });

  const watched = useWatch({ control });
  const previewData = buildPreviewData(
    watched,
    photoPreviewUrl,
    student,
    courses,
    majors,
  );

  const fullName =
    `${previewData.first_name} ${previewData.last_name}`.trim() ||
    "Unnamed student";
  const placement = [
    previewData.student_id || "No student ID",
    previewData.year_level,
    previewData.section ? `Section ${previewData.section}` : null,
    pioneerSeat
      ? `Pioneer — ${pioneerSeat.position}`
      : techForgeSeat
        ? `Tech Forge — ${techForgeSeat.position}`
        : null,
  ].filter(Boolean);

  const handleDelete = async () => {
    setIsDeletePending(true);
    try {
      const result = await deleteStudentAction(student.id);
      if (!result.success) throw new Error(result.message);
      toast.success(result.message);
      setDeleteOpen(false);
      onClose();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to delete student.",
      );
    } finally {
      setIsDeletePending(false);
    }
  };

  return (
    <EditRecordShell
      eyebrow="Student record"
      title="Edit Student Record"
      description={`Update ${student.first_name} ${student.last_name}'s profile, academic placement, and attendance card.`}
      identity={
        <RecordIdentityPlate
          photo={
            <ImageDropzone
              variant="avatar"
              inputId="edit-student-photo"
              initialUrl={
                photoPreviewUrl || student.profile_picture_url || undefined
              }
              onFile={(blob) => {
                if (!blob) return;
                pendingBlobRef.current = blob;
                setPhotoPreviewUrl(URL.createObjectURL(blob));
              }}
            />
          }
          name={fullName}
          meta={placement.join(" • ")}
          note={`${previewData.course ?? "No course on file"}${
            previewData.major ? ` — ${previewData.major}` : ""
          }`}
        />
      }
      aside={{
        label: "Proof sheet",
        badge: "Live",
        description: "Draft of the directory card. Updates as you type.",
        children: <StudentCard data={previewData} />,
        footer: "Saving publishes this card to the student directory.",
      }}
      footer={
        <RecordActionBar
          formId={FORM_ID}
          isPending={isPending}
          onCancel={onClose}
          deleteControl={
            <DeleteConfirmDialog
              open={deleteOpen}
              onOpenChange={setDeleteOpen}
              title="Delete student"
              description={`This will permanently remove ${student.first_name} ${student.last_name}'s account and profile.`}
              isPending={isDeletePending}
              onConfirm={handleDelete}
              trigger={recordDeleteTrigger("Delete student")}
            />
          }
        />
      }
    >
      <form id={FORM_ID} onSubmit={onSubmit} className="flex flex-col gap-3">
        {EDIT_SECTIONS.map((section) => (
          <RecordSection
            key={section.id}
            index={section.index}
            title={section.title}
            description={section.description}
          >
            <StudentStepContent
              stepId={section.id}
              control={control}
              isPending={isPending}
              courses={courses}
              majors={majors}
              profilePreviewUrl={photoPreviewUrl}
              onProfilePreviewChange={setPhotoPreviewUrl}
              pendingBlobRef={pendingBlobRef}
            />
          </RecordSection>
        ))}

        {pioneerSeat && (
          <RecordSection
            index="03"
            title="Pioneer seat"
            description="The Pioneer Guild seat this student holds. Membership is granted from the student registry."
          >
            <StudentSeatFields
              desk={SEAT_DESKS.PIONEER}
              control={control}
              isPending={isPending}
              seat={{
                position: pioneerSeat.position,
                term: pioneerSeat.academicYear,
              }}
            />
          </RecordSection>
        )}

        {techForgeSeat && (
          <RecordSection
            index={pioneerSeat ? "04" : "03"}
            title="Tech Forge seat"
            description="The Tech Forge seat this student holds. Membership is granted from the student registry."
          >
            <StudentSeatFields
              desk={SEAT_DESKS.TECH_FORGE}
              control={control}
              isPending={isPending}
              seat={{
                position: techForgeSeat.position,
                since: techForgeSeat.since,
              }}
            />
          </RecordSection>
        )}

        <RecordSection
          index={String(3 + seatSectionCount).padStart(2, "0")}
          title="Attendance card"
          description="The card this student uses to check in and out at event gates."
        >
          <InputField
            name="rfidUid"
            label="Card UID"
            control={control}
            isPending={isPending}
            placeholder="Scan or enter card UID"
          />
        </RecordSection>
      </form>
    </EditRecordShell>
  );
}
