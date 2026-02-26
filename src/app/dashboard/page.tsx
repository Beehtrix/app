import { requireOrgOnboarded } from "@/lib/auth/helpers";

async function DashboardPage() {
  await requireOrgOnboarded();
  return <div>DashboardPage</div>;
}

export default DashboardPage;
