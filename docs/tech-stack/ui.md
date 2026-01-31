# UI Components

Component library setup using Shadcn UI with Tailwind CSS.

## Overview

The project uses Shadcn UI for consistent, accessible UI components built on top of Radix UI primitives and styled with Tailwind CSS.

## Configuration

**File:** [`components.json`](../../components.json)

```json
{
  "$schema": "https://ui.shadcn.com/schema.json",
  "style": "new-york",
  "rsc": true,
  "tsx": true
}
```

## Installed Components

**Location:** [`src/components/ui/`](../../src/components/ui/)

| Component           | Purpose              |
| ------------------- | -------------------- |
| `alert-dialog.tsx`  | Confirmation dialogs |
| `badge.tsx`         | Status labels        |
| `button.tsx`        | Primary actions      |
| `card.tsx`          | Content containers   |
| `combobox.tsx`      | Searchable selects   |
| `dropdown-menu.tsx` | Action menus         |
| `field.tsx`         | Form field wrapper   |
| `input-group.tsx`   | Input with addons    |
| `input.tsx`         | Text inputs          |
| `label.tsx`         | Form labels          |
| `select.tsx`        | Dropdown selects     |
| `separator.tsx`     | Visual dividers      |
| `textarea.tsx`      | Multi-line text      |

## Styling

**File:** [`src/app/globals.css`](../../src/app/globals.css)

Tailwind CSS v4 with custom CSS variables for theming.

## Utility Functions

**File:** [`src/lib/utils.ts`](../../src/lib/utils.ts)

```typescript
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
```

## Usage

```tsx
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";

export default function Page() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Welcome</CardTitle>
      </CardHeader>
      <Button>Get Started</Button>
    </Card>
  );
}
```

## Adding Components

```bash
pnpm dlx shadcn add [component-name]
```
