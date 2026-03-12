import { redirect } from "next/navigation";
import { requireAuth } from "@/lib/auth/helpers";

async function DashboardPage() {
  const auth = await requireAuth();

  if (!auth.session || !auth.organization) {
    redirect("/login");
  }

  if (!auth.organization.onboardingComplete) {
    redirect("/onboarding");
  }

  return <div>{auth.organization.type} Page</div>;
}

export default DashboardPage;
