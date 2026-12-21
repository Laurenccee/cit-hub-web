"use client";

import { useState, useEffect, type ReactNode } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Edit2, Pencil } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/features/auth/hooks/useAuth";
import type { ContentType, NewsItem } from "../types";
import { getContentTypesAction } from "../action";

const AddNewsDialogBody = dynamic(() => import("./AddNewsDialogBody"), {
  ssr: false,
  loading: () => <Skeleton className="h-96 w-full" />,
});

interface EditNewsButtonProps {
  news: NewsItem;
  contentTypes?: ContentType[];
  children?: ReactNode;
  className?: string;
  variant?: "button" | "icon" | "press";
}

export default function EditNewsButton({
  news,
  contentTypes: initialContentTypes,
  children,
  className,
  variant = "press",
}: EditNewsButtonProps) {
  const { isAdmin, isFaculty } = useAuth();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [contentTypes, setContentTypes] = useState<ContentType[]>(
    initialContentTypes ?? []
  );

  useEffect(() => {
    if (open && contentTypes.length === 0) {
      void getContentTypesAction()
        .then((result) => {
          if (!result.success) {
            console.error("Could not load content types:", result.error);
            toast.error("Could not load content types.");
            return;
          }
          setContentTypes(result.data);
        })
        .catch((error: unknown) => {
          console.error("Could not load content types:", error);
          toast.error("Could not load content types.");
        });
    }
  }, [open, contentTypes.length]);

  if (!isAdmin && !isFaculty) return null;

  // A caller-supplied className restyles the trigger (e.g. on dark bands), so
  // start from the neutral ghost variant instead of the outlined default.
  const defaultTrigger =
    variant === "icon" ? (
      <Button
        type="button"
        variant={className ? "ghost" : "outline"}
        size="icon"
        title="Edit News Article"
        aria-label="Edit News Article"
        className={className}
      >
        <Pencil />
      </Button>
    ) : (
      <Button
        type="button"
        variant={className ? "ghost" : "outline"}
        size={variant === "press" ? "lg" : "default"}
        className={className}
      >
        {variant === "press" ? <Edit2 className="text-primary" /> : <Pencil />}
        <span>{variant === "press" ? "EDIT ARTICLE" : "Edit News"}</span>
      </Button>
    );

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children ?? defaultTrigger}</DialogTrigger>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-hidden flex flex-col p-0">
        <DialogHeader className="border-b-2 border-foreground pb-4">
          <div className="flex items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center border-2 border-foreground bg-secondary text-primary">
              <Pencil className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle className="font-grotesque text-xl font-bold uppercase leading-none tracking-wide">
                Edit News Article
              </DialogTitle>
              <DialogDescription className="mt-1.5 font-teletype text-2xs uppercase tracking-widest text-muted-foreground">
                Update the title, content body, category, or cover photo for this article.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>
        {open && (
          <div className="flex-1 overflow-y-auto min-h-0 flex flex-col">
            <AddNewsDialogBody
              news={news}
              mode="update"
              contentTypes={contentTypes}
              onClose={() => setOpen(false)}
              onSuccess={() => {
                setOpen(false);
                router.refresh();
              }}
            />
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

