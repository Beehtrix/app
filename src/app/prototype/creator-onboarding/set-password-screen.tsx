"use client";

import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { CREATOR_EMAIL } from "./fake-data";
import { WizardFrame } from "./wizard-frame";

export function SetPasswordCard({ onContinue }: { onContinue: () => void }) {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const canContinue = password.length > 0 && confirm.length > 0;

  return (
    <WizardFrame
      title="Welcome to Eggflame"
      description="Set a password to get started."
      footer={
        <>
          <span />
          <Button type="submit" form="set-password" disabled={!canContinue}>
            Continue
          </Button>
        </>
      }
    >
      <form
        id="set-password"
        onSubmit={(e) => {
          e.preventDefault();
          if (canContinue) onContinue();
        }}
      >
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="email">Email</FieldLabel>
            <Input id="email" type="email" value={CREATOR_EMAIL} disabled />
          </Field>
          <Field>
            <FieldLabel htmlFor="password">Password</FieldLabel>
            <div className="relative">
              <Input
                id="password"
                type={show ? "text" : "password"}
                placeholder="Enter your password"
                className="pr-10"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                onClick={() => setShow((prev) => !prev)}
                className="text-muted-foreground absolute top-1/2 right-3 -translate-y-1/2"
                aria-label={show ? "Hide password" : "Show password"}
              >
                {show ? (
                  <EyeOff className="size-4" />
                ) : (
                  <Eye className="size-4" />
                )}
              </button>
            </div>
          </Field>
          <Field>
            <FieldLabel htmlFor="confirm">Confirm password</FieldLabel>
            <Input
              id="confirm"
              type={show ? "text" : "password"}
              placeholder="Re-enter your password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
            />
          </Field>
        </FieldGroup>
      </form>
    </WizardFrame>
  );
}
