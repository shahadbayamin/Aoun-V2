"use client";
import { usePathname } from "next/navigation";
import { clsx } from "clsx";

const AUTH = ["/login", "/hospital/login"];

/** Hides its children on the sign-in pages. */
export function HideOnAuth({ children }: { children: React.ReactNode }) {
  return AUTH.includes(usePathname()) ? null : <>{children}</>;
}

/** Header row: centred on content pages, stretched to the screen corners on the sign-in pages. */
export function HeaderRow({ children }: { children: React.ReactNode }) {
  const wide = AUTH.includes(usePathname());
  return (
    <div className={clsx("mx-auto flex h-12 items-center justify-between gap-3", wide ? "max-w-none px-4 sm:px-6" : "max-w-6xl px-4 sm:px-6")}>
      {children}
    </div>
  );
}
