import Link from "next/link";
import QRCode from "qrcode";
import { Building2, Check, UserRound } from "lucide-react";
import { getT } from "@/lib/i18n";
import { prisma } from "@/lib/db";
import { ScanPanel } from "@/components/ScanPanel";
import { LogoMark } from "@/components/Logo";
import { CountUp, DrawLine, Reveal } from "@/components/Reveal";

export const dynamic = "force-dynamic";

async function counts() {
  try {
    const hospitals = await prisma.hospital.findMany({ where: { isActive: true }, select: { city: true } });
    return { hospitals: hospitals.length, cities: new Set(hospitals.map((h) => h.city)).size };
  } catch {
    return null;
  }
}

function BrowserFrame({ src, alt }: { src: string; alt: string }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-lift">
      <div className="flex items-center gap-1.5 border-b border-line bg-canvas px-4 py-2.5" dir="ltr">
        <span className="h-2.5 w-2.5 rounded-full bg-slate-300" /><span className="h-2.5 w-2.5 rounded-full bg-slate-300" /><span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
        <span className="mx-auto rounded-md bg-white px-10 py-0.5 text-[11px] text-navy-300 ring-1 ring-line">aoun</span>
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={alt} loading="lazy" className="block w-full" />
    </div>
  );
}

function PhoneFrame({ src, alt }: { src: string; alt: string }) {
  return (
    <div className="mx-auto w-[260px] rounded-[44px] border-[10px] border-navy bg-navy shadow-lift sm:w-[290px]">
      <div className="relative h-[520px] overflow-hidden rounded-[34px] bg-white sm:h-[580px]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={alt} loading="lazy" className="block w-full" />
        <div className="absolute left-1/2 top-2 h-5 w-24 -translate-x-1/2 rounded-full bg-navy" />
      </div>
    </div>
  );
}

export default async function Home() {
  const { t, lang } = await getT();
  const c = await counts();
  const qr = await QRCode.toString("https://aoun.sa/c/card", { type: "svg", margin: 0, color: { dark: "#0E2A33", light: "#0000" } });
  const shot = (name: string) => `/showcase/${name}-${lang}.webp`;

  const steps = [
    [t("الرفع", "Upload"), t("أخصائي الأشعة يرفع الصور والتقرير ويضغط «حفظ وتأكيد».", "The radiologist uploads the images and report and presses “Save & confirm”.")],
    [t("الربط", "Link"), t("عون يحفظ الأشعة ويربطها تلقائياً بملف المريض.", "Aoun stores the study and links it to the patient’s file automatically.")],
    [t("الرمز", "Code"), t("المريض يفتح بطاقته الطبية في جواله ويعرض رمز الطوارئ.", "The patient opens their medical card and shows the emergency code.")],
    [t("الاطلاع", "View"), t("الطبيب في أي مستشفى يمسح الرمز ويرى الأشعة والتقرير فوراً.", "A doctor at any hospital scans it and sees the imaging and report at once.")],
  ] as const;

  const rows = [
    {
      who: t("للمريض", "For patients"),
      title: t("ملفك الطبي وأشعتك في جوالك", "Your medical file and imaging on your phone"),
      body: t("بطاقة طبية رقمية تجمع معلوماتك المهمة وكل أشعتك من كل المستشفيات، تفتحها متى ما احتجت.", "A digital medical card that brings together your key information and all your imaging from every hospital, ready whenever you need it."),
      points: [
        t("فصيلة الدم والحساسية والأمراض المزمنة والأدوية", "Blood type, allergies, chronic conditions and medications"),
        t("كل أشعتك وتقاريرها في مكان واحد", "All your imaging and reports in one place"),
        t("رمز طوارئ تعرضه على أي طبيب", "An emergency code to show any doctor"),
        t("حفظ البطاقة في Apple Wallet أو Google Wallet", "Save the card to Apple Wallet or Google Wallet"),
      ],
      media: <PhoneFrame src={shot("patient")} alt={t("بطاقة المريض الطبية", "The patient’s medical card")} />,
    },
    {
      who: t("لقسم الأشعة", "For radiology"),
      title: t("ارفع الأشعة مرة واحدة، وتصل لكل المستشفيات", "Upload once, reach every hospital"),
      body: t("أخصائي الأشعة يدخل رقم هوية المريض ويرفع الملفات مع التقرير، وعون يتكفّل بالباقي.", "The radiologist enters the patient’s ID and uploads the files with the report. Aoun takes care of the rest."),
      points: [
        t("ملفات DICOM وصور وفيديو، أكثر من صورة في الدراسة", "DICOM files, images and video, several per study"),
        t("ضغطة «حفظ وتأكيد» تحفظ الأشعة وترسلها تلقائياً", "One “Save & confirm” stores and sends the study"),
        t("حالة المزامنة تظهر لحظة بلحظة", "Sync status updates live"),
      ],
      media: <BrowserFrame src={shot("upload")} alt={t("صفحة رفع الأشعة", "The imaging upload page")} />,
    },
    {
      who: t("للطبيب", "For doctors"),
      title: t("ملف المريض كاملاً في ثوانٍ", "The full patient file in seconds"),
      body: t("في الطوارئ أو العيادة، يمسح الطبيب رمز المريض فيفتح ملفه مع كل أشعته السابقة من المستشفيات الأخرى.", "In the ER or clinic, the doctor scans the patient’s code and opens their file with all previous imaging from other hospitals."),
      points: [
        t("مسح رمز QR بالكاميرا أو كتابة رمز من 6 أحرف", "Scan the QR with the camera or type a 6-character code"),
        t("البطاقة الطبية والأشعة والتقارير في صفحة واحدة", "Medical card, imaging and reports on one page"),
        t("عارض أشعة ومساعد ذكي يلخّص آخر بيانات المريض", "An imaging viewer and an assistant that summarises the latest data"),
      ],
      media: <BrowserFrame src={shot("record")} alt={t("ملف المريض عند الطبيب", "The patient file as the doctor sees it")} />,
    },
  ];

  return (
    <div className="overflow-x-clip">
      {/* ── Hero */}
      <section className="relative border-b border-line/70 bg-white">
        <div className="mx-auto grid max-w-6xl items-center gap-14 px-4 pb-20 pt-12 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:gap-16 lg:pb-28 lg:pt-20">
          <div className="max-w-xl">
            <h1 className="animate-rise font-display text-[40px] font-semibold leading-[1.15] tracking-tight sm:text-[56px]">
              {t("أشعتك الطبية معك أينما كنت", "Your medical imaging, wherever you are")}
            </h1>
            <p className="mt-6 max-w-[52ch] animate-rise text-lg leading-[1.8] text-navy-500" style={{ animationDelay: "120ms" }}>
              {t(
                "عون منصة تربط المستشفيات ببعضها: تُرفع الأشعة مرة واحدة في أي مستشفى، ويطّلع عليها الطبيب في أي مستشفى آخر بمسح رمز من جوال المريض، دون تكرار الفحص.",
                "Aoun connects hospitals: imaging is uploaded once at any hospital, and a doctor at any other hospital sees it by scanning a code on the patient’s phone, with no repeat scan.",
              )}
            </p>
            <div className="mt-9 flex animate-rise flex-col gap-3 sm:flex-row" style={{ animationDelay: "240ms" }}>
              <Link href="/login" className="btn-primary btn-lg"><UserRound className="h-5 w-5" />{t("دخول المريض", "Patient sign-in")}</Link>
              <Link href="/hospital/login" className="btn-secondary btn-lg"><Building2 className="h-5 w-5" />{t("دخول المستشفى", "Hospital sign-in")}</Link>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-[540px] animate-rise lg:mx-0" style={{ animationDelay: "200ms" }}>
            <ScanPanel />
            <div className="absolute -bottom-12 start-[-8px] w-[168px] animate-float rounded-[26px] border-[6px] border-navy bg-white p-3 shadow-lift sm:start-[-36px] sm:w-[190px]">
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

      {/* ── The problem, in one sentence */}
      <section className="mx-auto max-w-4xl px-4 py-24 text-center sm:px-6">
        <Reveal>
          <p className="font-display text-2xl font-medium leading-[1.7] text-navy sm:text-[32px]">
            {t("عندما ينتقل المريض إلى مستشفى آخر، كثيراً ما تُعاد أشعته من البداية: وقت أطول، وتكلفة أعلى، وإشعاع إضافي.",
               "When a patient moves to another hospital, their imaging is often repeated from scratch: more time, more cost, more radiation.")}
          </p>
        </Reveal>
        <Reveal delay={150}>
          <p className="mt-6 font-display text-2xl font-semibold text-teal-700 sm:text-[32px]">{t("عون يجعل الأشعة تنتقل مع المريض.", "Aoun makes imaging travel with the patient.")}</p>
        </Reveal>
      </section>

      {/* ── How it works */}
      <section id="how" className="border-y border-line/70 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-24 sm:px-6">
          <Reveal>
            <h2 className="max-w-2xl font-display text-3xl font-semibold leading-snug sm:text-4xl">{t("كيف يعمل عون", "How Aoun works")}</h2>
          </Reveal>
          <ol className="relative mt-14 grid gap-10 md:grid-cols-4 md:gap-6">
            <DrawLine className="absolute inset-x-6 top-5 hidden h-[2px] md:block" />
            {steps.map(([title, body], i) => (
              <li key={title} className="relative">
                <Reveal delay={200 + i * 180} className="flex gap-4 md:block">
                  <span className="relative z-10 grid h-10 w-10 shrink-0 place-items-center rounded-full bg-teal font-display text-sm font-semibold text-white shadow-[0_0_0_6px_#fff]">{i + 1}</span>
                  <div className="md:mt-5">
                    <div className="font-display text-lg font-semibold">{title}</div>
                    <p className="mt-1.5 max-w-[34ch] text-[15px] leading-relaxed text-navy-500">{body}</p>
                  </div>
                </Reveal>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ── What each person gets */}
      <section className="mx-auto max-w-6xl space-y-28 px-4 py-28 sm:px-6">
        {rows.map((r, i) => (
          <div key={r.who} className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
            <Reveal from={i % 2 ? "end" : "start"} className={i % 2 ? "lg:order-2" : ""}>
              <div className="text-sm font-semibold text-teal-700">{r.who}</div>
              <h3 className="mt-3 font-display text-3xl font-semibold leading-snug">{r.title}</h3>
              <p className="mt-4 max-w-[50ch] text-lg leading-relaxed text-navy-500">{r.body}</p>
              <ul className="mt-7 space-y-3">
                {r.points.map((p) => (
                  <li key={p} className="flex items-start gap-3 text-[15px] text-navy-700">
                    <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-teal-50 text-teal-700"><Check className="h-3.5 w-3.5" /></span>{p}
                  </li>
                ))}
              </ul>
            </Reveal>
            <Reveal from="zoom" delay={150} className={i % 2 ? "lg:order-1" : ""}>{r.media}</Reveal>
          </div>
        ))}
      </section>

      {/* ── Reach + call to action */}
      <section className="bg-film text-white">
        <div className="mx-auto max-w-6xl px-4 py-24 text-center sm:px-6">
          <Reveal>
            <h2 className="mx-auto max-w-2xl font-display text-3xl font-semibold leading-snug text-white sm:text-4xl">{t("شبكة واحدة تجمع مستشفيات المملكة", "One network for hospitals across the Kingdom")}</h2>
          </Reveal>
          {c && (
            <div className="mx-auto mt-12 grid max-w-xl grid-cols-2 gap-6">
              <Reveal delay={100}>
                <div className="font-display text-5xl font-semibold text-pulse sm:text-6xl"><CountUp to={c.hospitals} /></div>
                <div className="mt-2 text-slate-300">{t("مستشفى متصل", "connected hospitals")}</div>
              </Reveal>
              <Reveal delay={220}>
                <div className="font-display text-5xl font-semibold text-pulse sm:text-6xl"><CountUp to={c.cities} /></div>
                <div className="mt-2 text-slate-300">{t("مدينة ومحافظة", "cities and governorates")}</div>
              </Reveal>
            </div>
          )}
          <Reveal delay={300}>
            <div className="mt-12 flex flex-col justify-center gap-3 sm:flex-row">
              <Link href="/login" className="btn-primary btn-lg"><UserRound className="h-5 w-5" />{t("دخول المريض", "Patient sign-in")}</Link>
              <Link href="/hospital/login" className="btn btn-lg border border-film-line bg-white/5 text-white hover:bg-white/10"><Building2 className="h-5 w-5" />{t("دخول المستشفى", "Hospital sign-in")}</Link>
            </div>
          </Reveal>
        </div>
      </section>
    </div>
  );
}
