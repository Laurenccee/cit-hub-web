"use client";

import { cn } from "@/lib/utils";
import { Check } from "lucide-react";

interface Step {
  id: string;
  label: string;
  sublabel: string;
  isComplete?: boolean;
  isActive?: boolean;
}

interface SetupStepperProps {
  steps: Step[];
  currentStepIndex: number;
}

function StepConnector({ isComplete }: { isComplete?: boolean }) {
  return (
    <span
      aria-hidden
      className={cn(
        "absolute top-5 right-[calc(-50%+2.5rem)] left-[calc(50%+2.5rem)] h-[2px]",
        isComplete ? "bg-primary" : "bg-foreground/20",
      )}
    />
  );
}

function StepBadge({ step, index }: { step: Step; index: number }) {
  const showCheck = step.isComplete && !step.isActive;
  return (
    <span
      className={cn(
        "relative z-10 flex size-10 items-center justify-center rounded-none border-2 border-foreground text-xs font-teletype font-bold uppercase tracking-wider transition-colors",
        step.isActive &&
          "border-primary bg-primary text-primary-foreground ring-4 ring-primary/20",
        showCheck && "border-primary bg-primary text-primary-foreground",
        !step.isActive &&
          !step.isComplete &&
          "border-border bg-background text-muted-foreground",
      )}
    >
      {showCheck ? <Check className="size-4" strokeWidth={3} /> : index + 1}
    </span>
  );
}

function StepCaption({ step }: { step: Step }) {
  return (
    <span className="flex flex-col gap-1">
      <span
        className={cn(
          "text-xs font-teletype font-bold uppercase tracking-wider",
          step.isActive ? "text-primary" : "text-foreground",
        )}
      >
        {step.label}
      </span>
      {step.isActive ? (
        <span className="text-micro font-teletype font-bold uppercase tracking-wider text-primary/70">
          Active
        </span>
      ) : (
        <span className="text-xs font-teletype text-muted-foreground uppercase tracking-wider">
          {step.sublabel}
        </span>
      )}
    </span>
  );
}

export function SetupStepper({ steps }: SetupStepperProps) {
  return (
    <ol className="flex w-full items-start gap-6">
      {steps.map((step, index) => (
        <li
          key={step.id}
          className="relative flex flex-1 flex-col items-center gap-3 text-center"
        >
          {index !== steps.length - 1 && (
            <StepConnector isComplete={step.isComplete} />
          )}
          <StepBadge step={step} index={index} />
          <StepCaption step={step} />
        </li>
      ))}
    </ol>
  );
}
