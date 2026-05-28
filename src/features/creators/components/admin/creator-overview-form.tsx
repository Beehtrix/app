"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useAction } from "next-safe-action/hooks";
import * as React from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { SectionShell } from "@/components/shared/admin/shared/section-shell";
import { FormShell } from "@/components/shared/form-shell";
import {
  Field,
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
import { adminUpdateOrganizationAction } from "@/features/admins/actions";
import {
  adminUpdateCreatorChannelsAction,
  adminUpdateCreatorSettingsAction,
} from "@/features/creators/actions";
import { channelEntrySchema } from "@/features/creators/schema";
import type { CreatorStripeAccount } from "@/features/creators/stripe-account";
import type { ChannelPlatform } from "@/generated/prisma/enums";
import { useDirtyGuard } from "@/hooks/use-dirty-guard";
import { ChannelRowsEditor } from "./channel-rows-editor";
import { StripeConnectSection } from "./stripe-connect-section";

const schema = z.object({
  id: z.string(),
  name: z.string().min(2, "Name must be at least 2 characters"),
  payoutMode: z.enum(["auto", "manual"]),
  channels: z.array(channelEntrySchema),
});

type FormValues = z.infer<typeof schema>;

interface CreatorOverviewFormProps {
  organizationId: string;
  creatorId: string;
  name: string;
  payoutMode: string;
  stripeAccountId: string | null;
  stripeStatus: CreatorStripeAccount | null;
  channels: Array<{
    id: string;
    platform: ChannelPlatform;
    handle: string;
    url: string | null;
    followerCount: number | null;
  }>;
}

export function CreatorOverviewForm({
  organizationId,
  creatorId,
  name,
  payoutMode,
  stripeAccountId,
  stripeStatus,
  channels,
}: CreatorOverviewFormProps) {
  const router = useRouter();

  const defaultValues: FormValues = {
    id: organizationId,
    name,
    payoutMode: (payoutMode as "auto" | "manual") ?? "manual",
    channels: channels.map((c) => ({
      id: c.id,
      platform: c.platform,
      handle: c.handle,
      followerCount: c.followerCount ?? undefined,
    })),
  };

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues,
    mode: "onBlur",
  });

  const { executeAsync: updateOrg } = useAction(adminUpdateOrganizationAction, {
    onError: ({ error }) => {
      toast.error(error.serverError ?? "Failed to update details");
    },
  });
  const { executeAsync: updateChannels } = useAction(
    adminUpdateCreatorChannelsAction,
    {
      onError: ({ error }) => {
        toast.error(error.serverError ?? "Failed to update channels");
      },
    },
  );
  const { executeAsync: updateSettings } = useAction(
    adminUpdateCreatorSettingsAction,
    {
      onError: ({ error }) => {
        toast.error(error.serverError ?? "Failed to update payout mode");
      },
    },
  );

  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const isDirty = form.formState.isDirty;
  const isValid = form.formState.isValid;
  const dirtyFields = form.formState.dirtyFields;

  useDirtyGuard(isDirty);

  async function onSubmit(values: FormValues) {
    if (!isDirty) return;
    setIsSubmitting(true);
    try {
      const detailsDirty = Boolean(dirtyFields.name);
      const channelsDirty = Boolean(dirtyFields.channels);
      const payoutModeDirty = Boolean(dirtyFields.payoutMode);

      if (detailsDirty) {
        await updateOrg({
          id: values.id,
          name: values.name,
        });
      }
      if (channelsDirty) {
        await updateChannels({
          organizationId: values.id,
          channels: values.channels,
        });
      }
      if (payoutModeDirty) {
        await updateSettings({
          organizationId: values.id,
          payoutMode: values.payoutMode,
        });
      }
      form.reset(values);
      toast.success("Changes saved");
      router.refresh();
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8 pb-32">
      <SectionShell title="Details" description="Update creator name.">
        <FieldSet>
          <FieldGroup>
            <Controller
              control={form.control}
              name="name"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel>Name</FieldLabel>
                  <Input {...field} placeholder="Creator name" />
                  <FieldError errors={[fieldState.error]} />
                </Field>
              )}
            />
          </FieldGroup>
        </FieldSet>
      </SectionShell>

      <Separator />

      <SectionShell
        title="Channels & reach"
        description="Where this creator publishes content and audience size."
      >
        <ChannelRowsEditor control={form.control} name="channels" />
      </SectionShell>

      <Separator />

      <SectionShell
        title="Payout mode"
        description="How payouts are released after deliverables are approved."
      >
        <FieldSet>
          <FieldGroup>
            <Controller
              control={form.control}
              name="payoutMode"
              render={({ field }) => (
                <Field>
                  <FieldLabel>Mode</FieldLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger className="max-w-sm">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="manual">Manual</SelectItem>
                      <SelectItem value="auto">Automatic</SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">
                    Automatic releases payouts as soon as a deliverable is
                    approved. Manual requires admin sign-off.
                  </p>
                </Field>
              )}
            />
          </FieldGroup>
        </FieldSet>
      </SectionShell>

      <Separator />

      <StripeConnectSection
        creatorId={creatorId}
        stripeAccountId={stripeAccountId}
        stripeStatus={stripeStatus}
      />

      <FormShell
        statusMessage={
          isDirty ? "You have unsaved changes" : "No unsaved changes"
        }
        isDirty={isDirty}
        discardTitle="Discard changes?"
        discardDescription="Your changes haven't been saved. This will revert the form to the last saved state."
        onDiscard={() => form.reset(defaultValues)}
        discardDisabled={!isDirty || isSubmitting}
        submitLabel="Save changes"
        submitDisabled={!isDirty || !isValid || isSubmitting}
        submitPending={isSubmitting}
      />
    </form>
  );
}
