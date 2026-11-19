import Link from "next/link";
import { getT } from "@/lib/i18n";
import { Logo } from "./Logo";

export async function SiteFooter() {
  const { t } = await getT();
  return (
    <footer className="border-t border-line bg-white">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr]">
        <div className="max-w-sm">
          <Logo size={32} />
          <p className="mt-4 text-sm leading-relaxed text-navy-400">
            {t("منصة موحدة لمشاركة الأشعة الطبية بين المستشفيات، تحفظ للمريض أشعته وتختصر على الطبيب الوقت.",
               "A unified platform for sharing medical imaging between hospitals: patients keep their scans, doctors save time.")}
          </p>
        </div>
        <nav className="text-sm" aria-label={t("الدخول", "Sign in")}>
          <div className="font-display font-semibold text-navy">{t("الدخول", "Sign in")}</div>
          <ul className="mt-3 space-y-2 text-navy-500">
            <li><Link className="hover:text-teal-700" href="/login">{t("دخول المريض", "Patient sign-in")}</Link></li>
            <li><Link className="hover:text-teal-700" href="/hospital/login">{t("دخول المستشفى", "Hospital sign-in")}</Link></li>
          </ul>
        </nav>
        <div className="text-sm text-navy-400">
          <div className="font-display font-semibold text-navy">{t("عن هذه النسخة", "About this version")}</div>
          <p className="mt-3 leading-relaxed">
            {t("نسخة تجريبية للعرض. كل المرضى والأطباء فيها خياليون، وصور الأشعة تعليمية من ", "A demonstration build. All patients and doctors are fictional; sample imaging comes from ")}
            <a className="underline decoration-line underline-offset-4 hover:text-teal-700" href="https://radiopaedia.org" target="_blank" rel="noreferrer">Radiopaedia.org</a>.
          </p>
        </div>
      </div>
      <div className="border-t border-line/70 px-4 py-4 text-center text-xs text-navy-300">© {new Date().getFullYear()} {t("عون", "Aoun")}</div>
    </footer>
  );
}
