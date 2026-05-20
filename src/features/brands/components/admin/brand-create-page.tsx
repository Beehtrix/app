"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAction } from "next-safe-action/hooks";
import * as React from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { SectionShell } from "@/components/shared/admin/shared/section-shell";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { CountryCombobox } from "@/components/ui/country-combobox";
import { CurrencyCombobox } from "@/components/ui/currency-combobox";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  StickyFooter,
  StickyFooterStatus,
} from "@/components/ui/sticky-footer";
import { TaxIdTypeCombobox } from "@/components/ui/tax-id-type-combobox";
import { adminCreateBrandAction } from "@/features/brands/actions";
import {
  type CreateBrandInput,
  createBrandSchema,
} from "@/features/brands/schema";
import { useDirtyGuard } from "@/hooks/use-dirty-guard";

type FormValues = CreateBrandInput;

function emptyDefaults(): FormValues {
  return {
    name: "",
    ownerEmail: "",
    ownerName: "",
    billingEmail: "",
    currency: "EUR",
    paymentTerms: 30,
    taxId: "",
    taxIdType: "",
    billingAddress: {
      line1: "",
      line2: "",
      city: "",
      state: "",
      postalCode: "",
      country: "",
    },
  };
}

function OptionalLabel({ children }: { children: React.ReactNode }) {
  return (
    <FieldLabel>
      {children}
      <span className="ml-1.5 text-xs font-normal text-muted-foreground">
        · optional
      </span>
    </FieldLabel>
  );
}

export function BrandCreatePage() {
  const router = useRouter();
  const [discardOpen, setDiscardOpen] = React.useState(false);

  const form = useForm<FormValues>({
    resolver: zodResolver(createBrandSchema),
    defaultValues: emptyDefaults(),
    mode: "onBlur",
  });

  const hasSubmittedRef = React.useRef(false);

  // Default billing email to owner email when admin tabs out of owner email
  // and billing email is still empty.
  const ownerEmail = form.watch("ownerEmail");
  React.useEffect(() => {
    if (!ownerEmail) return;
    if (!form.getValues("billingEmail")) {
      form.setValue("billingEmail", ownerEmail, { shouldDirty: false });
    }
  }, [ownerEmail, form]);

  useDirtyGuard(form.formState.isDirty && !hasSubmittedRef.current);

  const { execute, status } = useAction(adminCreateBrandAction, {
    onSuccess: ({ data }) => {
      hasSubmittedRef.current = true;
      toast.success("Brand created");
      if (data?.orgId) {
        router.push(`/admin/brands/${data.orgId}`);
      } else {
        router.push("/admin/brands");
      }
    },
    onError: ({ error }) => {
      toast.error(error.serverError ?? "Failed to create brand");
    },
  });

  const isPending = status === "executing";
  const isValid = form.formState.isValid;
  const requiredCount = countMissingRequired(form.getValues());
  const readinessMessage = isValid
    ? "Ready to create"
    : `Fill in ${requiredCount} required field${requiredCount === 1 ? "" : "s"} to create`;

  function onSubmit(values: FormValues) {
    execute(values);
  }

  function handleDiscard() {
    setDiscardOpen(false);
    router.push("/admin/brands");
  }

  const nameValue = form.watch("name");

  return (
    <div className="pb-32">
      <Link
        href="/admin/brands"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        Brands
      </Link>

      <form onSubmit={form.handleSubmit(onSubmit)} className="mt-6 space-y-10">
        <header className="space-y-1">
          <Controller
            control={form.control}
            name="name"
            render={({ field }) => (
              <input
                {...field}
                placeholder="Untitled brand"
                aria-label="Brand name"
                className="w-full border-0 bg-transparent font-[family-name:var(--font-brand),var(--font-sans),system-ui] text-3xl font-semibold leading-[1.1] tracking-[-0.03em] outline-none placeholder:text-muted-foreground/40"
              />
            )}
          />
          <p className="text-xs text-muted-foreground">
            New brand · draft until created
          </p>
        </header>

        <SectionShell
          title="Contact Person"
          description="The contact person for this brand."
        >
          <FieldGroup>
            <div className="grid gap-4 sm:grid-cols-2">
              <Controller
                control={form.control}
                name="ownerName"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid || undefined}>
                    <FieldLabel htmlFor="ownerName">Contact name</FieldLabel>
                    <Input
                      id="ownerName"
                      {...field}
                      aria-invalid={fieldState.invalid || undefined}
                    />
                    {fieldState.error?.message ? (
                      <FieldError>{fieldState.error.message}</FieldError>
                    ) : null}
                  </Field>
                )}
              />
              <Controller
                control={form.control}
                name="ownerEmail"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid || undefined}>
                    <FieldLabel htmlFor="ownerEmail">Contact email</FieldLabel>
                    <Input
                      id="ownerEmail"
                      type="email"
                      {...field}
                      aria-invalid={fieldState.invalid || undefined}
                    />
                    {fieldState.error?.message ? (
                      <FieldError>{fieldState.error.message}</FieldError>
                    ) : null}
                  </Field>
                )}
              />
            </div>
          </FieldGroup>
        </SectionShell>

        <SectionShell
          title="Billing"
          description="Invoiced from day one. Currency is snapshotted onto every campaign and cannot change later."
        >
          <FieldGroup>
            <div className="grid gap-4 sm:grid-cols-2">
              <Controller
                control={form.control}
                name="billingEmail"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid || undefined}>
                    <FieldLabel htmlFor="billingEmail">
                      Billing email
                    </FieldLabel>
                    <Input
                      id="billingEmail"
                      type="email"
                      {...field}
                      aria-invalid={fieldState.invalid || undefined}
                    />
                    {fieldState.error?.message ? (
                      <FieldError>{fieldState.error.message}</FieldError>
                    ) : (
                      <FieldDescription>
                        Defaults to contact email if left blank. Invoices will
                        be sent here.
                      </FieldDescription>
                    )}
                  </Field>
                )}
              />
              <Controller
                control={form.control}
                name="currency"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid || undefined}>
                    <FieldLabel>Currency</FieldLabel>
                    <CurrencyCombobox
                      value={field.value}
                      onChange={field.onChange}
                      invalid={fieldState.invalid}
                    />
                    {fieldState.error?.message ? (
                      <FieldError>{fieldState.error.message}</FieldError>
                    ) : (
                      <FieldDescription>
                        Snapshotted on every campaign, cannot change once first
                        invoice is finalized.
                      </FieldDescription>
                    )}
                  </Field>
                )}
              />
            </div>

            <Controller
              control={form.control}
              name="billingAddress.line1"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid || undefined}>
                  <FieldLabel htmlFor="billingAddress.line1">
                    Address line 1
                  </FieldLabel>
                  <Input
                    id="billingAddress.line1"
                    {...field}
                    aria-invalid={fieldState.invalid || undefined}
                  />
                  {fieldState.error?.message ? (
                    <FieldError>{fieldState.error.message}</FieldError>
                  ) : null}
                </Field>
              )}
            />

            <Controller
              control={form.control}
              name="billingAddress.line2"
              render={({ field }) => (
                <Field>
                  <OptionalLabel>Address line 2</OptionalLabel>
                  <Input {...field} value={field.value ?? ""} />
                </Field>
              )}
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <Controller
                control={form.control}
                name="billingAddress.city"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid || undefined}>
                    <FieldLabel htmlFor="billingAddress.city">City</FieldLabel>
                    <Input
                      id="billingAddress.city"
                      {...field}
                      aria-invalid={fieldState.invalid || undefined}
                    />
                    {fieldState.error?.message ? (
                      <FieldError>{fieldState.error.message}</FieldError>
                    ) : null}
                  </Field>
                )}
              />
              <Controller
                control={form.control}
                name="billingAddress.postalCode"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid || undefined}>
                    <FieldLabel htmlFor="billingAddress.postalCode">
                      Postal code
                    </FieldLabel>
                    <Input
                      id="billingAddress.postalCode"
                      {...field}
                      aria-invalid={fieldState.invalid || undefined}
                    />
                    {fieldState.error?.message ? (
                      <FieldError>{fieldState.error.message}</FieldError>
                    ) : null}
                  </Field>
                )}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Controller
                control={form.control}
                name="billingAddress.state"
                render={({ field }) => (
                  <Field>
                    <OptionalLabel>State / region</OptionalLabel>
                    <Input {...field} value={field.value ?? ""} />
                  </Field>
                )}
              />
              <Controller
                control={form.control}
                name="billingAddress.country"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid || undefined}>
                    <FieldLabel>Country</FieldLabel>
                    <CountryCombobox
                      value={field.value}
                      onChange={field.onChange}
                      invalid={fieldState.invalid}
                    />
                    {fieldState.error?.message ? (
                      <FieldError>{fieldState.error.message}</FieldError>
                    ) : null}
                  </Field>
                )}
              />
            </div>
          </FieldGroup>
        </SectionShell>

        <SectionShell
          title="Tax & invoicing"
          description="Tax identification and payment terms for this brand."
        >
          <FieldGroup>
            <div className="grid gap-4 sm:grid-cols-2">
              <Controller
                control={form.control}
                name="taxId"
                render={({ field }) => (
                  <Field>
                    <OptionalLabel>Tax ID</OptionalLabel>
                    <Input {...field} value={field.value ?? ""} />
                    <FieldDescription>
                      VAT, EIN, or local tax registration number.
                    </FieldDescription>
                  </Field>
                )}
              />
              <Controller
                control={form.control}
                name="taxIdType"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid || undefined}>
                    <FieldLabel>Tax ID type</FieldLabel>
                    <TaxIdTypeCombobox
                      value={field.value ?? ""}
                      onChange={field.onChange}
                      invalid={fieldState.invalid}
                    />
                    {fieldState.error?.message ? (
                      <FieldError>{fieldState.error.message}</FieldError>
                    ) : (
                      <FieldDescription>
                        Defaults to the country&apos;s primary type if blank.
                      </FieldDescription>
                    )}
                  </Field>
                )}
              />
            </div>
            <Controller
              control={form.control}
              name="paymentTerms"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid || undefined}>
                  <FieldLabel htmlFor="paymentTerms">
                    Payment terms (days)
                  </FieldLabel>
                  <Input
                    id="paymentTerms"
                    type="number"
                    value={field.value ?? ""}
                    onChange={(e) =>
                      field.onChange(
                        e.target.value === ""
                          ? undefined
                          : Number(e.target.value),
                      )
                    }
                    onBlur={field.onBlur}
                    name={field.name}
                    ref={field.ref}
                    aria-invalid={fieldState.invalid || undefined}
                  />
                  {fieldState.error?.message ? (
                    <FieldError>{fieldState.error.message}</FieldError>
                  ) : (
                    <FieldDescription>
                      When invoices are due after issue.
                    </FieldDescription>
                  )}
                </Field>
              )}
            />
          </FieldGroup>
        </SectionShell>

        <StickyFooter>
          <StickyFooterStatus message={readinessMessage} />
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                if (form.formState.isDirty) {
                  setDiscardOpen(true);
                } else {
                  router.push("/admin/brands");
                }
              }}
            >
              Discard
            </Button>
            <Button type="submit" disabled={!isValid || isPending}>
              {isPending ? (
                <Loader2 className="mr-1.5 size-4 animate-spin" />
              ) : null}
              Create brand
            </Button>
          </div>
        </StickyFooter>
      </form>

      <AlertDialog open={discardOpen} onOpenChange={setDiscardOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Discard {nameValue ? nameValue : "this brand"}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Your changes haven&apos;t been saved. This can&apos;t be undone.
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
    </div>
  );
}

function countMissingRequired(values: FormValues): number {
  let n = 0;
  if (!values.name || values.name.length < 2) n += 1;
  if (!values.ownerName || values.ownerName.length < 2) n += 1;
  if (!values.ownerEmail) n += 1;
  if (!values.billingEmail) n += 1;
  if (!values.currency) n += 1;
  if (!values.billingAddress?.line1) n += 1;
  if (!values.billingAddress?.city) n += 1;
  if (!values.billingAddress?.postalCode) n += 1;
  if (!values.billingAddress?.country) n += 1;
  if (!values.paymentTerms) n += 1;
  return n;
}
