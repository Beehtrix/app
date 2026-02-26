import { redirect } from "next/navigation";
import { requireOrgOnboarded } from "@/lib/auth/helpers";

async function Homepage() {
  await requireOrgOnboarded();
  redirect("/dashboard");
}

export default Homepage;
