import SignInForm from "@/features/auth/components/SignInForm";
import AuthDesk from "@/features/auth/components/AuthDesk";

export default function SignInPage() {
  return (
    <AuthDesk
      eyebrow="Members Only"
      title="Sign In"
      description="Welcome back. Sign in to reach the registrar, the wire desk, and the student records."
    >
      <SignInForm />
    </AuthDesk>
  );
}
