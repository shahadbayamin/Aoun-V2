import Link from "next/link";
import { getT } from "@/lib/i18n";
import { Logo } from "./Logo";
import { LangSwitch, LogoutButton } from "./client";
import { PublicActions } from "./PublicActions";

/** Header used by every page: logo, where you are (hospital / card), language switch, account. */
export async function TopBar({ label, user, portal, tone = "teal" }: { label?: string; user?: string; portal?: "PATIENT" | "RADIOLOGY" | "ER"; tone?: "teal" | "blue" | "red" }) {
  const { t } = await getT();
  const dot = { teal: "bg-teal", blue: "bg-medblue", red: "bg-emergency" }[tone];
  const initial = user?.replace(/^(د\.|Dr\.)\s*/i, "").trim().charAt(0);
  return (
    <header className="sticky top-0 z-30 border-b border-line/80 bg-white/85 backdrop-blur-md">
      <div className="mx-auto flex h-12 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-4">
          <Link href="/" aria-label={t("عون — الصفحة الرئيسية", "Aoun home")} className="shrink-0"><Logo size={26} compact /></Link>
          {label && (
            <span className="hidden min-w-0 items-center gap-2 rounded-full border border-line bg-canvas px-3 py-1 text-sm font-medium text-navy-500 sm:inline-flex">
              <span className={`h-2 w-2 shrink-0 rounded-full ${dot}`} /><span className="truncate">{label}</span>
            </span>
          )}
        </div>
        <div className="flex items-center gap-1">
          {user && (
            <span className="hidden items-center gap-2 pe-2 text-sm text-navy-500 md:inline-flex">
              <span className="grid h-8 w-8 place-items-center rounded-full bg-teal-50 font-display text-sm font-semibold text-teal-700">{initial}</span>
              <span className="max-w-[180px] truncate">{user}</span>
            </span>
          )}
          <LangSwitch />
          {portal ? <LogoutButton portal={portal} /> : <PublicActions />}
        </div>
      </div>
      {label && <div className="flex items-center gap-2 px-4 pb-2.5 text-xs font-medium text-navy-500 sm:hidden"><span className={`h-2 w-2 rounded-full ${dot}`} />{label}</div>}
    </header>
  );
}
