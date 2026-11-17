"use client";

import { useEffect, useRef, useState } from "react";
import { Controller, type Control, type FieldValues } from "react-hook-form";
import { toast } from "sonner";
import { Camera, Check, TriangleAlert, Upload, Video } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import ImageDropzone from "@/components/shared/media/ImageDropzone";

const DEFAULT_DROPZONE_INPUT_ID = "profile-photo-input";

interface ProfilePictureStepProps {
  control: Control<FieldValues>;
  isPending: boolean;
  profilePreviewUrl: string;
  onProfilePreviewChange: (url: string) => void;
  pendingBlobRef: React.MutableRefObject<Blob | null>;
  /** Allow capturing a photo with the device camera. Defaults to true. */
  allowWebcam?: boolean;
  /** DOM id for the hidden file input used by the dropzone. */
  inputId?: string;
}

const TIPS = [
  {
    icon: Check,
    iconClass: "bg-success/10 text-success",
    title: "Clear & Centered",
    description: "Face looking directly at the camera with good lighting.",
  },
  {
    icon: Check,
    iconClass: "bg-success/10 text-success",
    title: "Neutral Backdrop",
    description: "Plain wall or uncluttered background works best.",
  },
  {
    icon: TriangleAlert,
    iconClass: "bg-warning/10 text-warning",
    title: "No Sunglasses",
    description: "Avoid hats, heavily tinted glasses, or extreme filters.",
  },
] as const;

const PHOTO_FORMATS = "JPG · PNG · WebP";

export function ProfilePictureStep({
  control,
  profilePreviewUrl,
  onProfilePreviewChange,
  pendingBlobRef,
  allowWebcam = true,
  inputId = DEFAULT_DROPZONE_INPUT_ID,
}: ProfilePictureStepProps) {
  const [webcamOpen, setWebcamOpen] = useState(false);

  const openFileDialog = () => {
    document.getElementById(inputId)?.click();
  };

  return (
    <Controller
      name="profilePictureUrl"
      control={control}
      render={({ field }) => {
        const handleBlob = (blob: Blob | null) => {
          if (!blob) return;
          pendingBlobRef.current = blob;
          const url = URL.createObjectURL(blob);
          onProfilePreviewChange(url);
          field.onChange(url);
        };

        return (
          <div className="flex flex-col items-center gap-8">
            <div className="relative">
              <div className="relative size-72 sm:size-80 border-2 border-foreground bg-foreground overflow-hidden press-shadow-sm">
                <ImageDropzone
                  variant="onboarding"
                  inputId={inputId}
                  initialUrl={profilePreviewUrl || field.value}
                  onFile={handleBlob}
                />
              </div>
              <Button
                type="button"
                size="icon"
                onClick={openFileDialog}
                aria-label="Upload photo"
                className="absolute right-2 bottom-2"
              >
                <Camera className="size-4" />
              </Button>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2">
              <Badge variant="outline" size="lg">
                {PHOTO_FORMATS}
              </Badge>
              <span className="font-teletype text-micro font-bold uppercase tracking-wider text-muted-foreground">
                Max size: <span className="text-foreground">5 MB</span>
              </span>
              <span className="font-teletype text-micro font-bold uppercase tracking-wider text-muted-foreground">
                Recommended:{" "}
                <span className="text-foreground">800 × 800 px</span>
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-4">
              <Button
                type="button"
                variant="secondary"
                onClick={openFileDialog}
              >
                <Upload className="size-4" />
                Browse Files
              </Button>
              {allowWebcam && (
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setWebcamOpen(true)}
                >
                  <Video className="size-4" />
                  Take with Webcam
                </Button>
              )}
            </div>

            <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-3">
              {TIPS.map((tip) => (
                <Card key={tip.title} className="gap-0 py-0 press-shadow">
                  <CardContent className="flex flex-col gap-2 p-3">
                    <span className="flex items-center gap-2">
                      <span
                        className={cn(
                          "flex size-5 items-center justify-center border-2 border-foreground",
                          tip.iconClass,
                        )}
                      >
                        <tip.icon className="size-3" strokeWidth={3} />
                      </span>
                      <span className="font-grotesque text-sm font-bold uppercase tracking-wider text-foreground">
                        {tip.title}
                      </span>
                    </span>
                    <p className="font-press-serif text-xs italic leading-relaxed text-muted-foreground">
                      {tip.description}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>

            {allowWebcam && (
              <WebcamDialog
                open={webcamOpen}
                onOpenChange={setWebcamOpen}
                onCapture={handleBlob}
              />
            )}
          </div>
        );
      }}
    />
  );
}

function WebcamDialog({
  open,
  onOpenChange,
  onCapture,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCapture: (blob: Blob) => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isCapturing, setIsCapturing] = useState(false);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;

    const stopStream = () => {
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    };

    const unsupported = !navigator.mediaDevices?.getUserMedia;
    const request = unsupported
      ? Promise.reject(new Error("unsupported"))
      : navigator.mediaDevices.getUserMedia({
          video: {
            width: { ideal: 800 },
            height: { ideal: 800 },
            facingMode: "user",
          },
          audio: false,
        });

    request
      .then((stream) => {
        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) videoRef.current.srcObject = stream;
      })
      .catch(() => {
        if (!cancelled)
          setError(
            unsupported
              ? "This browser does not support camera access."
              : "Camera unavailable. Check permissions and try again.",
          );
      });

    return () => {
      cancelled = true;
      stopStream();
      setError(null);
    };
  }, [open]);

  const handleCapture = () => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0) {
      toast.error("Camera is not ready yet.");
      return;
    }
    setIsCapturing(true);
    try {
      const side = Math.min(video.videoWidth, video.videoHeight);
      const sx = (video.videoWidth - side) / 2;
      const sy = (video.videoHeight - side) / 2;
      const canvas = document.createElement("canvas");
      canvas.width = 800;
      canvas.height = 800;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas unavailable");
      ctx.drawImage(video, sx, sy, side, side, 0, 0, 800, 800);
      canvas.toBlob(
        (blob) => {
          setIsCapturing(false);
          if (!blob) {
            toast.error("Failed to capture photo.");
            return;
          }
          onCapture(blob);
          onOpenChange(false);
        },
        "image/jpeg",
        0.9,
      );
    } catch {
      setIsCapturing(false);
      toast.error("Failed to capture photo.");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Take a photo</DialogTitle>
          <DialogDescription>
            Center your face in the frame, then capture.
          </DialogDescription>
        </DialogHeader>
        <div className="relative aspect-square w-full overflow-hidden rounded-none border-2 border-foreground bg-foreground">
          {error ? (
            <p className="flex h-full items-center justify-center p-6 text-center text-sm text-primary-foreground">
              {error}
            </p>
          ) : (
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="h-full w-full object-cover"
            />
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleCapture} disabled={!!error || isCapturing}>
            <Camera className="size-4" />
            {isCapturing ? "Capturing..." : "Capture"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
