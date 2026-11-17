import ResetPasswordForm from "@/features/auth/components/ResetPasswordForm";
import AuthDesk from "@/features/auth/components/AuthDesk";

export default function ResetPasswordPage() {
  return (
    <AuthDesk
      eyebrow="Account Recovery"
      title="Reset Password"
      description="Choose a new password for your account. It has to meet every rule listed below."
    >
      <ResetPasswordForm />
    </AuthDesk>
  );
}
