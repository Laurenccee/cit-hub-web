"use client";

import { ProfilePictureStep } from "@/components/shared/media/ProfilePictureStep";
import type { Control, FieldValues } from "react-hook-form";
import type { Course, Major } from "../../types";
import { IdentityStep } from "./IdentityStep";
import { AcademicStep } from "./AcademicStep";

interface StudentStepContentProps {
  stepId: string;
  control: Control<FieldValues>;
  isPending: boolean;
  courses: Course[];
  majors: Major[];
  profilePreviewUrl: string;
  onProfilePreviewChange: (url: string) => void;
  pendingBlobRef: React.MutableRefObject<Blob | null>;
}

/**
 * Renders the fields for a single student step. Shared by the setup wizard and
 * the edit dialog so both surfaces stay in lockstep — mirrors
 * PersonnelStepContent for the faculty surface.
 */
export function StudentStepContent({
  stepId,
  control,
  isPending,
  courses,
  majors,
  profilePreviewUrl,
  onProfilePreviewChange,
  pendingBlobRef,
}: StudentStepContentProps) {
  switch (stepId) {
    case "profile":
      return (
        <ProfilePictureStep
          control={control}
          isPending={isPending}
          profilePreviewUrl={profilePreviewUrl}
          onProfilePreviewChange={onProfilePreviewChange}
          pendingBlobRef={pendingBlobRef}
        />
      );
    case "identity":
      return <IdentityStep control={control} isPending={isPending} />;
    case "academic":
      return (
        <AcademicStep
          control={control}
          isPending={isPending}
          courses={courses}
          majors={majors}
        />
      );
    default:
      return null;
  }
}
