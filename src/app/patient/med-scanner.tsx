"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { clsx } from "clsx";
import { AlertTriangle, Camera, CheckCircle2, ImagePlus, Loader2, RotateCcw, ScanLine, ShieldCheck, Sparkles, Trash2, X } from "lucide-react";
import { Spinner } from "@/components/client";
import { useT } from "@/components/lang";
import { MED_TIMES, MED_TIMING, composeFrequency } from "@/lib/health-options";

/**
 * Batch medication scanner: take photos one after another (or pick several at once, or one photo with
 * several boxes), let the server read each package (printed name + hand-drawn tally marks), review and
 * correct everything, then save all confirmed medicines in one go — each as its own record.
 * AI readings are suggestions only; nothing is saved until the patient confirms.
 */

type Found = { name: string | null; candidates: string[]; strength: string | null; nameConfidence: number; marks: number | null; marksConfidence: number; marksStatus: "clear" | "unclear" | "none"; image: string };
type Shot = { id: string; blob: Blob; preview: string; status: "queued" | "processing" | "done" | "failed"; error?: string; found?: number };
type Draft = Found & { id: string; shotId: string; nameInput: string; times: string; timing: string[]; suggestedTimes: string };

const MARK_TIMES: Record<number, string> = { 1: "مرة واحدة", 2: "مرتين", 3: "3 مرات" };
const TIMES_EN: Record<string, string> = { "مرة واحدة": "Once", "مرتين": "Twice", "3 مرات": "3 times", "4 مرات": "4 times" };
const TIMING_EN: Record<string, string> = { "صباحاً": "Morning", "ظهراً": "Noon", "مساءً": "Evening", "قبل النوم": "Bedtime" };
const uid = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`);
const norm = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();

/** Shrinks a camera photo to ≤2000px JPEG in the browser (also turns iPhone HEIC into JPEG). */
async function toJpeg(file: File): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((ok, bad) => { const i = new Image(); i.onload = () => ok(i); i.onerror = bad; i.src = url; });
    const k = Math.min(1, 2000 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement("canvas");
    c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    return await new Promise<Blob>((ok) => c.toBlob((b) => ok(b ?? file), "image/jpeg", 0.88));
  } catch {
    return file; // let the server try
  } finally {
    URL.revokeObjectURL(url);
  }
}

function dataUrlToBlob(u: string) {
  const [head, b64] = u.split(",");
  const bin = atob(b64);
  const arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return new Blob([arr], { type: head.match(/data:(.*?);/)?.[1] ?? "image/jpeg" });
}

export function MedScanner({ existing, variant = "button", onSaved }: { existing: string[]; variant?: "button" | "banner"; onSaved?: () => void }) {
  const { t } = useT();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [shots, setShots] = useState<Shot[]>([]);
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [checked, setChecked] = useState(false);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [done, setDone] = useState<{ saved: number; skipped: { name: string; reason: string }[] } | null>(null);
  const batchId = useRef(uid());
  const working = useRef(false);

  const reset = () => {
    shots.forEach((s) => URL.revokeObjectURL(s.preview));
    setShots([]); setDrafts([]); setChecked(false); setErr(null); setDone(null); batchId.current = uid();
  };
  const close = () => { if (saving) return; setOpen(false); if (done) { reset(); router.refresh(); onSaved?.(); } };

  const addFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    const list = Array.from(files).slice(0, 20);
    const next: Shot[] = [];
    for (const f of list) { const blob = await toJpeg(f); next.push({ id: uid(), blob, preview: URL.createObjectURL(blob), status: "queued" }); }
    setShots((s) => [...s, ...next]);
  };

  // Work through the queue one photo at a time; earlier results are never lost when one fails.
  useEffect(() => {
    if (working.current) return;
    const nextShot = shots.find((s) => s.status === "queued");
    if (!nextShot) return;
    working.current = true;
    setShots((s) => s.map((x) => (x.id === nextShot.id ? { ...x, status: "processing", error: undefined } : x)));
    (async () => {
      try {
        const fd = new FormData();
        fd.append("image", nextShot.blob, "medicine.jpg");
        const res = await fetch("/api/patient/medications/scan", { method: "POST", body: fd });
        const j = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(String(j.message ?? `HTTP ${res.status}`));
        const items = (j.items ?? []) as Found[];
        setDrafts((d) => [
          ...d.filter((x) => x.shotId !== nextShot.id),
          ...items.map((it) => {
            const sug = it.marksStatus === "clear" && it.marks ? MARK_TIMES[it.marks] ?? "" : "";
            return { ...it, id: uid(), shotId: nextShot.id, nameInput: it.name ?? "", times: sug, timing: [], suggestedTimes: sug };
          }),
        ]);
        setShots((s) => s.map((x) => (x.id === nextShot.id ? { ...x, status: "done", found: items.length } : x)));
      } catch (e) {
        setShots((s) => s.map((x) => (x.id === nextShot.id ? { ...x, status: "failed", error: (e as Error).message } : x)));
      } finally {
        working.current = false;
        setShots((s) => [...s]); // wake the queue
      }
    })();
  }, [shots]);

  const set = (id: string, patch: Partial<Draft>) => setDrafts((d) => d.map((x) => (x.id === id ? { ...x, ...patch } : x)));
  const retry = (id: string) => setShots((s) => s.map((x) => (x.id === id ? { ...x, status: "queued" } : x)));
  const removeShot = (id: string) => { setShots((s) => s.filter((x) => x.id !== id)); setDrafts((d) => d.filter((x) => x.shotId !== id)); };

  const busy = shots.some((s) => s.status === "queued" || s.status === "processing");
  const doneCount = shots.filter((s) => s.status === "done" || s.status === "failed").length;
  const missingName = drafts.some((d) => !d.nameInput.trim());
  const existingSet = new Set(existing.map(norm));
  const canSave = drafts.length > 0 && !busy && !missingName && checked && !saving;

  const save = async () => {
    setErr(null);
    if (!canSave) return;
    const fd = new FormData();
    fd.append("data", JSON.stringify({
      batchId: batchId.current,
      confirmed: true,
      items: drafts.map((d) => ({ name: d.nameInput.trim(), frequency: composeFrequency(d.times, d.timing) || undefined })),
    }));
    drafts.forEach((d, i) => fd.append(`photo_${i}`, dataUrlToBlob(d.image), `med-${i}.jpg`));
    setSaving(true);
    const res = await fetch("/api/patient/medications/batch", { method: "POST", body: fd });
    const j = await res.json().catch(() => ({}));
    setSaving(false);
    if (!res.ok) return setErr(String(j.message ?? `HTTP ${res.status}`));
    setDone({ saved: j.saved ?? 0, skipped: j.skipped ?? [] });
  };

  const trigger = variant === "banner" ? (
    <button type="button" onClick={() => setOpen(true)} className="flex w-full items-center gap-3 rounded-2xl border border-teal/30 bg-teal-50/70 px-4 py-3 text-start transition hover:bg-teal-50" data-testid="open-med-scanner">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-teal text-white"><ScanLine className="h-5 w-5" /></span>
      <span className="min-w-0 flex-1"><span className="block font-bold text-teal-800">{t("المسح الذكي للأدوية", "Smart medication scan")}</span><span className="block text-xs text-navy-400">{t("صوّر عدة أدوية مرة وحدة، ونقرأ الاسم وعلامات الصيدلي لك", "Photograph several medicines at once — we read the names and pharmacist marks")}</span></span>
      <Sparkles className="h-4 w-4 shrink-0 text-teal" />
    </button>
  ) : (
    <button type="button" className="btn-secondary !py-1.5 text-xs" onClick={() => setOpen(true)} data-testid="open-med-scanner">
      <ScanLine className="h-3.5 w-3.5" />{t("مسح الأدوية", "Scan medicines")}
    </button>
  );

  return (
    <>
      {trigger}
      {open && (
        <div className="fixed inset-0 z-[60] flex items-end justify-center bg-navy/50 sm:items-center" role="dialog" aria-modal="true" data-testid="med-scanner">
          <div className="flex max-h-[94vh] w-full max-w-2xl flex-col rounded-t-3xl bg-white shadow-xl sm:rounded-3xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <h2 className="flex items-center gap-2 text-lg font-bold"><ScanLine className="h-5 w-5 text-teal" />{t("المسح الذكي للأدوية", "Smart medication scan")}</h2>
              <button className="rounded-lg p-1.5 text-navy-400 hover:bg-slate-100" onClick={close} aria-label={t("إغلاق", "Close")}><X className="h-5 w-5" /></button>
            </div>

            {done ? (
              <div className="space-y-4 px-5 py-8 text-center" data-testid="med-scan-done">
                <CheckCircle2 className="mx-auto h-12 w-12 text-teal" />
                <div className="text-lg font-bold">{done.saved ? t(`تم حفظ ${done.saved} ${done.saved === 1 ? "دواء" : "أدوية"} في بطاقتك`, `${done.saved} medicine${done.saved === 1 ? "" : "s"} saved to your card`) : t("لم يُضف شيء جديد", "Nothing new was added")}</div>
                {done.skipped.length > 0 && (
                  <div className="mx-auto max-w-md rounded-xl bg-amber-50 px-4 py-3 text-start text-sm text-amber-800">
                    <div className="mb-1 font-semibold">{t("لم تُضف لأنها موجودة مسبقاً:", "Not added because they are already in your card:")}</div>
                    <ul className="list-inside list-disc">{done.skipped.map((s, i) => <li key={i} dir="auto">{s.name}</li>)}</ul>
                  </div>
                )}
                <button className="btn-primary" onClick={close}>{t("تم", "Done")}</button>
              </div>
            ) : (
              <>
                <div className="space-y-5 overflow-y-auto px-5 py-5">
                  {/* capture */}
                  <div className="rounded-2xl border-2 border-dashed border-teal/30 bg-teal-50/40 p-4">
                    <div className="grid gap-2 sm:grid-cols-2">
                      <label className="btn-primary cursor-pointer justify-center">
                        <Camera className="h-4 w-4" />{shots.length ? t("التقاط صورة أخرى", "Take another photo") : t("التقاط صورة", "Take a photo")}
                        <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} data-testid="scan-camera" />
                      </label>
                      <label className="btn-secondary cursor-pointer justify-center">
                        <ImagePlus className="h-4 w-4" />{t("رفع عدة صور", "Upload several photos")}
                        <input type="file" accept="image/*" multiple className="sr-only" onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} data-testid="scan-files" />
                      </label>
                    </div>
                    <p className="mt-2.5 text-center text-xs text-navy-400">{t("صوّر الأدوية واحداً بعد الآخر دون الخروج، أو ضع عدة علب في صورة واحدة. نقرأ اسم كل دواء وخطوط الصيدلي ( | ، || ، ||| ).", "Photograph medicines one after another without leaving, or put several boxes in one photo. We read each name and the pharmacist's lines ( | , || , ||| ).")}</p>
                  </div>

                  {/* progress */}
                  {shots.length > 0 && (
                    <div data-testid="scan-progress">
                      <div className="mb-2 flex items-center justify-between text-xs font-semibold text-navy-500">
                        <span>{busy ? t(`جارٍ التحليل… ${doneCount} من ${shots.length}`, `Analysing… ${doneCount} of ${shots.length}`) : t(`تم تحليل ${shots.length} ${shots.length === 1 ? "صورة" : "صور"}`, `${shots.length} photo${shots.length === 1 ? "" : "s"} analysed`)}</span>
                        <span>{t(`${drafts.length} دواء`, `${drafts.length} found`)}</span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-teal transition-all duration-500" style={{ width: `${(doneCount / shots.length) * 100}%` }} /></div>
                      <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
                        {shots.map((s) => (
                          <div key={s.id} className="relative shrink-0">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={s.preview} alt="" className={clsx("h-16 w-16 rounded-xl border object-cover", s.status === "failed" ? "border-emergency" : "border-slate-200", s.status === "processing" && "opacity-60")} />
                            <span className="absolute inset-0 grid place-items-center">
                              {s.status === "processing" && <Loader2 className="h-6 w-6 animate-spin text-white drop-shadow" />}
                              {s.status === "queued" && <span className="rounded-full bg-navy/60 px-1.5 text-[10px] text-white">{t("بالانتظار", "Queued")}</span>}
                            </span>
                            {s.status === "done" && <span className="absolute -bottom-1 -end-1 grid h-5 min-w-5 place-items-center rounded-full bg-teal px-1 text-[10px] font-bold text-white">{s.found}</span>}
                            {s.status === "failed" && (
                              <button type="button" onClick={() => retry(s.id)} title={s.error} className="absolute inset-0 grid place-items-center rounded-xl bg-emergency/70 text-white" aria-label={t("إعادة المحاولة", "Retry")} data-testid="scan-retry"><RotateCcw className="h-5 w-5" /></button>
                            )}
                            {s.status !== "processing" && <button type="button" onClick={() => removeShot(s.id)} className="absolute -end-1.5 -top-1.5 grid h-5 w-5 place-items-center rounded-full bg-white text-navy-400 shadow hover:text-emergency" aria-label={t("إزالة الصورة", "Remove photo")}><X className="h-3 w-3" /></button>}
                          </div>
                        ))}
                      </div>
                      {shots.some((s) => s.status === "failed") && <p className="mt-1 text-xs text-emergency">{t("تعذّر تحليل بعض الصور — اضغط عليها لإعادة المحاولة. الأدوية المقروءة محفوظة هنا.", "Some photos couldn't be analysed — tap them to retry. Medicines already read are kept.")}</p>}
                      {shots.some((s) => s.status === "done" && s.found === 0) && <p className="mt-1 text-xs text-amber-700">{t("صورة لم نجد فيها علبة دواء واضحة — جرّب تصويرها أقرب وبإضاءة أفضل.", "A photo had no clear medicine box — try a closer, brighter shot.")}</p>}
                    </div>
                  )}

                  {/* review */}
                  {drafts.length > 0 && (
                    <div className="space-y-3" data-testid="scan-review">
                      <h3 className="font-bold">{t("راجع الأدوية قبل الحفظ", "Review before saving")}</h3>
                      {drafts.map((d, i) => {
                        const conf = d.nameInput.trim() && d.nameInput === (d.name ?? "") ? d.nameConfidence : null;
                        const dup = existingSet.has(norm(d.nameInput)) || drafts.some((o) => o.id !== d.id && norm(o.nameInput) && norm(o.nameInput) === norm(d.nameInput));
                        return (
                          <div key={d.id} className="rounded-2xl border border-slate-200 p-3" data-testid="scan-item">
                            <div className="flex gap-3">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img src={d.image} alt="" className="h-24 w-24 shrink-0 rounded-xl border border-slate-200 bg-slate-50 object-contain" />
                              <div className="min-w-0 flex-1 space-y-1.5">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-xs font-semibold text-navy-400">{t("دواء", "Medicine")} {i + 1} · <span className="text-amber-700">{t("بانتظار التأكيد", "Awaiting confirmation")}</span></span>
                                  <button type="button" onClick={() => setDrafts(drafts.filter((x) => x.id !== d.id))} className="rounded-lg p-1 text-navy-400 hover:bg-emergency-50 hover:text-emergency" aria-label={t("حذف", "Remove")} data-testid="scan-remove"><Trash2 className="h-4 w-4" /></button>
                                </div>
                                <input className={clsx("input !py-2", !d.nameInput.trim() && "!border-emergency")} dir="auto" value={d.nameInput} onChange={(e) => set(d.id, { nameInput: e.target.value })} placeholder={t("اسم الدواء", "Medicine name")} data-testid="scan-name" />
                                <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                                  {conf !== null ? (
                                    <span className={clsx("inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold", conf >= 0.75 ? "bg-teal-50 text-teal-700" : conf >= 0.5 ? "bg-amber-50 text-amber-700" : "bg-emergency-50 text-emergency-700")} data-testid="scan-confidence">
                                      <span className="h-1.5 w-1.5 rounded-full bg-current" />{conf >= 0.75 ? t("قراءة واضحة", "Clear reading") : conf >= 0.5 ? t("تحقق من الاسم", "Check the name") : t("قراءة ضعيفة — صحّح الاسم", "Weak reading — fix the name")} · {Math.round(conf * 100)}%
                                    </span>
                                  ) : !d.name ? (
                                    <span className="rounded-full bg-emergency-50 px-2 py-0.5 font-semibold text-emergency-700">{t("لم نقرأ الاسم — اكتبه من العلبة", "Name not readable — type it from the box")}</span>
                                  ) : (
                                    <span className="rounded-full bg-slate-100 px-2 py-0.5 font-semibold text-navy-500">{t("عدّلته يدوياً", "Edited by you")}</span>
                                  )}
                                  {d.strength && <span className="rounded-full bg-slate-100 px-2 py-0.5 text-navy-500" dir="auto">{t("مكتوب على العلبة:", "Printed:")} {d.strength}</span>}
                                </div>
                                {d.candidates.length > 0 && (
                                  <div className="flex flex-wrap items-center gap-1 text-[11px] text-navy-400">
                                    {t("قراءات أخرى:", "Other readings:")}
                                    {[d.name, ...d.candidates].filter((c): c is string => !!c && c !== d.nameInput).map((c) => <button key={c} type="button" dir="auto" onClick={() => set(d.id, { nameInput: c })} className="rounded-md bg-slate-50 px-1.5 py-0.5 font-medium text-navy-500 ring-1 ring-slate-200 hover:text-teal">{c}</button>)}
                                  </div>
                                )}
                                {dup && <div className="flex items-center gap-1 text-[11px] text-amber-700"><AlertTriangle className="h-3.5 w-3.5" />{t("يبدو مكرراً — موجود في بطاقتك أو في القائمة", "Looks like a duplicate — already in your card or this list")}</div>}
                              </div>
                            </div>
                            {/* marks → suggested frequency */}
                            <div className="mt-3 space-y-2 border-t border-slate-100 pt-3">
                              <div className="flex flex-wrap items-center gap-2 text-xs" data-testid="scan-marks">
                                <span className="text-navy-400">{t("خطوط الصيدلي:", "Pharmacist lines:")}</span>
                                {d.marksStatus === "clear" && d.marks ? (
                                  <>
                                    <span className="rounded-md bg-navy px-2 py-0.5 font-mono text-sm font-bold tracking-[0.2em] text-white" dir="ltr">{"|".repeat(d.marks)}</span>
                                    <span className="font-semibold text-teal-700">{t("اقتراح:", "Suggests:")} {d.marks === 1 ? t("مرة يومياً", "once daily") : d.marks === 2 ? t("مرتين يومياً", "twice daily") : t("3 مرات يومياً", "3 times daily")}</span>
                                    <span className="text-navy-300">· {Math.round(d.marksConfidence * 100)}%</span>
                                  </>
                                ) : d.marksStatus === "unclear" ? (
                                  <span className="inline-flex items-center gap-1 font-semibold text-amber-700"><AlertTriangle className="h-3.5 w-3.5" />{t("غير واضحة — اختر عدد المرات بنفسك", "Unclear — choose how often yourself")}</span>
                                ) : (
                                  <span className="text-navy-400">{t("لا توجد — اختر عدد المرات إن عرفته", "None found — choose how often if you know")}</span>
                                )}
                              </div>
                              <div>
                                <div className="mb-1.5 text-xs font-semibold text-navy-500">{t("كم مرة في اليوم؟", "How many times a day?")}</div>
                                <div className="flex flex-wrap gap-1.5">
                                  {MED_TIMES.map((x) => (
                                    <button key={x} type="button" aria-pressed={d.times === x} onClick={() => set(d.id, { times: d.times === x ? "" : x })}
                                      className={clsx("inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition", d.times === x ? "border-teal bg-teal-50 text-teal-800" : "border-slate-200 text-navy-500 hover:bg-slate-50")} data-testid="scan-times">
                                      {t(x, TIMES_EN[x] ?? x)}
                                      {d.suggestedTimes === x && <span className="rounded bg-teal px-1 py-px text-[9px] leading-none text-white">{t("مقترح", "AI")}</span>}
                                    </button>
                                  ))}
                                </div>
                              </div>
                              <div>
                                <div className="mb-1.5 text-xs font-semibold text-navy-500">{t("متى؟", "When?")} <span className="font-normal text-navy-300">({t("اختياري — لا نستنتجه من الخطوط", "optional — never guessed from the lines")})</span></div>
                                <div className="flex flex-wrap gap-1.5">
                                  {MED_TIMING.map((x) => {
                                    const on = d.timing.includes(x);
                                    return <button key={x} type="button" aria-pressed={on} onClick={() => set(d.id, { timing: on ? d.timing.filter((y) => y !== x) : [...d.timing, x] })}
                                      className={clsx("rounded-full border px-3 py-1 text-xs font-semibold transition", on ? "border-teal bg-teal-50 text-teal-800" : "border-slate-200 text-navy-500 hover:bg-slate-50")}>{t(x, TIMING_EN[x] ?? x)}</button>;
                                  })}
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                      <label className="flex cursor-pointer items-start gap-2.5 rounded-xl bg-slate-50 px-3 py-2.5 text-xs leading-relaxed text-navy-500">
                        <input type="checkbox" className="mt-0.5 h-4 w-4 shrink-0 accent-teal" checked={checked} onChange={(e) => setChecked(e.target.checked)} data-testid="scan-confirm-check" />
                        <span><ShieldCheck className="me-1 inline h-3.5 w-3.5 text-teal" />{t("راجعت الأسماء وعدد المرات مقابل الوصفة أو ملصق الصيدلية. أفهم أن خطوط الصيدلي اقتراح فقط وليست وصفة، ولا تحدد الجرعة أو المدة.", "I checked the names and how often against the prescription or pharmacy label. I understand the pharmacist's lines are only a suggestion — not a prescription — and say nothing about dose or duration.")}</span>
                      </label>
                    </div>
                  )}
                </div>

                {/* confirm */}
                {drafts.length > 0 && (
                  <div className="space-y-2 border-t border-slate-100 px-5 py-3">
                    <div className="flex items-center gap-3">
                      <button className="btn-primary flex-1" onClick={save} disabled={!canSave} data-testid="scan-save-all">
                        {saving ? <Spinner /> : <CheckCircle2 className="h-4 w-4" />}{t(`تأكيد وحفظ كل الأدوية (${drafts.length})`, `Confirm & Save All Medications (${drafts.length})`)}
                      </button>
                    </div>
                    {(busy || missingName || !checked) && <p className="text-center text-xs text-navy-400">{busy ? t("انتظر حتى ينتهي التحليل…", "Wait for the analysis to finish…") : missingName ? t("اكتب اسم كل دواء قبل الحفظ.", "Give every medicine a name before saving.") : t("أكّد المراجعة أسفل القائمة لتفعيل الحفظ.", "Tick the review box at the end of the list to enable saving.")}</p>}
                    {err && <p className="text-sm text-emergency">{err}</p>}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
