import { notFound, redirect } from "next/navigation";
import { isAuthenticated } from "@/lib/auth-helpers";

async function Homepage() {
  const session = await isAuthenticated();
  if (!session?.user || session.user.role !== "admin") {
    notFound();
  }
  redirect("/admin");
}

export default Homepage;
