"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Check, Loader2, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useAction } from "next-safe-action/hooks";
import * as React from "react";
import { Controller, type Resolver, useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { SectionShell } from "@/components/shared/admin/shared/section-shell";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldSet,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import {
  StickyFooter,
  StickyFooterStatus,
} from "@/components/ui/sticky-footer";
import { Textarea } from "@/components/ui/textarea";
import {
  adminTransitionCampaignStatusAction,
  adminUpdateCampaignAction,
} from "@/features/campaigns/actions";
import { updateCampaignSchema } from "@/features/campaigns/schema";
import {
  type CampaignStatus,
  getNextStatuses,
} from "@/features/campaigns/status";
import type { Campaign } from "@/generated/prisma/client";
import { useDirtyGuard } from "@/hooks/use-dirty-guard";
import { formatCurrency } from "@/lib/format";
import { cn } from "@/lib/utils";

type BrandWithOrg = {
  paymentTerms: number | null;
  organization: { name: string };
};

const schema = updateCampaignSchema.extend({
  brandId: z.string(),
  id: z.string(),
});

type FormValues = z.infer<typeof schema>;

interface LineItemSummary {
  id: string;
  description: string;
  amount: number;
  creatorId: string;
  creator: { id: string; organization: { name: string } };
}

interface EditCampaignFormProps {
  initialData: Campaign & { brand: BrandWithOrg | null };
  brands: { id: string; name: string }[];
  lineItems?: LineItemSummary[];
  platformFeeAmount?: number;
  invoicePaid?: boolean;
}

export function EditCampaignForm({
  initialData,
  brands,
  lineItems = [],
  platformFeeAmount = 0,
  invoicePaid = false,
}: EditCampaignFormProps) {
  const router = useRouter();
  const [discardOpen, setDiscardOpen] = React.useState(false);

  const defaultValues: FormValues = {
    id: initialData.id,
    brandId: initialData.brandId,
    name: initialData.name,
    brief: initialData.brief || "",
    referenceId: initialData.referenceId || "",
  };

  const form = useForm<FormValues>({
    resolver: zodResolver(schema) as Resolver<FormValues>,
    defaultValues,
    mode: "onBlur",
  });

  const { execute, status } = useAction(adminUpdateCampaignAction, {
    onSuccess: () => {
      form.reset(form.getValues());
      toast.success("Campaign updated successfully");
      router.refresh();
    },
    onError: ({ error }) => {
      toast.error(error.serverError ?? "Failed to update campaign");
    },
  });

  const { execute: executeTransition, status: transitionStatus } = useAction(
    adminTransitionCampaignStatusAction,
    {
      onSuccess: () => {
        toast.success("Campaign status updated");
        router.refresh();
      },
      onError: ({ error }) => {
        toast.error(error.serverError || "Failed to update campaign status");
      },
    },
  );

  function onSubmit(values: FormValues) {
    const { id, brandId, ...data } = values;

    execute({
      id,
      organizationId: brandId,
      data,
    });
  }

  const isDirty = form.formState.isDirty;
  const isValid = form.formState.isValid;
  const isSubmitting = status === "executing";
  const isTransitioning = transitionStatus === "executing";
  const nextStatuses = getNextStatuses(initialData.status as CampaignStatus);
  const isDraft = initialData.status === "draft";

  useDirtyGuard(isDirty);

  function handleDiscard() {
    form.reset(defaultValues);
    setDiscardOpen(false);
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8 pb-32">
      <SectionShell
        title="Details"
        description="Update campaign details and settings."
      >
        <FieldSet>
          <FieldGroup>
            <Controller
              control={form.control}
              name="brandId"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel>Brand</FieldLabel>
                  <Select
                    onValueChange={field.onChange}
                    defaultValue={field.value}
                    disabled
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select brand" />
                    </SelectTrigger>
                    <SelectContent>
                      {brands.map((brand) => (
                        <SelectItem key={brand.id} value={brand.id}>
                          {brand.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />

            <Controller
              control={form.control}
              name="name"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel>Campaign name</FieldLabel>
                  <Input {...field} />
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />

            <Controller
              control={form.control}
              name="brief"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel>Brief</FieldLabel>
                  <Textarea {...field} value={field.value || ""} />
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />

            <Controller
              control={form.control}
              name="referenceId"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel>Reference ID</FieldLabel>
                  <Input
                    {...field}
                    value={field.value || ""}
                    placeholder="e.g. pO-2024-001"
                    disabled={!isDraft}
                  />
                  {!isDraft && (
                    <FieldDescription>
                      Reference ID is locked after the campaign leaves draft.
                    </FieldDescription>
                  )}
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />
          </FieldGroup>
        </FieldSet>
      </SectionShell>

      <CampaignStatusStepper
        campaign={initialData}
        lineItems={lineItems}
        platformFeeAmount={platformFeeAmount}
        nextStatuses={nextStatuses}
        executeTransition={executeTransition}
        isTransitioning={isTransitioning}
        invoicePaid={invoicePaid}
      />

      <StickyFooter>
        <StickyFooterStatus
          message={isDirty ? "You have unsaved changes" : "No unsaved changes"}
        />
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            onClick={() => setDiscardOpen(true)}
            disabled={!isDirty || isSubmitting}
          >
            Discard
          </Button>
          <Button type="submit" disabled={!isDirty || !isValid || isSubmitting}>
            {isSubmitting && <Loader2 className="mr-1.5 size-4 animate-spin" />}
            Save changes
          </Button>
        </div>
      </StickyFooter>

      <AlertDialog open={discardOpen} onOpenChange={setDiscardOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Discard changes?</AlertDialogTitle>
            <AlertDialogDescription>
              Your changes haven&apos;t been saved. This will revert the form to
              the last saved state.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep editing</AlertDialogCancel>
            <AlertDialogAction onClick={handleDiscard}>
              Discard changes
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </form>
  );
}

const STEPS: { id: CampaignStatus; label: string; description: string }[] = [
  { id: "draft", label: "Draft", description: "Set up details and line items" },
  {
    id: "active",
    label: "Active",
    description: "Invoice sent, payouts pending",
  },
  {
    id: "completed",
    label: "Completed",
    description: "All deliverables wrapped",
  },
];

function CampaignStatusStepper({
  campaign,
  lineItems,
  platformFeeAmount,
  nextStatuses,
  executeTransition,
  isTransitioning,
  invoicePaid,
}: {
  campaign: Campaign & { brand: BrandWithOrg | null };
  lineItems: LineItemSummary[];
  platformFeeAmount: number;
  nextStatuses: CampaignStatus[];
  executeTransition: (input: {
    campaignId: string;
    newStatus: CampaignStatus;
  }) => void;
  isTransitioning: boolean;
  invoicePaid: boolean;
}) {
  const status = campaign.status as CampaignStatus;

  if (status === "cancelled") {
    return (
      <SectionShell
        title="Status"
        description="This campaign has been cancelled."
      >
        <div className="flex items-center gap-2.5 text-sm">
          <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-destructive/15 text-destructive ring-1 ring-destructive/30">
            <X className="size-3" />
          </span>
          <span className="text-muted-foreground">
            No further actions are available.
          </span>
        </div>
      </SectionShell>
    );
  }

  const currentIdx = STEPS.findIndex((s) => s.id === status);
  const forwardStatus = nextStatuses.find((s) => s !== "cancelled");
  const canCancel = nextStatuses.includes("cancelled");
  const copy = forwardStatus ? WORKFLOW_COPY[status] : null;

  return (
    <SectionShell
      title="Status"
      description="Track this campaign through its lifecycle."
    >
      <ol className="flex items-start">
        {STEPS.map((step, idx) => {
          const isPast = idx < currentIdx;
          const isCurrent = idx === currentIdx;
          // Terminal step renders as done rather than "current" with its index.
          const isDone = isPast || (isCurrent && status === "completed");
          return (
            <li
              key={step.id}
              className="relative flex flex-1 flex-col items-center text-center"
            >
              {idx > 0 && (
                <span
                  className={cn(
                    "absolute top-[11px] left-0 right-[calc(50%+16px)] h-px",
                    idx <= currentIdx ? "bg-success" : "bg-border",
                  )}
                />
              )}
              {idx < STEPS.length - 1 && (
                <span
                  className={cn(
                    "absolute top-[11px] left-[calc(50%+16px)] right-0 h-px",
                    idx < currentIdx ? "bg-success" : "bg-border",
                  )}
                />
              )}
              <div
                className={cn(
                  "relative z-10 flex size-6 items-center justify-center rounded-full ring-1 bg-background",
                  isDone && "bg-success/15 text-success ring-success/40",
                  isCurrent &&
                    !isDone &&
                    "bg-primary/15 text-primary ring-2 ring-primary/50",
                  !isDone && !isCurrent && "text-muted-foreground ring-border",
                )}
              >
                {isDone ? (
                  <Check className="size-3" />
                ) : (
                  <span className="text-[10px] font-semibold">{idx + 1}</span>
                )}
              </div>
              <p
                className={cn(
                  "mt-2 text-xs font-medium",
                  isCurrent ? "text-foreground" : "text-muted-foreground",
                )}
              >
                {step.label}
              </p>
            </li>
          );
        })}
      </ol>

      {forwardStatus && copy && (
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <p className="max-w-sm text-xs text-muted-foreground">
            {forwardStatus === "completed" && !invoicePaid
              ? "The brand invoice must be paid before this campaign can be completed."
              : copy.description}
          </p>
          <div className="flex items-center gap-2">
            {canCancel && (
              <ConfirmDialog
                title="Cancel this campaign?"
                description="The campaign will be marked as cancelled. This action cannot be undone."
                confirmLabel="Cancel campaign"
                onConfirm={() =>
                  executeTransition({
                    campaignId: campaign.id,
                    newStatus: "cancelled",
                  })
                }
                isPending={isTransitioning}
                trigger={
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="text-muted-foreground hover:text-destructive"
                  >
                    Cancel campaign
                  </Button>
                }
              />
            )}
            {forwardStatus === "active" ? (
              <ActivateDialog
                campaign={campaign}
                lineItems={lineItems}
                platformFeeAmount={platformFeeAmount}
                onConfirm={() =>
                  executeTransition({
                    campaignId: campaign.id,
                    newStatus: "active",
                  })
                }
                isPending={isTransitioning}
              />
            ) : (
              <ConfirmDialog
                title={copy.confirmTitle}
                description={copy.confirmDescription}
                confirmLabel={copy.primaryLabel}
                onConfirm={() =>
                  executeTransition({
                    campaignId: campaign.id,
                    newStatus: forwardStatus,
                  })
                }
                isPending={isTransitioning}
                trigger={
                  <Button
                    type="button"
                    className="px-4"
                    disabled={forwardStatus === "completed" && !invoicePaid}
                  >
                    {copy.primaryLabel}
                  </Button>
                }
              />
            )}
          </div>
        </div>
      )}
    </SectionShell>
  );
}

const WORKFLOW_COPY: Partial<
  Record<
    CampaignStatus,
    {
      description: string;
      primaryLabel: string;
      confirmTitle: string;
      confirmDescription: string;
    }
  >
> = {
  draft: {
    description:
      "Activating sends an invoice to the brand and sets up pending payouts for each creator.",
    primaryLabel: "Activate campaign",
    confirmTitle: "Activate this campaign?",
    confirmDescription:
      "This will create a Stripe invoice and set up payouts. This action cannot be undone.",
  },
  active: {
    description:
      "Mark the campaign as completed once all deliverables are finalized.",
    primaryLabel: "Mark as completed",
    confirmTitle: "Mark this campaign as completed?",
    confirmDescription:
      "Completed campaigns can no longer be modified. This action cannot be undone.",
  },
};

function ActivateDialog({
  campaign,
  lineItems,
  platformFeeAmount,
  onConfirm,
  isPending,
}: {
  campaign: Campaign & { brand: BrandWithOrg | null };
  lineItems: LineItemSummary[];
  platformFeeAmount: number;
  onConfirm: () => void;
  isPending: boolean;
}) {
  const lineItemsTotal = lineItems.reduce((sum, li) => sum + li.amount, 0);
  const totalAmount = lineItemsTotal + platformFeeAmount;
  const hasLineItems = lineItems.length > 0;

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button type="button" variant="outline">
          Activate campaign
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent className="sm:max-w-lg">
        <AlertDialogHeader>
          <AlertDialogTitle>Activate Campaign</AlertDialogTitle>
        </AlertDialogHeader>

        <div className="space-y-4 text-sm">
          <p className="text-muted-foreground">
            This will create a Stripe invoice for the brand and set up pending
            payouts for each creator. This action cannot be undone.
          </p>

          <Separator />

          <dl className="grid grid-cols-2 gap-x-6 gap-y-2">
            <div>
              <dt className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Brand
              </dt>
              <dd className="mt-0.5 font-medium">
                {campaign.brand?.organization.name ?? "—"}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Payment Terms
              </dt>
              <dd className="mt-0.5 font-medium">
                {campaign.brand?.paymentTerms ?? 30} days
              </dd>
            </div>
            {campaign.referenceId && (
              <div>
                <dt className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  Reference ID
                </dt>
                <dd className="mt-0.5 font-medium font-mono">
                  {campaign.referenceId}
                </dd>
              </div>
            )}
            <div>
              <dt className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Invoice Total
              </dt>
              <dd className="mt-0.5 font-semibold font-mono">
                {hasLineItems
                  ? formatCurrency(totalAmount, campaign.currency)
                  : "—"}
              </dd>
            </div>
          </dl>

          {hasLineItems && (
            <>
              <Separator />
              <div className="space-y-1.5">
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  Line Items
                </p>
                <ul className="space-y-1">
                  {lineItems.map((li) => (
                    <li
                      key={li.id}
                      className="flex items-center justify-between"
                    >
                      <span>
                        {li.description}{" "}
                        <span className="text-muted-foreground">
                          . {li.creator.organization.name}
                        </span>
                      </span>
                      <span className="font-mono text-xs">
                        {formatCurrency(li.amount, campaign.currency)}
                      </span>
                    </li>
                  ))}
                  {platformFeeAmount > 0 && (
                    <li className="flex items-center justify-between text-muted-foreground">
                      <span>Platform fee</span>
                      <span className="font-mono text-xs">
                        {formatCurrency(platformFeeAmount, campaign.currency)}
                      </span>
                    </li>
                  )}
                </ul>
              </div>
            </>
          )}

          {!hasLineItems && (
            <p className="text-destructive text-xs font-medium">
              This campaign needs at least one creator line item before it can
              be activated.
            </p>
          )}
        </div>

        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={onConfirm}
            disabled={isPending || !hasLineItems}
          >
            {isPending ? <Loader2 className="size-4 animate-spin" /> : null}
            Activate & Send Invoice
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
