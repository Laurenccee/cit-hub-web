import AuthDesk from "@/features/auth/components/AuthDesk";
import ForgetPasswordForm from "@/features/auth/components/ForgetPasswordForm";
import { ROUTES } from "@/utils/constants/routes";
import { ArrowLeft02Icon, InformationSquareIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import Link from "next/link";

export default function ForgetPasswordPage() {
  return (
    <AuthDesk
      eyebrow="Account Recovery"
      title="Forget Password"
      description="Enter the email on file and the desk will send a reset link."
      footer={
        <Link
          href={ROUTES.SIGN_IN}
          className="flex items-center gap-2 font-teletype text-2xs font-bold uppercase tracking-widest text-foreground hover:text-primary"
        >
          <HugeiconsIcon icon={ArrowLeft02Icon} color="currentColor" size={14} />
          Back to Sign In
        </Link>
      }
    >
      <div className="flex flex-col gap-4">
        <ForgetPasswordForm />

        <div className="flex items-start gap-3 border-2 border-foreground/30 bg-secondary/40 p-3">
          <HugeiconsIcon
            icon={InformationSquareIcon}
            color="currentColor"
            size={20}
            className="mt-0.5 shrink-0 text-primary"
          />
          <p className="font-press-serif text-xs italic leading-relaxed text-muted-foreground">
            Can&apos;t reach your email? Contact the support collective for
            manual account verification.
          </p>
        </div>
      </div>
    </AuthDesk>
  );
}
