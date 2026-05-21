"use client";

import {
  ExternalLink,
  MoreHorizontal,
  Send,
  Trash2,
  XCircle,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useAction } from "next-safe-action/hooks";
import { useState } from "react";
import { toast } from "sonner";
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  adminDeleteInvoiceAction,
  adminFinalizeInvoiceAction,
  adminVoidInvoiceAction,
} from "@/features/invoices/actions";

type ConfirmKind = "finalize" | "void" | "delete";

interface InvoiceRowActionsProps {
  invoiceId: string;
  status: string;
  hostedInvoiceUrl: string | null;
}

export function InvoiceRowActions({
  invoiceId,
  status,
  hostedInvoiceUrl,
}: InvoiceRowActionsProps) {
  const router = useRouter();
  const [confirm, setConfirm] = useState<ConfirmKind | null>(null);

  const finalize = useAction(adminFinalizeInvoiceAction, {
    onSuccess: () => {
      toast.success("Invoice finalized");
      setConfirm(null);
      router.refresh();
    },
    onError: ({ error }) =>
      toast.error(error.serverError ?? "Failed to finalize invoice"),
  });
  const voidInv = useAction(adminVoidInvoiceAction, {
    onSuccess: () => {
      toast.success("Invoice voided");
      setConfirm(null);
      router.refresh();
    },
    onError: ({ error }) =>
      toast.error(error.serverError ?? "Failed to void invoice"),
  });
  const del = useAction(adminDeleteInvoiceAction, {
    onSuccess: () => {
      toast.success("Invoice deleted");
      setConfirm(null);
      router.refresh();
    },
    onError: ({ error }) =>
      toast.error(error.serverError ?? "Failed to delete invoice"),
  });

  const canFinalize = status === "draft";
  const canDelete = status === "draft";
  const canVoid = status === "open" || status === "uncollectible";
  const hasStateActions = canFinalize || canVoid;
  const hasDestructive = canDelete;

  const dialog =
    confirm === "finalize"
      ? {
          title: "Finalize invoice?",
          description:
            "This finalizes the invoice on Stripe and sends it to the brand. It cannot be reverted.",
          actionLabel: "Finalize",
          isPending: finalize.isPending,
          run: () => finalize.execute({ invoiceId }),
        }
      : confirm === "void"
        ? {
            title: "Void invoice?",
            description:
              "This voids the invoice on Stripe. It will no longer be collectible.",
            actionLabel: "Void",
            isPending: voidInv.isPending,
            run: () => voidInv.execute({ invoiceId }),
          }
        : confirm === "delete"
          ? {
              title: "Delete draft invoice?",
              description:
                "This permanently deletes the draft on Stripe and removes the local record.",
              actionLabel: "Delete",
              isPending: del.isPending,
              run: () => del.execute({ invoiceId }),
            }
          : null;

  return (
    <div className="flex justify-end">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Invoice actions"
            className="text-muted-foreground hover:text-foreground"
          >
            <MoreHorizontal />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-44">
          {canFinalize && (
            <DropdownMenuItem onSelect={() => setConfirm("finalize")}>
              <Send />
              Finalize &amp; send
            </DropdownMenuItem>
          )}
          {canVoid && (
            <DropdownMenuItem onSelect={() => setConfirm("void")}>
              <XCircle />
              Void invoice
            </DropdownMenuItem>
          )}
          {hostedInvoiceUrl && (
            <DropdownMenuItem asChild>
              <a
                href={hostedInvoiceUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                <ExternalLink />
                View on Stripe
              </a>
            </DropdownMenuItem>
          )}

          {hasDestructive && (hasStateActions || hostedInvoiceUrl) && (
            <DropdownMenuSeparator />
          )}
          {canDelete && (
            <DropdownMenuItem
              variant="destructive"
              onSelect={() => setConfirm("delete")}
            >
              <Trash2 />
              Delete draft
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog
        open={confirm !== null}
        onOpenChange={(open) => !open && setConfirm(null)}
      >
        <AlertDialogContent>
          {dialog && (
            <>
              <AlertDialogHeader>
                <AlertDialogTitle>{dialog.title}</AlertDialogTitle>
                <AlertDialogDescription>
                  {dialog.description}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel disabled={dialog.isPending}>
                  Cancel
                </AlertDialogCancel>
                <AlertDialogAction
                  variant={confirm === "delete" ? "destructive" : "default"}
                  disabled={dialog.isPending}
                  onClick={(e) => {
                    e.preventDefault();
                    dialog.run();
                  }}
                >
                  {dialog.actionLabel}
                </AlertDialogAction>
              </AlertDialogFooter>
            </>
          )}
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
