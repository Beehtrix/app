"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, Loader2, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAction } from "next-safe-action/hooks";
import * as React from "react";
import { Controller, useFieldArray, useForm } from "react-hook-form";
import { toast } from "sonner";
import { SectionShell } from "@/components/shared/admin/shared/section-shell";
import {
  PLATFORM_LABELS,
  PLATFORM_OPTIONS,
  PLATFORM_URL_PLACEHOLDERS,
  PlatformIcon,
} from "@/components/shared/platform-icon";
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
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  StickyFooter,
  StickyFooterStatus,
} from "@/components/ui/sticky-footer";
import { adminCreateCreatorAction } from "@/features/creators/actions";
import {
  type CreateCreatorInput,
  createCreatorSchema,
} from "@/features/creators/schema";
import { STRIPE_CONNECT_COUNTRY_OPTIONS } from "@/features/creators/stripe-supported-countries";
import { useDirtyGuard } from "@/hooks/use-dirty-guard";

type FormValues = CreateCreatorInput;

function emptyDefaults(): FormValues {
  return {
    name: "",
    ownerName: "",
    ownerEmail: "",
    // Country is required by Stripe at create time; the empty default
    // is intentional so the form starts invalid and the admin must pick.
    country: "" as FormValues["country"],
    channels: [
      { platform: "youtube", handle: "", url: "", followerCount: undefined },
    ],
  };
}

function formatReach(channels: FormValues["channels"]): string {
  const total = channels.reduce(
    (sum, c) =>
      sum + (typeof c.followerCount === "number" ? c.followerCount : 0),
    0,
  );
  if (total === 0) return "— total reach";
  if (total >= 1_000_000)
    return `${(total / 1_000_000).toFixed(1)}M total reach`;
  if (total >= 1_000) return `${Math.round(total / 1_000)}K total reach`;
  return `${total} total reach`;
}

export function CreatorCreatePage() {
  const router = useRouter();
  const [discardOpen, setDiscardOpen] = React.useState(false);

  const form = useForm<FormValues>({
    resolver: zodResolver(createCreatorSchema),
    defaultValues: emptyDefaults(),
    mode: "onBlur",
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "channels",
  });

  const hasSubmittedRef = React.useRef(false);

  useDirtyGuard(form.formState.isDirty && !hasSubmittedRef.current);

  const { execute, status } = useAction(adminCreateCreatorAction, {
    onSuccess: ({ data }) => {
      hasSubmittedRef.current = true;
      toast.success("Creator created");
      if (data?.orgId) {
        router.push(`/admin/creators/${data.orgId}`);
      } else {
        router.push("/admin/creators");
      }
    },
    onError: ({ error }) => {
      toast.error(error.serverError ?? "Failed to create creator");
    },
  });

  const isPending = status === "executing";
  const isValid = form.formState.isValid;
  const channelsValue = form.watch("channels");
  const requiredCount = countMissingRequired(form.getValues());
  const readinessMessage = isValid
    ? "Ready to create"
    : `Fill in ${requiredCount} required field${requiredCount === 1 ? "" : "s"} to create`;

  function onSubmit(values: FormValues) {
    execute(values);
  }

  function handleDiscard() {
    setDiscardOpen(false);
    router.push("/admin/creators");
  }

  return (
    <div className="pb-32">
      <Link
        href="/admin/creators"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        Creators
      </Link>

      <form onSubmit={form.handleSubmit(onSubmit)} className="mt-6 space-y-10">
        <header className="space-y-1">
          <Controller
            control={form.control}
            name="name"
            render={({ field }) => (
              <input
                {...field}
                placeholder="Untitled creator"
                aria-label="Creator name"
                className="w-full border-0 bg-transparent font-[family-name:var(--font-brand),var(--font-sans),system-ui] text-3xl font-semibold leading-[1.1] tracking-[-0.03em] outline-none placeholder:text-muted-foreground/40"
              />
            )}
          />
          <p className="text-xs text-muted-foreground">
            New creator · draft until created
          </p>
        </header>

        <SectionShell
          title="Owner"
          description="Primary contact for this creator."
        >
          <FieldGroup>
            <div className="grid gap-4 sm:grid-cols-2">
              <Controller
                control={form.control}
                name="ownerName"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid || undefined}>
                    <FieldLabel htmlFor="ownerName">Owner name</FieldLabel>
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
                    <FieldLabel htmlFor="ownerEmail">Owner email</FieldLabel>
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
          title="Stripe account"
          description="Used to send payouts and issue self-billed invoices."
        >
          <FieldGroup>
            <div className="grid gap-4 sm:grid-cols-2">
              <Controller
                control={form.control}
                name="country"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid || undefined}>
                    <FieldLabel>Country</FieldLabel>
                    <CountryCombobox
                      value={field.value}
                      onChange={field.onChange}
                      items={STRIPE_CONNECT_COUNTRY_OPTIONS}
                      invalid={fieldState.invalid}
                    />
                    {fieldState.error?.message ? (
                      <FieldError>{fieldState.error.message}</FieldError>
                    ) : (
                      <FieldDescription>
                        Can&apos;t be changed after the Stripe account is
                        created.
                      </FieldDescription>
                    )}
                  </Field>
                )}
              />
            </div>
          </FieldGroup>
        </SectionShell>

        <SectionShell
          title="Channels & reach"
          description="At least one channel is required."
        >
          <div className="flex items-baseline justify-end">
            <p className="text-xs text-muted-foreground">
              {fields.length} channel{fields.length === 1 ? "" : "s"} ·{" "}
              {formatReach(channelsValue ?? [])}
            </p>
          </div>

          <div className="rounded-md border">
            <div className="grid grid-cols-[200px_1fr_1fr_140px_40px] gap-3 border-b px-3 py-2 font-[family-name:var(--font-sans)] text-[11px] font-semibold tracking-[0.18em] text-muted-foreground">
              <span>PLATFORM</span>
              <span>HANDLE</span>
              <span>URL</span>
              <span className="text-right">FOLLOWERS</span>
              <span />
            </div>

            {fields.map((row, index) => {
              const platform = form.watch(`channels.${index}.platform`);
              const urlPlaceholder =
                PLATFORM_URL_PLACEHOLDERS[platform] ?? "https://…";
              return (
                <div
                  key={row.id}
                  className="grid grid-cols-[200px_1fr_1fr_140px_40px] items-center gap-3 border-b px-3 py-2 last:border-b-0"
                >
                  <Controller
                    control={form.control}
                    name={`channels.${index}.platform`}
                    render={({ field }) => (
                      <Select
                        value={field.value}
                        onValueChange={field.onChange}
                      >
                        <SelectTrigger className="h-9 text-sm">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {PLATFORM_OPTIONS.map((p) => (
                            <SelectItem key={p} value={p}>
                              <span className="inline-flex items-center gap-2">
                                <PlatformIcon platform={p} size={14} />
                                {PLATFORM_LABELS[p]}
                              </span>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                  <Controller
                    control={form.control}
                    name={`channels.${index}.handle`}
                    render={({ field, fieldState }) => (
                      <Input
                        {...field}
                        placeholder="@handle"
                        aria-invalid={fieldState.invalid || undefined}
                        className="h-9 text-sm"
                      />
                    )}
                  />
                  <Controller
                    control={form.control}
                    name={`channels.${index}.url`}
                    render={({ field }) => (
                      <Input
                        {...field}
                        value={field.value ?? ""}
                        placeholder={urlPlaceholder}
                        className="h-9 text-sm"
                      />
                    )}
                  />
                  <Controller
                    control={form.control}
                    name={`channels.${index}.followerCount`}
                    render={({ field }) => (
                      <Input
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
                        placeholder="0"
                        className="h-9 text-right text-sm"
                      />
                    )}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => remove(index)}
                    disabled={fields.length === 1}
                    aria-label="Remove channel"
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
              );
            })}

            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="w-full justify-center rounded-none rounded-b-md text-xs text-muted-foreground hover:bg-muted/50"
              onClick={() =>
                append({
                  platform: "youtube",
                  handle: "",
                  url: "",
                  followerCount: undefined,
                })
              }
            >
              <Plus className="size-3.5" />
              Add channel
            </Button>
          </div>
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
                  router.push("/admin/creators");
                }
              }}
            >
              Discard
            </Button>
            <Button type="submit" disabled={!isValid || isPending}>
              {isPending ? (
                <Loader2 className="mr-1.5 size-4 animate-spin" />
              ) : null}
              Create creator
            </Button>
          </div>
        </StickyFooter>
      </form>

      <AlertDialog open={discardOpen} onOpenChange={setDiscardOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Discard this creator?</AlertDialogTitle>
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
  if (!values.country) n += 1;
  for (const c of values.channels ?? []) {
    if (!c.handle) n += 1;
  }
  return n;
}
