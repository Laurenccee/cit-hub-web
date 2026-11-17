"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { NoticeDesk } from "@/components/shared/NoticeDesk";
import { ROUTES } from "@/utils/constants/routes";

interface RouteErrorProps {
  error: unknown;
  retry: () => void;
}

function getDigest(error: unknown): string | undefined {
  if (typeof error !== "object" || error === null) return undefined;
  const digest = (error as { digest?: unknown }).digest;
  return typeof digest === "string" ? digest : undefined;
}

/** Shared fallback UI for route-segment error boundaries. */
export function RouteError({ error, retry }: RouteErrorProps) {
  const digest = getDigest(error);

  useEffect(() => {
    console.error("Route error:", error);
  }, [error]);

  return (
    <NoticeDesk
      code="500"
      title="Dispatch Interrupted"
      description="This page failed to print. Try the press again, or return to the front page."
      reference={digest}
      actions={
        <>
          <Button onClick={() => retry()}>Try Again</Button>
          <Button asChild variant="outline">
            <Link href={ROUTES.HOME}>Go Home</Link>
          </Button>
        </>
      }
    />
  );
}
