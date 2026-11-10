"use client";

import { useTransition } from "react";
import { useForm, type UseFormSetError } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { EventSchema, type EventFormData } from "../schema/event";
import { createEventAction, updateEventAction } from "../action/create-event";
import { deleteStorageFileAction, uploadEventImageAction } from "@/actions/image";
import type { UseEventFormProps } from "../types";

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function toDateTimeLocalString(dateStr?: string | null): string {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  const year = d.getFullYear();
  const month = pad(d.getMonth() + 1);
  const day = pad(d.getDate());
  const hours = pad(d.getHours());
  const minutes = pad(d.getMinutes());
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

type CoverUpload =
  | { success: true; url: string | undefined }
  | { success: false; message: string };

/** Uploads the cover (when one was picked) through the same FormData flow as the other forms. */
async function uploadCoverImage(blob: Blob | null): Promise<CoverUpload> {
  if (!blob) return { success: true, url: undefined };
  const fd = new FormData();
  fd.append("file", blob, "event.jpg");

  const uploadResult = await uploadEventImageAction(fd);
  if (!uploadResult.success) {
    return { success: false, message: uploadResult.message ?? "Failed to upload image." };
  }
  return { success: true, url: uploadResult.url };
}

/** Map server-side field errors back to RHF so they render inline. */
function applyFieldErrors(
  fieldErrors: Record<string, string[]>,
  setError: UseFormSetError<EventFormData>,
) {
  Object.entries(fieldErrors).forEach(([field, messages]) => {
    if (!Array.isArray(messages)) return;
    messages.forEach((message) => {
      setError(field as keyof EventFormData, { type: "server", message: String(message) });
    });
  });
}

async function reportFailure(
  result: { message?: string; fieldErrors?: Record<string, string[]> },
  imageUrl: string | undefined,
  setError: UseFormSetError<EventFormData>,
  isEditMode: boolean,
) {
  if (imageUrl) {
    await deleteStorageFileAction(imageUrl, "event-images");
  }
  if (result.fieldErrors) {
    applyFieldErrors(result.fieldErrors, setError);
  }
  toast.error(result.message ?? `Failed to ${isEditMode ? "update" : "create"} event`);
}

function errorMessage(err: unknown) {
  return err instanceof Error ? err.message : "Something went wrong";
}

/**
 * Form hook for the Create/Edit Event dialog.
 */
export function useEventForm({ event, mode = "create", onSuccess, onClose }: UseEventFormProps = {}) {
  const [isPending, startTransition] = useTransition();
  const isEditMode = mode === "update" && Boolean(event);

  const form = useForm<EventFormData>({
    resolver: zodResolver(EventSchema),
    defaultValues: {
      title: event?.title ?? "",
      slug: event?.slug ?? "",
      description: event?.description ?? event?.content ?? "",
      location: event?.location ?? "",
      startDate: toDateTimeLocalString(event?.start_date),
      endDate: toDateTimeLocalString(event?.end_date),
      categoryId: event?.category_id ?? "",
      imageAlt: event?.image_alt ?? "",
      isPublished: event?.is_published ?? false,
      isFeatured: event?.is_featured ?? false,
    },
  });

  const { control, handleSubmit, setValue, reset, formState } = form;

  function syncSlug(title: string) {
    if (!isEditMode) {
      setValue("slug", slugify(title), { shouldValidate: false });
    }
  }

  const onSubmit = (imageBlobRef: React.RefObject<Blob | null>) =>
    handleSubmit((data: EventFormData) => {
      startTransition(async () => {
        try {
          const upload = await uploadCoverImage(imageBlobRef.current);
          if (!upload.success) {
            toast.error(upload.message);
            return;
          }
          const imageUrl = upload.url;

          const result = isEditMode
            ? await updateEventAction(event!.id, data, imageUrl)
            : await createEventAction(data, imageUrl);

          if (!result.success) {
            await reportFailure(result, imageUrl, form.setError, isEditMode);
            return;
          }

          toast.success(isEditMode ? "Event updated successfully!" : "Event created successfully!");
          if (!isEditMode) reset();
          onSuccess?.();
          onClose?.();
        } catch (err) {
          toast.error(errorMessage(err));
        }
      });
    });

  return {
    control,
    isPending,
    isEditMode,
    formState,
    syncSlug,
    onSubmit,
    reset,
  };
}
