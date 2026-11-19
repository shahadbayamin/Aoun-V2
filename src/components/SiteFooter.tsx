import Link from "next/link";
import { getT } from "@/lib/i18n";
import { Logo } from "./Logo";

export async function SiteFooter() {
  const { t } = await getT();
  return (
    <footer className="border-t border-line bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-10 sm:px-6 md:flex-row md:items-start md:justify-between">
        <div className="max-w-sm">
          <Logo size={32} />
          <p className="mt-4 text-sm leading-relaxed text-navy-400">
            {t("منصة موحدة لمشاركة الأشعة الطبية بين المستشفيات.", "A unified platform for sharing medical imaging between hospitals.")}
          </p>
        </div>
        <nav className="flex gap-6 text-sm text-navy-500" aria-label={t("الدخول", "Sign in")}>
          <Link className="hover:text-teal-700" href="/login">{t("دخول المريض", "Patient sign-in")}</Link>
          <Link className="hover:text-teal-700" href="/hospital/login">{t("دخول المستشفى", "Hospital sign-in")}</Link>
        </nav>
      </div>
      <div className="border-t border-line/70 px-4 py-4 text-center text-xs text-navy-300">© {new Date().getFullYear()} {t("عون", "Aoun")}</div>
    </footer>
  );
}
