import { Heading } from "@/components/shared/navigation/heading";
import { BrandsDataTable } from "@/features/brands/components/admin/brands-data-table";
import { getBrandsWithBillingSummary } from "@/features/brands/db";
import { requireAdmin } from "@/lib/auth-helpers";

export default async function BrandsPage() {
  await requireAdmin();

  const brands = await getBrandsWithBillingSummary();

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
      <BrandsDataTable data={rows} />
    </div>
  );
}
