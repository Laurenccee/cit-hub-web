import { Camera, Fingerprint, GraduationCap, type LucideIcon } from "lucide-react";
import type { WizardStep } from "@/components/shared/wizard/SetupWizard";

export interface StudentStepMeta {
  id: string;
  label: string;
  sublabel: string;
  icon: LucideIcon;
  eyebrow: string;
  title: string;
  description: string;
}

/**
 * Single source of truth for the student form's three steps. Consumed by the
 * setup wizard and the edit dialog so their labels, copy, and ordering never
 * drift — mirrors PERSONNEL_STEPS for the faculty surface.
 */
export const STUDENT_STEPS = [
  {
    id: "profile",
    label: "Photo",
    sublabel: "Portrait",
    icon: Camera,
    eyebrow: "Student ID & Directory Photo",
    title: "Profile Picture",
    description:
      "Upload a clear portrait photo for your student card and the campus directory.",
  },
  {
    id: "identity",
    label: "Identity",
    sublabel: "Details",
    icon: Fingerprint,
    eyebrow: "Official Student Record",
    title: "Identity Details",
    description:
      "Enter your official student number and name as they appear on your school records.",
  },
  {
    id: "academic",
    label: "Academic",
    sublabel: "Program",
    icon: GraduationCap,
    eyebrow: "Program & Contact Details",
    title: "Academic Information",
    description:
      "Tell us your course, major, year level, section, and how to reach you.",
  },
] as const satisfies readonly StudentStepMeta[];

/** The same steps, shaped for `SetupWizard` (which names the icon `eyebrowIcon`). */
export const STUDENT_WIZARD_STEPS: readonly WizardStep[] = STUDENT_STEPS.map(
  (step) => ({
    id: step.id,
    label: step.label,
    sublabel: step.sublabel,
    eyebrow: step.eyebrow,
    eyebrowIcon: step.icon,
    title: step.title,
    description: step.description,
  }),
);
