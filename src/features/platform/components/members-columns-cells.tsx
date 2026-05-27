"use client";

import { Loader2, Mail } from "lucide-react";
import { useAction } from "next-safe-action/hooks";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { resendInvitationAction } from "@/features/auth/actions/resend-invitation";
import type { PlatformMember } from "@/features/platform/db";

export function ResendCell({ member }: { member: PlatformMember }) {
  const { execute, isPending } = useAction(resendInvitationAction, {
    onSuccess: () => toast.success(`Invitation resent to ${member.email}`),
    onError: ({ error }) =>
      toast.error(error.serverError ?? "Failed to resend invitation"),
  });

  // Active members (email verified) have already signed in. No invite to resend.
  if (member.emailVerified) return null;

  return (
    <div className="flex justify-end">
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Resend invite"
            className="text-muted-foreground hover:text-foreground"
            onClick={() => execute({ email: member.email })}
            disabled={isPending}
          >
            {isPending ? <Loader2 className="animate-spin" /> : <Mail />}
          </Button>
        </TooltipTrigger>
        <TooltipContent>Resend invite</TooltipContent>
      </Tooltip>
    </div>
  );
}
