import Link from "next/link";
import { Button } from "@/components/ui/button";
import { NoticeDesk } from "@/components/shared/NoticeDesk";
import { ROUTES } from "@/utils/constants/routes";

export default function NotFound() {
  return (
    <NoticeDesk
      code="404"
      title="Dispatch Not Found"
      description="This page was never printed, or the edition has been withdrawn from the archive."
      actions={
        <Button asChild>
          <Link href={ROUTES.HOME}>Back to the Front Page</Link>
        </Button>
      }
    />
  );
}
