"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { useConfirmDialog } from "@/components/shared/ConfirmDialog";
import { HugeiconsIcon } from "@hugeicons/react";
import { PlusSignIcon, FloppyDiskIcon, Delete02Icon } from "@hugeicons/core-free-icons";
import { Spinner } from "@/components/ui/spinner";
import type { ContentType, NewsItem } from "../types";
import type { NewsFormData } from "../schema/news";
import { addNewsAction, updateNewsAction, deleteNewsAction } from "../action";
import { useNewsForm } from "../hooks/useNewsForm";
import NewsForm from "./NewsForm";

const FORM_ID = "add-news-form";

const INITIAL_VALUES: NewsFormData = {
  title: "",
  description: "",
  content: "",
  slug: "",
  imageUrl: undefined,
  imageAlt: "",
  typesId: undefined,
  isPublished: false,
  isFeatured: false,
};

interface AddNewsDialogBodyProps {
  contentTypes: ContentType[];
  news?: NewsItem;
  mode?: "create" | "update";
  onSuccess: () => void;
  onClose?: () => void;
}

export default function AddNewsDialogBody({
  contentTypes,
  news,
  mode = "create",
  onSuccess,
  onClose,
}: AddNewsDialogBodyProps) {
  const isEdit = mode === "update";
  const [isDeleting, setIsDeleting] = useState(false);
  const { confirm, dialog: confirmDialog } = useConfirmDialog();

  const initialValues: NewsFormData = news
    ? {
        title: news.title ?? "",
        description: news.description ?? "",
        content: news.content ?? "",
        slug: news.slug ?? "",
        imageUrl: news.image_url || undefined,
        imageAlt: news.image_alt ?? "",
        typesId: news.content_type_id ?? undefined,
        isPublished: news.is_published ?? true,
        isFeatured: news.is_featured ?? false,
      }
    : INITIAL_VALUES;

  const {
    control,
    isPending,
    pendingBlobRef,
    handleTitleChange,
    handleTypeChange,
    onSubmit,
  } = useNewsForm({
    mode,
    news,
    initialValues,
    contentTypes,
    submitAction: isEdit
      ? (data, targetId) => updateNewsAction(data, targetId)
      : (data) => addNewsAction(data),
    onSuccess,
  });

  const handleDelete = async () => {
    if (!news?.id) return;
    if (
      !(await confirm({
        title: "Delete article",
        description:
          "Are you sure you want to delete this article? This action cannot be undone.",
      }))
    ) {
      return;
    }
    setIsDeleting(true);
    try {
      const res = await deleteNewsAction(news.id);
      if (res.success) {
        toast.success("Article deleted successfully.");
        onSuccess();
        onClose?.();
      } else {
        toast.error(res.message);
      }
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <>
      <NewsForm
        id={FORM_ID}
        news={news}
        contentTypes={contentTypes}
        control={control}
        isPending={isPending}
        pendingBlobRef={pendingBlobRef}
        handleTitleChange={handleTitleChange}
        handleTypeChange={handleTypeChange}
        onSubmit={onSubmit}
      />
      <DialogFooter className="px-6 py-4 border-t shrink-0 flex items-center justify-between gap-3">
        {isEdit && news ? (
          <Button
            type="button"
            variant="destructive"
            size="sm"
            disabled={isPending || isDeleting}
            onClick={handleDelete}
            className="mr-auto"
          >
            {isDeleting ? "Deleting..." : "Delete"}
            <HugeiconsIcon icon={Delete02Icon} />
          </Button>
        ) : <div />}

        <div className="flex items-center gap-2">
          {onClose && (
            <Button type="button" variant="outline" size="lg" onClick={onClose} disabled={isPending || isDeleting}>
              Cancel
            </Button>
          )}
          <Button type="submit" form={FORM_ID} size="lg" disabled={isPending || isDeleting}>
            {isPending
              ? isEdit ? "Saving..." : "Publishing..."
              : isEdit ? "Save Changes" : "Publish"}
            {isPending ? (
              <Spinner />
            ) : isEdit ? (
              <HugeiconsIcon icon={FloppyDiskIcon} />
            ) : (
              <HugeiconsIcon icon={PlusSignIcon} />
            )}
          </Button>
        </div>
      </DialogFooter>
      {confirmDialog}
    </>
  );
}
