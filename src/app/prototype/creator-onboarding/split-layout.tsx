"use client";

import Brand from "@/components/shared/navigation/brand";
import { ModeToggle } from "@/components/shared/navigation/mode-toggle";

export function SplitLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-svh w-full">
      <div className="hidden md:flex md:w-2/5 relative overflow-hidden bg-gradient-to-br from-primary/10 via-primary/5 to-transparent items-center justify-center">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_30%_50%,_var(--tw-gradient-stops))] from-primary/8 via-transparent to-transparent animate-[breathe_8s_ease-in-out_infinite]" />
        <div className="relative z-10 flex flex-col items-center gap-6 px-12 text-center">
          <Brand className="w-40 h-auto" />
          <p className="text-lg text-muted-foreground max-w-xs leading-relaxed">
            We connect technical brands with content creators, seamlessly.
          </p>
        </div>
      </div>
      <div className="flex w-full md:w-3/5 flex-col">
        <header>
          <div className="mx-auto flex h-14 container items-center justify-between px-6">
            <div className="md:hidden">
              <Brand />
            </div>
            <div className="ml-auto">
              <ModeToggle />
            </div>
          </div>
        </header>
        <div className="flex grow items-center justify-center p-6 pb-32 md:p-10 md:pb-32">
          {children}
        </div>
      </div>
    </div>
  );
}
