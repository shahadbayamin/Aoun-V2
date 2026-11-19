import { getT } from "@/lib/i18n";

/**
 * The "reading room" panel: a dark imaging viewer with a real (teaching) CT slice.
 * Used on the home page and beside the sign-in forms.
 */
export async function ScanPanel({ compact = false, className = "" }: { compact?: boolean; className?: string }) {
  const { t } = await getT();
  return (
    <div className={`relative overflow-hidden rounded-[28px] bg-film text-white shadow-lift ring-1 ring-film-line ${className}`}>
      <div className="flex items-center justify-between gap-3 border-b border-film-line px-5 py-3.5">
        <div className="min-w-0">
          <div className="truncate font-display text-sm font-medium">{t("أشعة مقطعية للبطن", "CT abdomen")}</div>
          <div className="truncate text-xs text-navy-300">{t("مستشفى الأمل التخصصي، الرياض", "Al-Amal Specialist Hospital, Riyadh")}</div>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-pulse/10 px-2.5 py-1 text-xs font-medium text-pulse ring-1 ring-pulse/25">
          <span className="h-1.5 w-1.5 animate-beat rounded-full bg-pulse" />{t("متزامنة", "Synced")}
        </span>
      </div>
      <div className={`relative grid place-items-center bg-black ${compact ? "px-6 py-6" : "px-8 py-8"}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/hero-scan.png" alt={t("مقطع أشعة مقطعية للبطن", "Axial CT slice of the abdomen")} className="relative z-0 w-full max-w-[420px] select-none" draggable={false} />
        <span className="absolute bottom-2 end-3 z-20 text-[10px] text-navy-400" dir="ltr">Radiopaedia.org</span>
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 z-10 h-1/3 animate-sweep bg-gradient-to-b from-transparent via-pulse/15 to-transparent">
          <div className="absolute inset-x-0 bottom-0 h-px bg-pulse/70" />
        </div>
      </div>
      {!compact && (
        <div className="grid grid-cols-3 border-t border-film-line text-xs">
          {[
            [t("التقرير", "Report"), t("لا توجد نتائج حادة", "No acute findings")],
            [t("أخصائية الأشعة", "Radiologist"), t("د. هدى السبيعي", "Dr. Huda Al-Subaie")],
            [t("الملفات", "Files"), t("صورة DICOM واحدة", "1 DICOM image")],
          ].map(([k, v]) => (
            <div key={k} className="min-w-0 border-film-line px-4 py-3 [&:not(:first-child)]:border-s">
              <div className="text-navy-300">{k}</div>
              <div className="mt-0.5 truncate font-medium text-slate-100">{v}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
