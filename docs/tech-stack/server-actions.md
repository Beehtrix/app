# Server Actions

Type-safe server actions implementation using `next-safe-action`.

## Overview

We use `next-safe-action` to handle server mutations with built-in type safety and validation. This provides a structured way to handle inputs, errors, and authentication states.

## Configuration

**Base Client:** [`src/lib/safe-action.ts`](../../src/lib/safe-action.ts)

We export six variations of the action client, forming a middleware chain:

| Client               | Purpose                                                    |
| -------------------- | ---------------------------------------------------------- |
| `actionClient`       | Public actions (no auth required)                          |
| `sessionActionClient`| Requires a logged-in user session (no org check)           |
| `authActionClient`   | Requires session + active organization                     |
| `brandActionClient`  | Extends `authActionClient` — requires brand org + Stripe customer |
| `creatorActionClient`| Extends `authActionClient` — requires creator org + Stripe account |
| `adminActionClient`  | Requires session + `admin` role                            |

## Creating Actions

**Location:** `src/features/<feature>/actions/`

All actions are colocated with their feature. Each action should:

1. Use `zod` for input validation
2. Use the appropriate client based on auth requirements
3. Handle errors using `ActionError`

```typescript
"use server";

import { z } from "zod";
import { authActionClient, ActionError } from "@/lib/safe-action";

const updateProfileSchema = z.object({
  name: z.string().min(2),
  bio: z.string().optional(),
});

export const updateProfileAction = authActionClient
  .inputSchema(updateProfileSchema)
  .action(async ({ parsedInput, ctx }) => {
    // parsedInput is fully typed based on schema
    // ctx contains the user session (for auth/admin clients)
    const { name, bio } = parsedInput;
    const { user } = ctx;

    try {
      // Perform database operations
      await db.user.update({
        where: { id: user.id },
        data: { name, bio },
      });

      return { success: true };
    } catch (error) {
      throw new ActionError("Failed to update profile");
    }
  });
```

## Client-Side Usage

Use the hooks provided by `next-safe-action/hooks` to consume actions in Client Components.

```tsx
"use client";

import { useAction } from "next-safe-action/hooks";
import { updateProfileAction } from "@/actions/user";

export function ProfileForm() {
  const { executeAsync, isPending } = useAction(updateProfileAction, {
    onSuccess: () => {
      toast.success("Profile updated!");
    },
    onError: () => {
      toast.error("Failed to update profile");
    },
  });

  const onSubmit = async (data: UpdateProfileInput) => {
    await executeAsync(data);
  };

  return (
    <form onSubmit={form.handleSubmit(onSubmit)}>
      {/* Form fields */}
      <Button type="submit" disabled={isPending}>
        {isPending ? <Loader2 className="size-4 animate-spin" /> : "Save"}
      </Button>
    </form>
  );
}
```

## Optimistic Updates

For immediate UI feedback, use `useOptimisticAction`.

```tsx
import { useOptimisticAction } from "next-safe-action/hooks";

// ... usage example if needed, or keep it simple as per user rules guidelines
```
