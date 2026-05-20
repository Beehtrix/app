"use client";

import { parseAsString, useQueryState } from "nuqs";
import { useCallback } from "react";

/**
 * Mirrors the selected `<Tabs>` value to `?tab=…`. Uses nuqs with a shallow
 * URL update (no server-segment re-render) so tab switching stays smooth.
 * Reloading or sharing the URL preserves the active tab; back/forward isn't
 * polluted with tab toggles (history: "replace"). If `?tab=` is missing or
 * not in `validTabs`, falls back to `defaultTab` without rewriting the URL.
 */
export function useTabsUrlState(defaultTab: string, validTabs: string[]) {
  const [param, setParam] = useQueryState(
    "tab",
    parseAsString.withOptions({ history: "replace", shallow: true }),
  );

  const value = param && validTabs.includes(param) ? param : defaultTab;

  const onValueChange = useCallback(
    (next: string) => {
      setParam(next === defaultTab ? null : next);
    },
    [setParam, defaultTab],
  );

  return { value, onValueChange };
}
