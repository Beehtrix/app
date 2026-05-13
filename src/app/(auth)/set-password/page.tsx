import { redirect } from "next/navigation";
import { CreatePasswordForm } from "@/features/auth/components/ui/create-password-form";
import { isAuthenticated } from "@/lib/auth-helpers";

async function SetPasswordPage() {
  const session = await isAuthenticated();
  if (!session?.user) redirect("/login");

  if (session.user.role === "admin") {
    redirect("/admin");
  }

  return (
    <div className="w-full max-w-lg">
      <CreatePasswordForm />
    </div>
  );
}

export default SetPasswordPage;
