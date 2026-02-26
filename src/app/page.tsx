import { redirect } from "next/navigation";
import { isAuthenticated } from "@/lib/auth/helpers";

async function Homepage() {
  const result = await isAuthenticated();

  if (!result?.user) {
    redirect("/login");
  }

  redirect("/dashboard");
}

export default Homepage;
