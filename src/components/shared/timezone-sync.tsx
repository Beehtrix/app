"use client";

import { useTimezoneSync } from "@/hooks/use-timezone-sync";

export function TimezoneSync({ current }: { current: string | null }) {
  useTimezoneSync(current);
  return null;
}
