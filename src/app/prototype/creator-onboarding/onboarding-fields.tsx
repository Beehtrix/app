"use client";

import { Plus, Trash2 } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useMotionTransition } from "@/components/shared/motion";
import {
  PLATFORM_LABELS,
  PLATFORM_OPTIONS,
  PlatformIcon,
} from "@/components/shared/platform-icon";
import { Button } from "@/components/ui/button";
import { CountryCombobox } from "@/components/ui/country-combobox";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { ChannelPlatform } from "@/generated/prisma/enums";
import {
  type Channel,
  newChannel,
  type Profile,
  STRIPE_COUNTRIES,
} from "./fake-data";

interface ProfileFieldsProps {
  value: Profile;
  onChange: (next: Profile) => void;
}

export function ProfileFields({ value, onChange }: ProfileFieldsProps) {
  return (
    <FieldGroup>
      <Field>
        <FieldLabel htmlFor="creator-name">Creator name</FieldLabel>
        <Input
          id="creator-name"
          placeholder="How brands know you"
          value={value.creatorName}
          onChange={(e) => onChange({ ...value, creatorName: e.target.value })}
        />
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field>
          <FieldLabel htmlFor="your-name">Your name</FieldLabel>
          <Input
            id="your-name"
            placeholder="Full legal name"
            value={value.yourName}
            onChange={(e) => onChange({ ...value, yourName: e.target.value })}
          />
        </Field>
        <Field>
          <FieldLabel>Country</FieldLabel>
          <CountryCombobox
            value={value.country}
            onChange={(country) => onChange({ ...value, country })}
            placeholder="Select country"
            items={STRIPE_COUNTRIES}
          />
        </Field>
      </div>
    </FieldGroup>
  );
}

interface ChannelFieldsProps {
  value: Channel[];
  onChange: (next: Channel[]) => void;
}

export function ChannelFields({ value, onChange }: ChannelFieldsProps) {
  const update = (id: number, patch: Partial<Channel>) =>
    onChange(value.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  const nextId = Math.max(0, ...value.map((c) => c.id)) + 1;
  const canRemove = value.length > 1;
  const enterTransition = useMotionTransition("enter");
  const exitTransition = useMotionTransition("exit");
  const grid = canRemove
    ? "grid-cols-[140px_1fr_32px]"
    : "grid-cols-[140px_1fr]";

  return (
    <div className="rounded-md border">
      <div
        className={`grid ${grid} gap-3 border-b px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground`}
      >
        <span>Platform</span>
        <span>Handle</span>
        {canRemove ? <span /> : null}
      </div>
      <AnimatePresence initial={false}>
        {value.map((channel) => (
          <motion.div
            key={channel.id}
            layout
            initial={{ opacity: 0, height: 0 }}
            animate={{
              opacity: 1,
              height: "auto",
              transition: enterTransition,
            }}
            exit={{ opacity: 0, height: 0, transition: exitTransition }}
            className="overflow-hidden border-b last:border-b-0"
          >
            <div className={`group grid ${grid} items-center gap-3 px-3 py-2`}>
              <Select
                value={channel.platform}
                onValueChange={(platform) =>
                  update(channel.id, { platform: platform as ChannelPlatform })
                }
              >
                <SelectTrigger className="h-9 w-full">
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
              <Input
                placeholder="@handle"
                value={channel.handle}
                onChange={(e) => update(channel.id, { handle: e.target.value })}
              />
              {canRemove ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  className="opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100"
                  aria-label="Remove channel"
                  onClick={() =>
                    onChange(value.filter((c) => c.id !== channel.id))
                  }
                >
                  <Trash2 className="size-3.5" />
                </Button>
              ) : null}
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="w-full justify-center rounded-none rounded-b-md text-xs text-muted-foreground hover:bg-muted/50"
        onClick={() => onChange([...value, newChannel(nextId)])}
      >
        <Plus className="size-3.5" />
        Add channel
      </Button>
    </div>
  );
}
