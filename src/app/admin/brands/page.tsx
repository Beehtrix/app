import { Heading } from "@/components/shared/navigation/heading";
import { OrganizationsDataTable as DataTable } from "@/features/admins/components/data-table";
import { requireAdmin } from "@/lib/auth-helpers";
import { db } from "@/lib/prisma";

const UNPAID_STATUSES = ["open", "uncollectible"];

export default async function OrganizationsPage() {
  await requireAdmin();

  const brands = await db.brand.findMany({
    select: {
      currency: true,
      organization: {
        select: { id: true, name: true, createdAt: true },
      },
      campaigns: { select: { id: true } },
      invoices: {
        where: { stripeInvoiceStatus: { in: UNPAID_STATUSES } },
        select: {
          stripeInvoiceAmountDue: true,
          stripeInvoiceAmountPaid: true,
        },
      },
    },
  });

  const rows = brands.map((brand) => ({
    id: brand.organization.id,
    name: brand.organization.name,
    type: "brand" as const,
    createdAt: brand.organization.createdAt,
    currency: brand.currency,
    totalCampaigns: brand.campaigns.length,
    unpaidCents: brand.invoices.reduce(
      (sum, inv) =>
        sum +
        ((inv.stripeInvoiceAmountDue ?? 0) -
          (inv.stripeInvoiceAmountPaid ?? 0)),
      0,
    ),
  }));

  return (
    <div className="container mx-auto space-y-6">
      <Heading title="Brands" description="Manage your brands and users." />
      <DataTable
        data={rows}
        basePath="/admin/brands"
        organizationType="brand"
      />
    </div>
  );
}
