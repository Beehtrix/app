"use client";

import Link from "next/link";
import Brand from "./brand";
import { ModeToggle } from "./mode-toggle";

export function AuthNavbar() {
  return (
    <header>
      <div className="mx-auto flex h-14 container items-center justify-between">
        <Link href="/" className="flex items-center gap-2 font-medium">
          <Brand />
        </Link>
        <ModeToggle />
      </div>
    </header>
  );
}
