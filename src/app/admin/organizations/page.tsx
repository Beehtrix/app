import { Heading } from "@/components/admin/navigation/heading";
import { DataTable } from "@/components/admin/organizations/data-table";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";

export default async function OrganizationsPage() {
  return (
    <div className="container mx-auto space-y-4">
      <Heading
        title="Organizations"
        description="Manage your organizations and users."
        action={
          <Button size="lg">
            <Plus className="mr-2 h-4 w-4" />
            Add Organization
          </Button>
        }
      />
      <DataTable data={[]} />
    </div>
  );
}
