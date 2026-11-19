import { prisma } from "@/lib/db";
import { getT } from "@/lib/i18n";
import { AuthShell } from "@/components/AuthShell";
import { HospitalLogin } from "./form";

export const metadata = { title: "Hospital login" };
export const dynamic = "force-dynamic";

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const sp = await searchParams;
  const next = sp.next && /^\/[A-Za-z0-9/_-]*$/.test(sp.next) && !sp.next.startsWith("//") ? sp.next : undefined;
  const { t } = await getT();
  const hospitals = await prisma.hospital.findMany({ where: { isActive: true }, orderBy: { nameAr: "asc" }, select: { code: true, nameAr: true, nameEn: true, city: true } });
  return (
    <AuthShell
      title={t("دخول المستشفى", "Hospital sign-in")}
      subtitle={t("للممارسين الصحيين المعتمدين. اختر مدينتك ومستشفاك ثم سجّل الدخول.", "For authorised healthcare professionals. Choose your city and hospital, then sign in.")}
      aside={t("من حساب واحد ترفع أشعة مستشفاك، وتفتح ملف أي مريض بمسح بطاقته لترى أشعته من المستشفيات الأخرى.", "One account lets you upload your hospital’s imaging and open any patient’s file by scanning their card to see imaging from other hospitals.")}
    >
      <HospitalLogin next={next} hospitals={hospitals} />
    </AuthShell>
  );
}
