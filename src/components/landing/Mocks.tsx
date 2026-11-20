import { CheckCircle2, CloudUpload, FileImage } from "lucide-react";
import { getT } from "@/lib/i18n";
import { LogoMark } from "../Logo";

const Bar = ({ w, tone = "bg-slate-200" }: { w: string; tone?: string }) => <div className={`h-2.5 rounded-full ${tone}`} style={{ width: w }} />;

/** A stylised axial scan drawn in SVG (no real patient image). */
export function ScanArt({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 170" className={className} aria-hidden>
      <defs>
        <radialGradient id="body" cx="50%" cy="45%" r="60%"><stop offset="0" stopColor="#7d8b90" /><stop offset="1" stopColor="#3b4649" /></radialGradient>
        <filter id="soft"><feGaussianBlur stdDeviation="1.2" /></filter>
      </defs>
      <rect width="200" height="170" fill="#000" />
      <ellipse cx="100" cy="88" rx="82" ry="66" fill="url(#body)" />
      <ellipse cx="100" cy="88" rx="76" ry="60" fill="#5f6c70" filter="url(#soft)" />
      <g filter="url(#soft)" fill="#9aa7ab">
        <ellipse cx="62" cy="100" rx="16" ry="22" /><ellipse cx="138" cy="100" rx="16" ry="22" />
        <ellipse cx="100" cy="62" rx="40" ry="14" fill="#8b979b" />
        <circle cx="86" cy="86" r="7" /><circle cx="114" cy="84" r="6" />
      </g>
      <g fill="#20282a"><circle cx="70" cy="60" r="5" /><circle cx="84" cy="56" r="4" /><circle cx="118" cy="58" r="5" /><circle cx="132" cy="62" r="4" /></g>
      <path d="M86 128 q14 -26 28 0 q-6 14 -14 14 q-8 0 -14 -14z" fill="#e8eef0" />
      <circle cx="100" cy="122" r="7" fill="#cfd8db" />
    </svg>
  );
}

/** Patient's phone: emergency card skeleton + a QR with a scanning beam. */
export async function PhoneMock() {
  const { t } = await getT();
  return (
    <div className="mx-auto w-[260px] rounded-[44px] border-[10px] border-navy bg-navy shadow-lift sm:w-[280px]">
      <div className="relative overflow-hidden rounded-[34px] bg-canvas px-4 pb-6 pt-9">
        <div className="absolute left-1/2 top-2 h-5 w-24 -translate-x-1/2 rounded-full bg-navy" />
        <div className="rounded-2xl bg-gradient-to-br from-teal to-teal-700 p-4 text-white">
          <div className="flex items-center gap-2"><LogoMark size={22} inverted /><span className="font-display text-xs font-medium">{t("البطاقة الطبية", "Medical card")}</span></div>
          <div className="mt-4 space-y-2"><Bar w="70%" tone="bg-white/70" /><Bar w="45%" tone="bg-white/40" /></div>
        </div>
        <div className="mt-3 space-y-2.5 rounded-2xl bg-white p-4 ring-1 ring-line">
          {[["60%", "25%"], ["50%", "30%"], ["55%", "20%"]].map(([a, b], i) => (
            <div key={i} className="flex items-center justify-between gap-3"><Bar w={a} /><Bar w={b} tone={i === 1 ? "bg-red-200" : "bg-teal-100"} /></div>
          ))}
        </div>
        <div className="relative mx-auto mt-3 w-fit rounded-2xl bg-white p-3 ring-1 ring-line">
          <QrArt className="h-28 w-28" />
          <div aria-hidden className="absolute inset-x-3 top-3 h-0.5 bg-teal shadow-[0_0_12px_#087F8C] [animation:scanY_2.4s_ease-in-out_infinite]" />
        </div>
      </div>
    </div>
  );
}

function QrArt({ className = "" }: { className?: string }) {
  // a fixed, decorative QR-like pattern
  const cells = "1111111010111111110000010011010000011011101011101011101101110100010101110110111010110010111011000001010101000001111111010101111111000000001100000000110101110101101011001011000110100110101101101100111100101011010011000101111010000000010111001011111111010100110011100000101100101011101011101011000110111010010011011100101110101101100010100000101011100101011111111011011010011";
  const n = 19;
  return (
    <svg viewBox={`0 0 ${n} ${n}`} className={className} shapeRendering="crispEdges" aria-hidden>
      {Array.from({ length: n * n }, (_, i) => (cells[i % cells.length] === "1" ? <rect key={i} x={i % n} y={Math.floor(i / n)} width="1" height="1" fill="#0E2A33" /> : null))}
      {[[0, 0], [n - 7, 0], [0, n - 7]].map(([x, y]) => (
        <g key={`${x}${y}`}><rect x={x} y={y} width="7" height="7" fill="#0E2A33" /><rect x={x + 1} y={y + 1} width="5" height="5" fill="#fff" /><rect x={x + 2} y={y + 2} width="3" height="3" fill="#0E2A33" /></g>
      ))}
    </svg>
  );
}

/** Radiology: files drop in, the progress bar fills, then "synced". Loops. */
export async function UploadMock() {
  const { t } = await getT();
  return (
    <div className="overflow-hidden rounded-[28px] border border-line bg-white p-6 shadow-lift sm:p-8">
      <div className="flex items-center justify-between">
        <div className="font-display font-semibold">{t("رفع الأشعة", "Upload imaging")}</div>
        <div className="flex gap-1.5" dir="ltr">{["DICOM", "JPG", "MP4"].map((x) => <span key={x} className="rounded-md bg-canvas px-2 py-0.5 text-[11px] font-medium text-navy-400 ring-1 ring-line">{x}</span>)}</div>
      </div>
      <div className="relative mt-5 grid h-44 place-items-center overflow-hidden rounded-2xl border-2 border-dashed border-teal-200 bg-teal-50/50">
        {[0, 1, 2].map((i) => (
          <div key={i} className="absolute top-0 [animation:drop_6s_cubic-bezier(.3,.7,.4,1)_infinite]" style={{ left: `${28 + i * 22}%`, animationDelay: `${i * 0.25}s` }}>
            <div className="grid h-14 w-11 place-items-center rounded-lg bg-white text-teal shadow-md ring-1 ring-line"><FileImage className="h-6 w-6" /></div>
          </div>
        ))}
        <CloudUpload className="h-10 w-10 text-teal-300" />
      </div>
      <div className="mt-6 h-2.5 overflow-hidden rounded-full bg-canvas ring-1 ring-line">
        <div className="h-full rounded-full bg-gradient-to-l from-teal to-pulse [animation:fill_6s_ease-in-out_infinite]" />
      </div>
      <div className="mt-4 flex items-center justify-between text-sm">
        <span className="text-navy-400">{t("رفع، تأكيد، ربط بملف المريض", "Upload, confirm, link to patient")}</span>
        <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-600 [animation:okay_6s_ease-in-out_infinite]"><CheckCircle2 className="h-4 w-4" />{t("تمت المزامنة", "Synced")}</span>
      </div>
    </div>
  );
}

/** Doctor: the camera frame scans a code, then the imaging appears. Loops. */
export async function ScanMock() {
  const { t } = await getT();
  return (
    <div className="overflow-hidden rounded-[28px] bg-film p-6 text-white shadow-lift ring-1 ring-film-line sm:p-8">
      <div className="flex items-center justify-between">
        <div className="font-display font-semibold">{t("فتح ملف المريض", "Open patient file")}</div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-pulse/10 px-2.5 py-1 text-xs text-pulse ring-1 ring-pulse/25"><span className="h-1.5 w-1.5 animate-beat rounded-full bg-pulse" />{t("الكاميرا", "Camera")}</span>
      </div>
      <div className="relative mx-auto mt-6 aspect-square w-full max-w-[300px]">
        {/* corners */}
        {["left-0 top-0 border-s-4 border-t-4 rounded-ss-2xl", "right-0 top-0 border-e-4 border-t-4 rounded-se-2xl", "left-0 bottom-0 border-s-4 border-b-4 rounded-es-2xl", "right-0 bottom-0 border-e-4 border-b-4 rounded-ee-2xl"].map((c) => (
          <span key={c} className={`absolute h-12 w-12 border-pulse ${c}`} dir="ltr" />
        ))}
        <div className="absolute inset-6 grid place-items-center rounded-xl bg-white p-4 [animation:qrOut_5s_ease-in-out_infinite]"><QrArt className="h-full w-full" /></div>
        <div className="absolute inset-6 overflow-hidden rounded-xl bg-black [animation:scanIn_5s_ease-in-out_infinite]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/hero-scan.png" alt="" className="h-full w-full object-cover" draggable={false} />
          <span className="absolute bottom-1.5 end-2 text-[9px] text-white/40" dir="ltr">Radiopaedia.org</span>
        </div>
        <div aria-hidden className="absolute inset-x-6 top-6 h-0.5 bg-pulse shadow-[0_0_16px_#41D3CF] [animation:scanY2_5s_ease-in-out_infinite]" />
      </div>
      <div className="mt-6 grid grid-cols-3 gap-2">
        {[t("البطاقة", "Card"), t("الأشعة", "Imaging"), t("التقارير", "Reports")].map((x, i) => (
          <div key={x} className="rounded-xl bg-film-800 px-3 py-2 text-center text-xs text-slate-200 ring-1 ring-film-line [animation:okay_5s_ease-in-out_infinite]" style={{ animationDelay: `${i * 0.15}s` }}>{x}</div>
        ))}
      </div>
    </div>
  );
}
