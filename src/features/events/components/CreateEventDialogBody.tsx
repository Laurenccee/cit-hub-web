"use client";

import { useRef } from "react";
import { DialogFooter } from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { Controller } from "react-hook-form";
import { Calendar, MapPin, Image as ImageIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import ComboboxField from "@/components/shared/forms/ComboboxField";
import ImageDropzone from "@/components/shared/media/ImageDropzone";
import type { EventCategory, EventItem } from "../types";
import { useEventForm } from "../hooks/useEventForm";

/** The Gazette's field voice: teletype, small caps, tight tracking. */
const labelClass =
  "font-teletype text-2xs font-bold uppercase tracking-widest text-muted-foreground";

/** Numbered section heading for the dispatch form. */
function SectionLegend({ index, title }: { index: string; title: string }) {
  return (
    <legend className="flex items-center gap-2 font-teletype text-2xs font-bold uppercase tracking-widest text-foreground">
      <span className="flex size-5 items-center justify-center border-2 border-foreground bg-secondary font-bold text-primary">
        {index}
      </span>
      {title}
    </legend>
  );
}

interface CreateEventDialogBodyProps {
  categories: EventCategory[];
  event?: EventItem;
  mode?: "create" | "update";
  onClose: () => void;
  onSuccess?: () => void;
}

export default function CreateEventDialogBody({
  categories,
  event,
  mode = "create",
  onClose,
  onSuccess,
}: CreateEventDialogBodyProps) {
  const imageBlobRef = useRef<Blob | null>(null);

  const {
    control,
    isPending,
    isEditMode,
    formState: { errors },
    syncSlug,
    onSubmit,
  } = useEventForm({ event, mode, onClose, onSuccess });

  return (
    <form
      onSubmit={(e) => {
        onSubmit(imageBlobRef)(e);
      }}
      className="space-y-6"
    >
      {/* Section: Event Image */}
      <fieldset className="space-y-4">
        <SectionLegend index="1" title="Event Image" />

        <div className="space-y-1.5">
          <Label className={cn(labelClass, "flex items-center gap-1.5")}>
            <ImageIcon className="h-3.5 w-3.5 text-muted-foreground" />
            Cover Image
          </Label>
          <ImageDropzone
            variant="news"
            inputId="event-image"
            initialUrl={event?.image_url ?? undefined}
            onFile={(blob) => {
              imageBlobRef.current = blob;
            }}
          />
          <p className="text-xs text-muted-foreground">
            Recommended 16:9 aspect ratio. Will be cropped to 16:9.
          </p>
        </div>

        <Controller
          name="imageAlt"
          control={control}
          render={({ field }) => (
            <div className="space-y-1.5">
              <Label htmlFor="imageAlt" className={labelClass}>
                Image Alt Text
              </Label>
              <Input
                id="imageAlt"
                {...field}
                onChange={(e) => field.onChange(e.target.value)}
                placeholder="Accessibility description of the image"
              />
            </div>
          )}
        />
      </fieldset>

      <Separator className="my-2" />

      {/* Section: Basic Information */}
      <fieldset className="space-y-4">
        <SectionLegend index="2" title="Basic Information" />

        <Controller
          name="title"
          control={control}
          render={({ field }) => (
            <div className="space-y-1.5">
              <Label htmlFor="title" className={labelClass}>
                Event Title *
              </Label>
              <Input
                id="title"
                {...field}
                onChange={(e) => {
                  field.onChange(e.target.value);
                  syncSlug(e.target.value);
                }}
                placeholder="e.g., CIT Annual Tech Symposium & Hackathon"
                className={
                  errors.title
                    ? "border-destructive focus-visible:ring-destructive"
                    : ""
                }
                aria-invalid={!!errors.title}
              />
              {errors.title && (
                <p className="text-xs text-destructive">
                  {errors.title.message}
                </p>
              )}
            </div>
          )}
        />

        <div className="grid gap-3 sm:grid-cols-2 items-start">
          <Controller
            name="slug"
            control={control}
            render={({ field }) => (
              <div className="space-y-1.5">
                <Label htmlFor="slug" className={labelClass}>
                  Slug
                </Label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">
                    /events/
                  </span>
                  <Input
                    id="slug"
                    {...field}
                    onChange={(e) => field.onChange(e.target.value)}
                    placeholder="auto-generated"
                    className={`pl-20 ${
                      errors.slug
                        ? "border-destructive focus-visible:ring-destructive"
                        : ""
                    }`}
                    aria-invalid={!!errors.slug}
                  />
                </div>
                {errors.slug && (
                  <p className="text-xs text-destructive">
                    {errors.slug.message}
                  </p>
                )}
              </div>
            )}
          />

          <ComboboxField
            name="categoryId"
            control={control}
            label="Category *"
            placeholder="Select category"
            searchPlaceholder="Search categories..."
            options={categories}
            valueKey="id"
            labelKey="label"
            error={errors.categoryId?.message}
          />
        </div>

        <Controller
          name="description"
          control={control}
          render={({ field }) => (
            <div className="space-y-1.5">
              <Label htmlFor="description" className={labelClass}>
                Short Description
              </Label>
              <Textarea
                id="description"
                {...field}
                onChange={(e) => field.onChange(e.target.value)}
                placeholder="Brief summary displayed on event cards..."
                rows={3}
                className={
                  errors.description
                    ? "border-destructive focus-visible:ring-destructive"
                    : ""
                }
                aria-invalid={!!errors.description}
              />
              {errors.description && (
                <p className="text-xs text-destructive">
                  {errors.description.message}
                </p>
              )}
            </div>
          )}
        />
      </fieldset>

      <Separator className="my-2" />

      {/* Section: Date & Location */}
      <fieldset className="space-y-4">
        <SectionLegend index="3" title="Date & Location" />

        <div className="grid gap-3 sm:grid-cols-2">
          <Controller
            name="startDate"
            control={control}
            render={({ field }) => (
              <div className="space-y-1.5">
                <Label
                  htmlFor="startDate"
                  className={cn(labelClass, "flex items-center gap-1.5")}
                >
                  <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                  Start Date & Time *
                </Label>
                <Input
                  id="startDate"
                  type="datetime-local"
                  {...field}
                  onChange={(e) => field.onChange(e.target.value)}
                  className={
                    errors.startDate
                      ? "border-destructive focus-visible:ring-destructive"
                      : ""
                  }
                  aria-invalid={!!errors.startDate}
                />
                {errors.startDate && (
                  <p className="text-xs text-destructive">
                    {errors.startDate.message}
                  </p>
                )}
              </div>
            )}
          />

          <Controller
            name="endDate"
            control={control}
            render={({ field }) => (
              <div className="space-y-1.5">
                <Label
                  htmlFor="endDate"
                  className={cn(labelClass, "flex items-center gap-1.5")}
                >
                  <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                  End Date & Time
                </Label>
                <Input
                  id="endDate"
                  type="datetime-local"
                  {...field}
                  onChange={(e) => field.onChange(e.target.value)}
                />
                <p className="text-xs text-muted-foreground">
                  Optional — leave blank for single-day events
                </p>
              </div>
            )}
          />
        </div>

        <Controller
          name="location"
          control={control}
          render={({ field }) => (
            <div className="space-y-1.5">
              <Label
                htmlFor="location"
                className={cn(labelClass, "flex items-center gap-1.5")}
              >
                <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
                Location *
              </Label>
              <Input
                id="location"
                {...field}
                onChange={(e) => field.onChange(e.target.value)}
                placeholder="e.g., Main Auditorium, CIT Campus"
                className={
                  errors.location
                    ? "border-destructive focus-visible:ring-destructive"
                    : ""
                }
                aria-invalid={!!errors.location}
              />
              {errors.location && (
                <p className="text-xs text-destructive">
                  {errors.location.message}
                </p>
              )}
            </div>
          )}
        />
      </fieldset>

      <Separator className="my-2" />

      {/* Section: Visibility Settings */}
      <fieldset className="space-y-4">
        <SectionLegend index="4" title="Visibility Settings" />

        <div className="space-y-3 border-2 border-foreground/30 bg-secondary/40 p-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Controller
              name="isPublished"
              control={control}
              render={({ field }) => (
                <label className="flex cursor-pointer items-center gap-3 border-2 border-foreground/30 bg-card p-3 transition-colors hover:border-foreground">
                  <Switch
                    id="isPublished"
                    checked={field.value}
                    onCheckedChange={(checked) => field.onChange(checked)}
                  />
                  <div>
                    <p className="font-teletype text-2xs font-bold uppercase tracking-widest text-foreground">
                      Publish immediately
                    </p>
                    <p className="mt-1 font-press-serif text-xs italic leading-snug text-muted-foreground">
                      Event appears on public listings
                    </p>
                  </div>
                </label>
              )}
            />

            <Controller
              name="isFeatured"
              control={control}
              render={({ field }) => (
                <label className="flex cursor-pointer items-center gap-3 border-2 border-foreground/30 bg-card p-3 transition-colors hover:border-foreground">
                  <Switch
                    id="isFeatured"
                    checked={field.value}
                    onCheckedChange={(checked) => field.onChange(checked)}
                  />
                  <div>
                    <p className="font-teletype text-2xs font-bold uppercase tracking-widest text-foreground">
                      Feature on hero
                    </p>
                    <p className="mt-1 font-press-serif text-xs italic leading-snug text-muted-foreground">
                      Show in hero spotlight section
                    </p>
                  </div>
                </label>
              )}
            />
          </div>
        </div>
      </fieldset>

      <DialogFooter className="mt-2 justify-end gap-3 border-t-2 border-foreground pt-4">
        <Button
          type="button"
          variant="outline"
          onClick={onClose}
          className="w-30"
        >
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={isPending}
          className="w-40 bg-primary hover:bg-primary/90"
        >
          {isPending ? (
            <>
              <Spinner />
              {isEditMode ? "Saving..." : "Creating..."}
            </>
          ) : (
            isEditMode ? "Save Changes" : "Create Event"
          )}
        </Button>
      </DialogFooter>
    </form>
  );
}
