"use client";

import { useCallback, useState } from "react";
import { SetupWizard } from "@/components/shared/wizard/SetupWizard";
import { useStudentForm } from "../hooks/useStudentForm";
import { studentSetupAction } from "../action";
import { uploadAvatarAction } from "@/actions/image";
import type { Course, Major } from "../types";
import { StudentStepContent } from "./setup-steps/StudentStepContent";
import { STUDENT_WIZARD_STEPS } from "./setup-steps/steps";

const REQUIRED_FIELDS_BY_STEP: Record<
  string,
  readonly (
    | "studentId"
    | "firstName"
    | "lastName"
    | "courseId"
    | "yearLevel"
    | "section"
  )[]
> = {
  identity: ["studentId", "firstName", "lastName"],
  academic: ["courseId", "yearLevel", "section"],
};

interface SetupStudentCardProps {
  courses: Course[];
  majors: Major[];
}

export default function SetupStudentCard({
  courses,
  majors,
}: SetupStudentCardProps) {
  const [profilePreviewUrl, setProfilePreviewUrl] = useState("");

  const { control, isPending, formValues, pendingBlobRef, onSubmit } =
    useStudentForm({
      mode: "setup",
      submitAction: studentSetupAction,
      uploadAvatarAction,
    });

  const canGoNext = useCallback(
    (stepId: string) => {
      const requiredFields = REQUIRED_FIELDS_BY_STEP[stepId];
      if (!requiredFields) return true;
      return requiredFields.every((field) => !!formValues?.[field]);
    },
    [formValues],
  );

  return (
    <SetupWizard
      steps={STUDENT_WIZARD_STEPS}
      title="Setup Student Profile"
      description="Complete your student profile in 3 quick steps. You can go back to any step before saving."
      estimate="~1 minute"
      formId="student-setup-form"
      isPending={isPending}
      canGoNext={canGoNext}
      onSubmit={onSubmit}
      renderStep={(stepId) => (
        <StudentStepContent
          stepId={stepId}
          control={control}
          isPending={isPending}
          courses={courses}
          majors={majors}
          profilePreviewUrl={profilePreviewUrl}
          onProfilePreviewChange={setProfilePreviewUrl}
          pendingBlobRef={pendingBlobRef}
        />
      )}
    />
  );
}
