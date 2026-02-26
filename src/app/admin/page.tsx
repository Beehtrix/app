import { requireAdmin } from "@/lib/auth/helpers";

async function AdminPage() {
  await requireAdmin();

  return <div>AdminPage</div>;
}

export default AdminPage;
