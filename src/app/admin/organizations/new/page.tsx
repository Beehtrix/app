import { Heading } from "@/components/admin/navigation/heading";
import { CreateOrganizationForm } from "@/components/admin/organizations/create-organization-form";
import { isAuthenticated } from "@/lib/auth/helpers";
import { redirect } from "next/navigation";

export default async function CreateOrganizationPage() {
  const result = await isAuthenticated();

  if (!result?.user) {
    redirect("/login");
  }
  return (
    <div className="container mx-auto space-y-4">
      <Heading
        title="Create Organization"
        description="Onboard a new Brand or Creator organization."
      />
      <CreateOrganizationForm />
    </div>
  );
}
