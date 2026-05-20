"use client";

import * as React from "react";

/**
 * Warns before leaving the page when `isDirty` is true. Covers browser-level
 * navigation via `beforeunload`; callers owning programmatic navigation must
 * call the returned `confirmNavigation()` before `router.push` (Next app-router
 * has no built-in navigation guard primitive yet).
 */
export function useDirtyGuard(isDirty: boolean) {
  const isDirtyRef = React.useRef(isDirty);
  React.useEffect(() => {
    isDirtyRef.current = isDirty;
  }, [isDirty]);

  React.useEffect(() => {
    function handleBeforeUnload(e: BeforeUnloadEvent) {
      if (!isDirtyRef.current) return;
      e.preventDefault();
      // Modern browsers ignore the returned string but require the assignment.
      e.returnValue = "";
    }
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, []);

  /** Returns true when it is safe to navigate; false when the user cancelled. */
  const confirmNavigation = React.useCallback((): boolean => {
    if (!isDirtyRef.current) return true;
    // We deliberately use a synchronous browser confirm here so the hook stays
    // framework-agnostic. Pages that want a styled AlertDialog should manage it
    // themselves and skip this helper.
    return window.confirm(
      "You have unsaved changes. Leave this page and discard them?",
    );
  }, []);

  return { confirmNavigation };
}
