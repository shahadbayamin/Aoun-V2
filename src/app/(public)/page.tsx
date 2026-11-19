import Link from "next/link";
import QRCode from "qrcode";
import { Building2, EyeOff, FileLock2, History, ScanLine, UserRound } from "lucide-react";
import { getT } from "@/lib/i18n";
import { prisma } from "@/lib/db";
import { ScanPanel } from "@/components/ScanPanel";
import { LogoMark } from "@/components/Logo";

export const dynamic = "force-dynamic";

async function counts() {
  try {
    const hospitals = await prisma.hospital.findMany({ where: { isActive: true }, select: { city: true } });
    return { hospitals: hospitals.length, cities: new Set(hospitals.map((h) => h.city)).size };
  } catch {
    return null;
  }
}

export default async function Home() {
  const { t } = await getT();
  const c = await counts();
  const qr = await QRCode.toString("https://aoun.example/c/demo", { type: "svg", margin: 0, color: { dark: "#0E2A33", light: "#0000" } });
  const n = (x: number) => x.toLocaleString("en-US");

  const steps = [
    [t("الرفع", "Upload"), t("أخصائي الأشعة يرفع الصور والتقرير ويضغط «حفظ وتأكيد».", "The radiologist uploads the images and report and presses “Save & confirm”.")],
    [t("الربط", "Link"), t("عون يحفظ الأشعة مشفّرة ويربطها تلقائياً بهوية المريض.", "Aoun stores the study encrypted and links it to the patient automatically.")],
    [t("الرمز", "Code"), t("المريض يفتح بطاقته الطبية في جواله ويعرض رمزاً مؤقتاً.", "The patient opens their medical card and shows a temporary code.")],
    [t("الاطلاع", "View"), t("الطبيب في أي مستشفى يمسح الرمز ويرى الأشعة والتقرير فوراً.", "A doctor at any hospital scans it and sees the imaging and report at once.")],
  ] as const;

  return (
    <div>
      {/* ── Hero */}
      <section className="relative overflow-hidden border-b border-line/70 bg-white">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 pb-16 pt-12 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:gap-16 lg:pb-24 lg:pt-20">
          <div className="max-w-xl">
            <h1 className="font-display text-[40px] font-semibold leading-[1.15] tracking-tight sm:text-[56px]">
              {t("أشعتك الطبية معك أينما كنت", "Your medical imaging, wherever you are")}
            </h1>
            <p className="mt-6 max-w-[52ch] text-lg leading-[1.8] text-navy-500">
              {t(
                "تُرفع الأشعة مرة واحدة في أي مستشفى، ويطّلع عليها الطبيب في أي مستشفى آخر بمسح رمز من جوال المريض، دون تكرار الفحص.",
                "Imaging is uploaded once at any hospital, and a doctor at any other hospital sees it by scanning a code on the patient’s phone, with no repeat scan.",
              )}
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Link href="/login" className="btn-primary btn-lg"><UserRound className="h-5 w-5" />{t("دخول المريض", "Patient sign-in")}</Link>
              <Link href="/hospital/login" className="btn-secondary btn-lg"><Building2 className="h-5 w-5" />{t("دخول المستشفى", "Hospital sign-in")}</Link>
            </div>
            {c && (
              <p className="mt-8 text-sm text-navy-400">
                {t(`متصلة الآن بـ ${n(c.hospitals)} مستشفى في ${n(c.cities)} مدينة ومحافظة.`, `Connected to ${n(c.hospitals)} hospitals in ${n(c.cities)} cities.`)}
              </p>
            )}
          </div>

          {/* The reading room, with the patient's phone in front of it */}
          <div className="relative mx-auto w-full max-w-[540px] lg:mx-0">
            <ScanPanel />
            <div className="absolute -bottom-10 start-[-12px] w-[168px] rotate-[-3deg] rounded-[26px] border-[6px] border-navy bg-white p-3 shadow-lift sm:start-[-36px] sm:w-[190px]">
              <div className="rounded-xl bg-teal px-3 py-2.5 text-white">
                <div className="flex items-center gap-1.5"><LogoMark size={16} inverted /><span className="font-display text-[11px] font-medium">{t("بطاقة طوارئ", "Emergency card")}</span></div>
                <div className="mt-1.5 truncate font-display text-sm font-semibold">{t("سارة القحطاني", "Sara Al-Qahtani")}</div>
                <div className="text-[10px] text-teal-100"><span dir="ltr">A+</span>{t("، حساسية البنسلين", ", penicillin allergy")}</div>
              </div>
              <div className="mx-auto mt-3 w-[104px] sm:w-[118px]" aria-hidden dangerouslySetInnerHTML={{ __html: qr }} />
              <div className="mt-2 text-center text-[10px] text-navy-400">{t("صالح 5 دقائق", "Valid 5 minutes")}</div>
            </div>
          </div>
        </div>
      </section>

      {/* ── How it works: a real four-step sequence */}
      <section id="how" className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <h2 className="max-w-2xl font-display text-3xl font-semibold leading-snug sm:text-4xl">
          {t("من جهاز الأشعة إلى طبيب الطوارئ في أربع خطوات", "From the scanner to the ER doctor in four steps")}
        </h2>
        <ol className="relative mt-12 grid gap-10 md:grid-cols-4 md:gap-6">
          <div aria-hidden className="absolute inset-x-6 top-5 hidden h-px bg-line md:block" />
          {steps.map(([title, body], i) => (
            <li key={title} className="relative flex gap-4 md:block">
              <span className="relative z-10 grid h-10 w-10 shrink-0 place-items-center rounded-full border border-teal-200 bg-white font-display text-sm font-semibold text-teal-700 shadow-[0_0_0_6px_#F2F6F6]">
                {n(i + 1)}
              </span>
              <div className="md:mt-5">
                <div className="font-display text-lg font-semibold">{title}</div>
                <p className="mt-1.5 max-w-[34ch] text-[15px] leading-relaxed text-navy-500">{body}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* ── Privacy */}
      <section className="bg-film text-white">
        <div className="mx-auto grid max-w-6xl gap-12 px-4 py-20 sm:px-6 lg:grid-cols-[1fr_1.6fr]">
          <div>
            <h2 className="font-display text-3xl font-semibold leading-snug text-white sm:text-4xl">{t("الخصوصية مبنية في أساس المنصة", "Privacy is built into the platform")}</h2>
            <p className="mt-4 max-w-md leading-relaxed text-slate-300">
              {t("الطبيب يرى ما يحتاجه وقت الحاجة فقط، والمريض يعرف من اطّلع على ملفه ومتى.", "Doctors see what they need, only when they need it. Patients know who opened their file and when.")}
            </p>
          </div>
          <ul className="grid gap-8 sm:grid-cols-3">
            {[
              [EyeOff, t("رمز لا يكشف شيئاً", "A code that reveals nothing"), t("صالح خمس دقائق، يُستخدم مرة واحدة، ولا يحتوي رقم الهوية أو أي بيانات طبية.", "Valid for five minutes, single use, and holds no ID number or medical data.")],
              [History, t("اطلاع مؤقت ومسجّل", "Temporary, logged access"), t("صلاحية الطبيب محدودة بوقت، وكل اطلاع يُسجَّل ويظهر للمريض.", "Doctor access expires, and every view is logged and shown to the patient.")],
              [FileLock2, t("ملفات مشفّرة", "Encrypted files"), t("الأشعة محفوظة مشفّرة، ورقم الهوية مخزّن بصيغة لا يمكن استرجاعها.", "Imaging is stored encrypted, and ID numbers are kept in a form that cannot be reversed.")],
            ].map(([I, title, body]) => {
              const Icon = I as typeof EyeOff;
              return (
                <li key={title as string} className="border-t border-film-line pt-5">
                  <Icon className="h-5 w-5 text-pulse" />
                  <div className="mt-4 font-display font-semibold">{title as string}</div>
                  <p className="mt-2 text-sm leading-relaxed text-slate-300">{body as string}</p>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* ── Two audiences */}
      <section className="mx-auto grid max-w-6xl gap-5 px-4 py-20 sm:px-6 md:grid-cols-2">
        <div className="flex flex-col rounded-[28px] border border-line bg-white p-8">
          <UserRound className="h-6 w-6 text-teal" />
          <h3 className="mt-5 font-display text-2xl font-semibold">{t("للمرضى", "For patients")}</h3>
          <p className="mt-3 flex-1 leading-relaxed text-navy-500">
            {t("بطاقتك الطبية في جوالك: فصيلة الدم والحساسية والأدوية وجهة الطوارئ، وكل أشعتك من كل المستشفيات في مكان واحد.",
               "Your medical card on your phone: blood type, allergies, medications and emergency contact, with all your imaging from every hospital in one place.")}
          </p>
          <Link href="/login" className="btn-primary mt-8 w-fit">{t("دخول المريض", "Patient sign-in")}</Link>
        </div>
        <div className="flex flex-col rounded-[28px] border border-line bg-white p-8">
          <ScanLine className="h-6 w-6 text-teal" />
          <h3 className="mt-5 font-display text-2xl font-semibold">{t("للمستشفيات", "For hospitals")}</h3>
          <p className="mt-3 flex-1 leading-relaxed text-navy-500">
            {t("ارفع الأشعة بصيغة DICOM أو صورة أو فيديو، وافتح ملف أي مريض بمسح بطاقته، واطلب من المساعد تلخيص آخر بياناته.",
               "Upload DICOM, images or video, open any patient’s file by scanning their card, and ask the assistant to summarise their latest data.")}
          </p>
          <Link href="/hospital/login" className="btn-secondary mt-8 w-fit">{t("دخول المستشفى", "Hospital sign-in")}</Link>
        </div>
      </section>
    </div>
  );
}
