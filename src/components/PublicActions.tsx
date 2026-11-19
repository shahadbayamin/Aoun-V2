"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useT } from "./lang";

/** Sign-in shortcuts in the header of the public home page only. */
export function PublicActions() {
  const { t } = useT();
  const path = usePathname();
  if (path !== "/") return null;
  return (
    <span className="hidden items-center gap-2 ps-2 sm:inline-flex">
      <Link href="/hospital/login" className="btn-ghost">{t("دخول المستشفى", "Hospital sign-in")}</Link>
      <Link href="/login" className="btn-primary">{t("دخول المريض", "Patient sign-in")}</Link>
    </span>
  );
}
