# Server Actions

Type-safe server actions implementation using `next-safe-action`.

## Overview

We use `next-safe-action` to handle server mutations with built-in type safety and validation. This provides a structured way to handle inputs, errors, and authentication states.

## Configuration

**Base Client:** [`src/actions/client.ts`](../../src/actions/client.ts)

We export three variations of the action client:

| Client              | Purpose                           |
| ------------------- | --------------------------------- |
| `actionClient`      | Public actions (no auth required) |
| `authActionClient`  | specific for authenticated users  |
| `adminActionClient` | specific for admin users          |

## Creating Actions

**Location:** [`src/actions/`](../../src/actions/)

All actions must be defined in the `src/actions` directory. Each action should:

1. Use `zod` for input validation
2. Use the appropriate client based on auth requirements
3. Handle errors using `ActionError`

```typescript
"use server";

import { z } from "zod";
import { authActionClient, ActionError } from "./client";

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
  const { execute, status, result } = useAction(updateProfileAction, {
    onSuccess: (data) => {
      console.log("Profile updated!");
    },
    onError: (error) => {
      console.error("Error updating profile", error);
    },
  });

  const onSubmit = (formData: FormData) => {
    execute({
      name: formData.get("name") as string,
      bio: formData.get("bio") as string,
    });
  };

  return (
    <form action={onSubmit}>
      {/* Form fields */}
      <button disabled={status === "executing"}>Save Profile</button>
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
