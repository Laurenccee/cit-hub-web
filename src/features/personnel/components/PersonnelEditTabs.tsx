"use client";

import type { BaseSyntheticEvent, MutableRefObject, ReactNode } from "react";
import type { Control, FieldValues } from "react-hook-form";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { Designation, Rank } from "../types";
import { PersonnelStepContent } from "./setup-steps/PersonnelStepContent";
import {
  PERSONNEL_STEPS,
  type PersonnelStepId,
} from "./setup-steps/steps";

interface PersonnelEditTabsProps {
  activeTab: PersonnelStepId;
  onTabChange: (value: PersonnelStepId) => void;
  formId: string;
  onSubmit: (event?: BaseSyntheticEvent) => void;
  control: Control<FieldValues>;
  isPending: boolean;
  ranks: Rank[];
  designations: Designation[];
  profilePreviewUrl: string;
  onProfilePreviewChange: (url: string) => void;
  pendingBlobRef: MutableRefObject<Blob | null>;
  /** Rendered inside the form, after the step fields (e.g. a submit footer). */
  children?: ReactNode;
}

/**
 * The tabbed personnel editor: step tabs, the per-step header, and the form
 * that hosts the shared `PersonnelStepContent`. Used by the profile edit card;
 * the directory edit dialog stacks the same sections instead.
 */
export default function PersonnelEditTabs({
  activeTab,
  onTabChange,
  formId,
  onSubmit,
  control,
  isPending,
  ranks,
  designations,
  profilePreviewUrl,
  onProfilePreviewChange,
  pendingBlobRef,
  children,
}: PersonnelEditTabsProps) {
  return (
    <Tabs
      value={activeTab}
      onValueChange={onTabChange as (value: string) => void}
      className="w-full"
    >
      <TabsList className="grid w-full grid-cols-5 divide-x-2 divide-foreground border-2 border-foreground bg-card p-0">
        {PERSONNEL_STEPS.map((tab, index) => (
          <TabsTrigger
            key={tab.id}
            value={tab.id}
            className="gap-1.5 px-2 py-1 font-teletype text-[10px] font-bold uppercase tracking-widest"
          >
            <span className="text-[9px] font-normal opacity-60">
              {String(index + 1).padStart(2, "0")}
            </span>
            {tab.label}
          </TabsTrigger>
        ))}
      </TabsList>

      {PERSONNEL_STEPS.map((tab, index) => {
        const EyebrowIcon = tab.icon;
        return (
          <TabsContent
            key={tab.id}
            value={tab.id}
            className="mt-4 focus-visible:border-none focus-visible:ring-0"
          >
            <div className="mx-auto w-full max-w-2xl">
              <div className="flex items-start gap-3 border-b-2 border-foreground pb-3">
                <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center border-2 border-foreground bg-secondary font-teletype text-[10px] font-bold leading-none text-foreground">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <div className="min-w-0">
                  <span className="flex items-center gap-1.5 font-teletype text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                    <EyebrowIcon className="size-3" />
                    {tab.eyebrow}
                  </span>
                  <h2 className="mt-0.5 font-grotesque text-base font-bold uppercase leading-none tracking-wide text-foreground">
                    {tab.title}
                  </h2>
                  <p className="mt-1.5 font-press-serif text-xs italic leading-relaxed text-muted-foreground">
                    {tab.description}
                  </p>
                </div>
              </div>

              <form
                id={formId}
                onSubmit={onSubmit}
                className="mt-4 flex w-full flex-col gap-4"
              >
                <PersonnelStepContent
                  stepId={tab.id}
                  control={control}
                  isPending={isPending}
                  ranks={ranks}
                  designations={designations}
                  profilePreviewUrl={profilePreviewUrl}
                  onProfilePreviewChange={onProfilePreviewChange}
                  pendingBlobRef={pendingBlobRef}
                />
                {children}
              </form>
            </div>
          </TabsContent>
        );
      })}
    </Tabs>
  );
}
