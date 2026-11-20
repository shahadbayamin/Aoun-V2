import Link from "next/link";
import { getT } from "@/lib/i18n";
import { Logo } from "./Logo";

export async function SiteFooter() {
  const { t } = await getT();
  return (
    <footer className="border-t border-line bg-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3 text-xs text-navy-400 sm:px-6">
        <div className="flex items-center gap-3">
          <Logo size={22} compact />
          <span className="hidden sm:inline">{t("منصة موحدة لمشاركة الأشعة الطبية بين المستشفيات", "Unified medical imaging sharing between hospitals")}</span>
        </div>
        <nav className="flex items-center gap-4" aria-label={t("الدخول", "Sign in")}>
          <Link className="hover:text-teal-700" href="/login">{t("دخول المريض", "Patient sign-in")}</Link>
          <Link className="hover:text-teal-700" href="/hospital/login">{t("دخول المستشفى", "Hospital sign-in")}</Link>
          <span className="text-navy-300">© {new Date().getFullYear()} {t("عون", "Aoun")}</span>
        </nav>
      </div>
    </footer>
  );
}
