"use client";
import { usePathname } from "next/navigation";

const AUTH = ["/login", "/hospital/login"];

/** Hides its children on the sign-in pages. */
export function HideOnAuth({ children }: { children: React.ReactNode }) {
  return AUTH.includes(usePathname()) ? null : <>{children}</>;
}

/** Header row: logo and actions sit in the two corners of the screen. */
export function HeaderRow({ children }: { children: React.ReactNode }) {
  return <div className="flex h-12 items-center justify-between gap-3 px-4 sm:px-6">{children}</div>;
}
