import path from "node:path";
import sharp from "sharp";
import { ARABIC, BRANDS, GENERICS } from "./med-names";

/**
 * Medication photo analysis for the batch scanner.
 *
 *  • With ANTHROPIC_API_KEY set, a Claude vision model reads the photo: it finds every package,
 *    reads the printed names and counts hand-drawn tally marks.
 *  • Without a key (or if that call fails) a local engine runs entirely on this computer:
 *      – package detection: background subtraction + connected regions (sharp),
 *      – printed text: Tesseract OCR (Arabic + English, bundled language data),
 *      – hand-drawn marks: stroke detection on the ink mask (long, thin, parallel strokes).
 *
 * Results are suggestions only. Nothing here is a prescription: the patient reviews and confirms
 * every field before anything is saved.
 */

export type MedDetection = {
  name: string | null; // best reading of the printed name (null = not readable)
  candidates: string[]; // other names / readings seen on the package
  strength: string | null; // printed strength if seen (e.g. "500 mg") — shown, never inferred
  nameConfidence: number; // 0–1
  marks: number | null; // hand-drawn lines counted (1–3), null = none / unclear
  marksConfidence: number; // 0–1
  marksStatus: "clear" | "unclear" | "none";
  crop: Buffer; // JPEG of this package
  box: [number, number, number, number]; // x, y, w, h (0–1) inside the photo
};
export type AnalyzeResult = { engine: "ai" | "local"; items: MedDetection[]; warnings: string[] };

/** Marks below this confidence are shown as "unclear" and no frequency is suggested. */
export const MARKS_MIN_CONFIDENCE = 0.6;

export async function analyzeMedicationPhoto(input: Buffer): Promise<AnalyzeResult> {
  // Normalise: honour EXIF rotation, cap the size, JPEG.
  const base = await sharp(input, { failOn: "none" }).rotate().resize({ width: 1800, height: 1800, fit: "inside", withoutEnlargement: true }).jpeg({ quality: 88 }).toBuffer();
  if (process.env.ANTHROPIC_API_KEY) {
    const ai = await analyzeWithClaude(base).catch((e) => { console.error("medication vision (AI) failed:", e?.message ?? e); return null; });
    if (ai) return ai;
  }
  return analyzeLocally(base);
}

// ───────────────────────────── helpers ─────────────────────────────

async function cropJpeg(img: Buffer, box: [number, number, number, number]) {
  const m = await sharp(img).metadata();
  const W = m.width!, H = m.height!;
  const pad = 0.02;
  const x = Math.max(0, Math.floor((box[0] - pad) * W)), y = Math.max(0, Math.floor((box[1] - pad) * H));
  const w = Math.min(W - x, Math.ceil((box[2] + 2 * pad) * W)), h = Math.min(H - y, Math.ceil((box[3] + 2 * pad) * H));
  return sharp(img).extract({ left: x, top: y, width: Math.max(8, w), height: Math.max(8, h) }).resize({ width: 900, height: 900, fit: "inside", withoutEnlargement: true }).jpeg({ quality: 85 }).toBuffer();
}

const clamp01 = (n: unknown, d = 0) => (typeof n === "number" && Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : d);
const STRENGTH = /((?:\d+(?:[.,]\d+)?\s?\/\s?)?\d+(?:[.,]\d+)?\s?(?:mg|mcg|µg|g|ml|iu|%|ملغ|مجم|ملجم|مغ|ملل)(?:\s?\/\s?\d+(?:[.,]\d+)?\s?(?:mg|ml|g))?)/i;

// ───────────────────────────── AI engine ─────────────────────────────

const AI_PROMPT = `You are reading a photo taken by a patient of their medication package(s) for a medical-card app.
Return ONLY JSON, no prose:
{"packages":[{"box":[x0,y0,x1,y1],"name":string|null,"other_names":[string],"strength":string|null,"name_confidence":number,
"hand_marks":{"count":number|null,"confidence":number,"seen":"clear"|"unclear"|"none"}}]}
Rules:
- One entry per separate medication package/box/bottle/blister visible. box = its bounding box in 0–1000 image coordinates.
- name: the medication (brand or generic) name exactly as PRINTED on that package, in its original script (Arabic or English). Never guess or complete a name that is not legible; use null when unreadable.
- other_names: other medication names printed on the same package (e.g. generic name, Arabic/English versions), as printed.
- strength: only if printed (e.g. "500 mg"); otherwise null.
- hand_marks: count ONLY lines drawn by hand with a pen/marker on the package (pharmacist tally marks like | || |||). Ignore printed graphics, barcodes, text, box edges and folds. If no hand-drawn lines: seen "none", count null. If lines exist but the count is not certain: seen "unclear", count null. Count 1–3 only when clearly visible.
- Confidences are 0–1 and must reflect real uncertainty.
- If no medication package is visible return {"packages":[]}.`;

async function analyzeWithClaude(img: Buffer): Promise<AnalyzeResult | null> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 45_000);
  try {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      signal: ctl.signal,
      headers: { "x-api-key": process.env.ANTHROPIC_API_KEY!, "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body: JSON.stringify({
        model: process.env.ANTHROPIC_VISION_MODEL || "claude-sonnet-5-5",
        max_tokens: 1500,
        messages: [{ role: "user", content: [
          { type: "image", source: { type: "base64", media_type: "image/jpeg", data: img.toString("base64") } },
          { type: "text", text: AI_PROMPT },
        ] }],
      }),
    });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const j = (await r.json()) as { content?: { type: string; text?: string }[] };
    const text = j.content?.filter((c) => c.type === "text").map((c) => c.text).join("") ?? "";
    const json = JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1)) as { packages?: unknown[] };
    const items: MedDetection[] = [];
    for (const raw of json.packages ?? []) {
      const p = raw as Record<string, unknown>;
      const b = Array.isArray(p.box) && p.box.length === 4 ? (p.box as number[]).map((n) => clamp01(Number(n) / 1000)) : [0, 0, 1, 1];
      const box: [number, number, number, number] = [b[0], b[1], Math.max(0.05, b[2] - b[0]), Math.max(0.05, b[3] - b[1])];
      const hm = (p.hand_marks ?? {}) as Record<string, unknown>;
      const count = typeof hm.count === "number" && hm.count >= 1 && hm.count <= 3 ? Math.round(hm.count) : null;
      const mc = clamp01(hm.confidence);
      const name = typeof p.name === "string" && p.name.trim() ? p.name.trim().slice(0, 120) : null;
      items.push({
        name,
        candidates: (Array.isArray(p.other_names) ? p.other_names : []).filter((s): s is string => typeof s === "string" && !!s.trim() && s.trim() !== name).map((s) => s.trim().slice(0, 120)).slice(0, 4),
        strength: typeof p.strength === "string" && p.strength.trim() ? p.strength.trim().slice(0, 40) : null,
        nameConfidence: name ? clamp01(p.name_confidence, 0.5) : 0,
        marks: count !== null && mc >= MARKS_MIN_CONFIDENCE ? count : null,
        marksConfidence: count !== null ? mc : 0,
        marksStatus: count !== null && mc >= MARKS_MIN_CONFIDENCE ? "clear" : hm.seen === "none" ? "none" : "unclear",
        crop: await cropJpeg(img, box),
        box,
      });
    }
    return { engine: "ai", items, warnings: items.length ? [] : ["no-package"] };
  } finally {
    clearTimeout(timer);
  }
}

// ───────────────────────────── local engine ─────────────────────────────

type OcrWord = { text: string; confidence: number; bbox: { x0: number; y0: number; x1: number; y1: number } };
type OcrLine = { text: string; confidence: number; words: OcrWord[]; bbox: { x0: number; y0: number; x1: number; y1: number } };

let workerP: Promise<import("tesseract.js").Worker> | null = null;
function ocrWorker() {
  if (!workerP) {
    workerP = (async () => {
      const { createWorker } = await import("tesseract.js");
      const w = await createWorker(["eng", "ara"], 1, {
        langPath: path.join(process.cwd(), "models", "tessdata"),
        cacheMethod: "none",
        gzip: true,
      });
      // Packaging is sparse text in many sizes and places, not a page of paragraphs.
      await w.setParameters({ tessedit_pageseg_mode: "11" as never, preserve_interword_spaces: "1" });
      return w;
    })().catch((e) => { workerP = null; throw e; });
  }
  return workerP;
}

// Serialise OCR jobs (one worker).
let queue: Promise<unknown> = Promise.resolve();
function ocr(img: Buffer): Promise<OcrLine[]> {
  const job = queue.then(async () => {
    const w = await ocrWorker();
    const { data } = await w.recognize(img, {}, { blocks: true, text: false });
    const lines: OcrLine[] = [];
    for (const b of data.blocks ?? []) for (const p of b.paragraphs) for (const l of p.lines) lines.push({ text: l.text.trim(), confidence: l.confidence, bbox: l.bbox, words: l.words.map((w) => ({ text: w.text, confidence: w.confidence, bbox: w.bbox })) });
    return lines;
  });
  queue = job.catch(() => {});
  return job;
}

/** Package-like regions: pixels that differ from the background colour (estimated from the border). */
async function findPackages(img: Buffer): Promise<[number, number, number, number][]> {
  const S = 160;
  const { data, info } = await sharp(img).resize({ width: S, height: S, fit: "inside" }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height;
  const px = (x: number, y: number) => { const i = (y * W + x) * 3; return [data[i], data[i + 1], data[i + 2]]; };
  const border: number[][] = [];
  for (let x = 0; x < W; x++) { border.push(px(x, 0), px(x, H - 1)); }
  for (let y = 0; y < H; y++) { border.push(px(0, y), px(W - 1, y)); }
  const med = [0, 1, 2].map((c) => border.map((p) => p[c]).sort((a, b) => a - b)[Math.floor(border.length / 2)]);
  const spread = border.map((p) => Math.hypot(p[0] - med[0], p[1] - med[1], p[2] - med[2])).sort((a, b) => a - b)[Math.floor(border.length * 0.8)];
  let mask = new Uint8Array(W * H);
  // Patterned background (rug, tablecloth…): fall back to colourfulness — printed boxes are far more
  // saturated than most surfaces.
  const busy = spread > 45;
  if (busy) {
    const chroma = (p: number[]) => Math.max(p[0], p[1], p[2]) - Math.min(p[0], p[1], p[2]);
    const bc = border.map(chroma).sort((a, b) => a - b)[Math.floor(border.length * 0.9)];
    const T = Math.max(55, bc + 30);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) mask[y * W + x] = chroma(px(x, y)) > T ? 1 : 0;
  } else {
    const T = Math.max(38, spread * 2.2);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const p = px(x, y); mask[y * W + x] = Math.hypot(p[0] - med[0], p[1] - med[1], p[2] - med[2]) > T ? 1 : 0; }
  }
  // close gaps (dilate, then erode)
  const morph = (m: Uint8Array, dil: boolean) => { const o = new Uint8Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let v = dil ? 0 : 1; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const xx = x + dx, yy = y + dy; const s = xx < 0 || yy < 0 || xx >= W || yy >= H ? 0 : m[yy * W + xx]; if (dil ? s : !s) v = dil ? 1 : 0; } o[y * W + x] = v; } return o; };
  const k = busy ? 4 : 2;
  for (let i = 0; i < k; i++) mask = morph(mask, true);
  for (let i = 0; i < k; i++) mask = morph(mask, false);
  const seen = new Uint8Array(W * H);
  const boxes: [number, number, number, number, number][] = [];
  for (let s = 0; s < W * H; s++) {
    if (!mask[s] || seen[s]) continue;
    let x0 = W, y0 = H, x1 = 0, y1 = 0, n = 0;
    const st = [s]; seen[s] = 1;
    while (st.length) {
      const i = st.pop()!; const x = i % W, y = (i / W) | 0; n++;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      for (const j of [i - 1, i + 1, i - W, i + W]) if (j >= 0 && j < W * H && mask[j] && !seen[j] && Math.abs((j % W) - x) <= 1) { seen[j] = 1; st.push(j); }
    }
    const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
    if (n > W * H * 0.03 && n / (bw * bh) > (busy ? 0.3 : 0.45)) boxes.push([x0 / W, y0 / H, bw / W, bh / H, n]);
  }
  if (boxes.length === 1 && boxes[0][2] * boxes[0][3] < 0.85) return [[boxes[0][0], boxes[0][1], boxes[0][2], boxes[0][3]]];
  if (boxes.length < 2) return [[0, 0, 1, 1]];
  return boxes.sort((a, b) => a[1] - b[1] || a[0] - b[0]).slice(0, 12).map(([x, y, w, h]) => [x, y, w, h]);
}

const NOISE = new Set(("tablet tablets tab tabs capsule capsules caps film coated film-coated oral use for only keep store below above temperature batch lot exp mfg mfd date made in saudi arabia ksa pharmaceutical pharmaceuticals pharma industries industry company co ltd llc manufactured by under licence license from each contains contain rx prescription medicine medicinal product read leaflet package insert children reach out of sight dosage dose see sachets syrup suspension solution injection cream ointment drops ml mg mcg g iu extended release prolonged modified vegicaps vegicap softgel softgels soft gel gelatin vegetarian vegan delayed sustained chewable effervescent dispersible " +
  "analgesic anti-inflammatory antiinflammatory antipyretic antibiotic antihistamine antacid antiemetic decongestant painkiller relief fast acting strength forte plus extra junior adult adults kids pediatric " +
  "tabuk spimaco jamjoom hikma sudair julphar riyadh avalon pfizer novartis sanofi gsk glaxosmithkline bayer abbott astrazeneca merck roche lilly takeda servier sandoz teva amgen pharmaceuticals pharmaceutical tamer dawaa nahdi qassim aja " +
  "أقراص اقراص قرص كبسولات كبسولة مغلفة مغلف بالفيلم للاستعمال الاستعمال عن طريق الفم يحفظ يحفظ بعيدا عن متناول الأطفال الاطفال درجة حرارة رقم التشغيلة تاريخ الانتهاء الإنتاج الانتاج صنع في المملكة العربية السعودية شركة مصنع للصناعات الدوائية دواء يحتوي كل شراب معلق محلول حقن كريم مرهم قطرة نشرة ممتد المفعول طويل رخوة رخو هلامية نباتية سريع مسكن مسكنات مضاد مضادة للالتهاب للالتهابات خافض للحرارة للهيستامين لايسبب يسبب النعاس مزيل للاحتقان الاحتقان مزيل تبوك الدوائية سبيماكو جمجوم الحكمة جلفار ملجم ملغ مجم").split(/\s+/));

function nameFromOcr(lines: (OcrLine & { pass: number })[]) {
  type Cand = { key: string; text: string; score: number; conf: number; passes: Set<number>; bbox: { x0: number; y0: number; x1: number; y1: number } };
  const byKey = new Map<string, Cand>();
  let strength: string | null = null;
  const plausible = (w: string) => {
    if (/\p{Script=Arabic}/u.test(w)) return w.length >= 3;
    // Latin: real words, not OCR noise from patterns/graphics
    return w.length >= 4 && /[aeiouy]/i.test(w) && !/[A-Z]{2,}[a-z]+[A-Z]/.test(w) && !/(.)\1\1/.test(w);
  };
  for (const l of lines) {
    const sm = l.confidence >= 65 ? l.text.match(STRENGTH) : null; if (sm && !strength) strength = sm[1].replace(/\s+/g, " ");
    const words = l.words.filter((w) => w.confidence >= 60).map((w) => ({ ...w, clean: w.text.replace(/[^\p{L}\p{N}\-]/gu, "").replace(/^-+|-+$/g, "") })).filter((w) => /\p{L}{3,}/u.test(w.clean) && plausible(w.clean) && !NOISE.has(w.clean.toLowerCase()) && !STRENGTH.test(w.text));
    if (!words.length) continue;
    const ws = words.slice(0, 3);
    const h = ws.reduce((s, w) => s + (w.bbox.y1 - w.bbox.y0), 0) / ws.length;
    const conf = ws.reduce((s, w) => s + w.confidence, 0) / ws.length / 100;
    const text = ws.map((w) => w.clean).join(" ");
    const key = text.toLowerCase();
    const score = h * conf * (words.length <= 3 ? 1 : 0.7);
    const bbox = { x0: Math.min(...ws.map((w) => w.bbox.x0)), y0: Math.min(...ws.map((w) => w.bbox.y0)), x1: Math.max(...ws.map((w) => w.bbox.x1)), y1: Math.max(...ws.map((w) => w.bbox.y1)) };
    const prev = byKey.get(key);
    if (!prev) byKey.set(key, { key, text, score, conf, passes: new Set([l.pass]), bbox });
    else { prev.passes.add(l.pass); if (score > prev.score) Object.assign(prev, { score, conf, bbox, text }); }
  }
  // the same reading from several image versions is much more trustworthy than a one-off
  const uniq = [...byKey.values()].map((c) => ({ ...c, score: c.score * (1 + 0.35 * (c.passes.size - 1)) })).sort((a, b) => b.score - a.score);
  const best = uniq[0];
  if (process.env.MEDVISION_DEBUG) console.log("   names", uniq.slice(0, 6).map((c) => `${c.text}:${c.score.toFixed(0)}/${c.passes.size}`).join(" | "));
  if (!best) return { name: null, candidates: [], strength, nameConfidence: 0, bbox: null };
  const margin = uniq[1] ? Math.min(1, (best.score - uniq[1].score) / best.score + 0.5) : 1;
  const agree = best.passes.size > 1 ? 1 : 0.8;
  // Alternatives: only readings seen the same way in at least two image versions, read clearly.
  const steady = uniq.slice(1).filter((c) => c.passes.size >= 2 && c.conf >= 0.75).slice(0, 3).map((c) => c.text);
  return { name: best.text, candidates: steady, strength, nameConfidence: Math.round(best.conf * margin * agree * 100) / 100, bbox: best.bbox };
}

// ── Checking OCR readings against known medication names ──
const normKey = (s: string) => s.toLowerCase().replace(/[\u064B-\u0652\u0640]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/[^\p{L}\p{N}]/gu, "");
type DictEntry = { name: string; kind: "brand" | "generic" | "ar"; key: string };
const DICT: DictEntry[] = [
  ...BRANDS.map((n) => ({ name: n.replace(/-/g, " "), kind: "brand" as const })),
  ...GENERICS.map((n) => ({ name: n, kind: "generic" as const })),
  ...ARABIC.map((n) => ({ name: n, kind: "ar" as const })),
].map((e) => ({ ...e, key: normKey(e.name) })).filter((e) => e.key.length >= 4);

function lev(a: string, b: string) {
  const m = a.length, n = b.length;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[n];
}

/**
 * Finds medication names in the OCR output. A reading counts only when it is spelled almost exactly
 * like a known name (≥ 80% similar; one or two misread letters) — it is never "completed" from a few letters.
 */
function matchKnownNames(lines: (OcrLine & { pass: number })[]) {
  type Hit = { e: DictEntry; sim: number; h: number; passes: Set<number>; bbox: OcrWord["bbox"] };
  const hits = new Map<string, Hit>();
  for (const l of lines) {
    const ws = l.words.filter((w) => w.confidence >= 15 && normKey(w.text).length >= 1);
    for (let i = 0; i < ws.length; i++) for (let k = 1; k <= 3 && i + k <= ws.length; k++) {
      const group = ws.slice(i, i + k);
      const key = normKey(group.map((w) => w.text).join(""));
      if (key.length < 4) continue;
      const h = group.reduce((s, w) => s + (w.bbox.y1 - w.bbox.y0), 0) / k;
      for (const e of DICT) {
        if (Math.abs(e.key.length - key.length) > 2) continue;
        const sim = 1 - lev(key, e.key) / Math.max(key.length, e.key.length);
        if (sim < (e.key.length >= 7 ? 0.78 : 0.8)) continue;
        const prev = hits.get(e.key);
        const bbox = { x0: Math.min(...group.map((w) => w.bbox.x0)), y0: Math.min(...group.map((w) => w.bbox.y0)), x1: Math.max(...group.map((w) => w.bbox.x1)), y1: Math.max(...group.map((w) => w.bbox.y1)) };
        if (!prev) hits.set(e.key, { e, sim, h, passes: new Set([l.pass]), bbox });
        else { prev.passes.add(l.pass); if (sim > prev.sim || (sim === prev.sim && h > prev.h)) Object.assign(prev, { sim, h, bbox }); }
      }
    }
  }
  // drop a shorter name contained in a longer match (e.g. "Diclofenac" inside "Diclofenac Potassium")
  const list = [...hits.values()].filter((x, _, all) => !all.some((y) => y !== x && y.e.key.length > x.e.key.length && y.e.key.includes(x.e.key) && y.sim >= 0.85));
  const rank = (x: Hit) => (x.e.kind === "brand" && x.sim >= 0.85 ? 2 : x.e.kind === "generic" ? 0 : 1) * 1000 + x.sim * 100 + Math.min(99, x.h / 4);
  list.sort((a, b) => rank(b) - rank(a));
  if (process.env.MEDVISION_DEBUG) console.log("   known", list.slice(0, 6).map((x) => `${x.e.name}:${x.sim.toFixed(2)}/${x.passes.size}`).join(" | "));
  return list;
}

/**
 * Hand-drawn tally marks: long, thin, roughly straight ink strokes that run parallel to each other.
 * Printed text (masked out using the OCR word boxes), box edges (too long) and barcodes (too many
 * regular lines) are rejected. Returns a count only when exactly one clean group of 1–3 strokes exists.
 */
export async function detectMarks(img: Buffer, textBoxes: { x0: number; y0: number; x1: number; y1: number }[] = []) {
  const meta = await sharp(img).metadata();
  const S = 600;
  const { data, info } = await sharp(img).resize({ width: S, height: S, fit: "inside" }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height, N = W * H, sc = W / (meta.width ?? W);
  const gray = new Float32Array(N), sat = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const r = data[i * 3], g = data[i * 3 + 1], b = data[i * 3 + 2];
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    gray[i] = 0.299 * r + 0.587 * g + 0.114 * b; sat[i] = mx ? (mx - mn) / mx : 0;
  }
  // local background = box blur (radius 12) via integral image
  const R = 12, ii = new Float64Array((W + 1) * (H + 1));
  for (let y = 0; y < H; y++) { let row = 0; for (let x = 0; x < W; x++) { row += gray[y * W + x]; ii[(y + 1) * (W + 1) + x + 1] = ii[y * (W + 1) + x + 1] + row; } }
  // Two ink masks: everything darker than its surroundings, and coloured ink only (pens are usually
  // blue/red/green and lighter than black print, so marks drawn over text separate cleanly there).
  const full = new Uint8Array(N), color = new Uint8Array(N);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const xa = Math.max(0, x - R), ya = Math.max(0, y - R), xb = Math.min(W, x + R + 1), yb = Math.min(H, y + R + 1);
    const bg = (ii[yb * (W + 1) + xb] - ii[ya * (W + 1) + xb] - ii[yb * (W + 1) + xa] + ii[ya * (W + 1) + xa]) / ((xb - xa) * (yb - ya));
    const i = y * W + x, d = bg - gray[i];
    full[i] = d > 45 || (d > 22 && sat[i] > 0.35) ? 1 : 0;
    const mx = Math.max(data[i * 3], data[i * 3 + 1], data[i * 3 + 2]);
    color[i] = d > 22 && sat[i] > 0.45 && mx > 90 ? 1 : 0;
  }
  const tb = textBoxes.map((b) => ({ x0: b.x0 * sc - 2, y0: b.y0 * sc - 2, x1: b.x1 * sc + 2, y1: b.y1 * sc + 2 }));
  const inText = (x: number, y: number) => tb.some((b) => x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1);
  const minDim = Math.min(W, H), maxDim = Math.max(W, H);
  type Stroke = { cx: number; cy: number; len: number; wid: number; ang: number; tilt: number };
  type Res = { count: number | null; confidence: number; status: "clear" | "unclear" | "none"; strokes: number; segs?: [number, number, number, number][] };

  const run = (mask: Uint8Array, skipText: boolean): Res => {
    const strokes: Stroke[] = [];
    const seen = new Uint8Array(N);
    for (let s = 0; s < N; s++) {
      if (!mask[s] || seen[s]) continue;
      const st = [s]; seen[s] = 1;
      let n = 0, sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0;
      while (st.length) {
        const i = st.pop()!; const x = i % W, y = (i / W) | 0;
        n++; sx += x; sy += y; sxx += x * x; syy += y * y; sxy += x * y;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
          const j = yy * W + xx; if (mask[j] && !seen[j]) { seen[j] = 1; st.push(j); }
        }
      }
      if (n < 25) continue;
      const mx = sx / n, my = sy / n, cxx = sxx / n - mx * mx, cyy = syy / n - my * my, cxy = sxy / n - mx * my;
      const tr = cxx + cyy, det = cxx * cyy - cxy * cxy, l1 = tr / 2 + Math.sqrt(Math.max(0, (tr * tr) / 4 - det));
      const len = Math.sqrt(12 * l1), wid = n / Math.max(1, len);
      const ang = Math.atan2(l1 - cxx, cxy || 1e-9); // direction of the major axis
      if (process.env.MEDVISION_DEBUG === "2" && len > 0.1 * minDim) console.log("   cand", skipText ? "full" : "color", Math.round(mx), Math.round(my), "len", len.toFixed(0), "wid", wid.toFixed(1), "ang", ((ang * 180) / Math.PI).toFixed(0), "W", W, "H", H);
      if (!(len >= 0.15 * minDim && len <= 0.6 * maxDim && len / wid >= 6 && wid <= 0.035 * minDim)) continue;
      // Pharmacist marks are upright or slanted ( | || ||| or a single slash ／ ); text lines, printed
      // rules and most swooshes run (nearly) horizontally, so those are skipped.
      const tilt = (Math.atan2(Math.abs(Math.sin(ang)), Math.abs(Math.cos(ang))) * 180) / Math.PI; // 0 = horizontal, 90 = upright
      if (tilt < 25) continue;
      const ux = Math.cos(ang), uy = Math.sin(ang);
      const ends = [-0.5, 0.5].map((t) => [mx + ux * len * t, my + uy * len * t]);
      const m = 0.07 * minDim;
      if (ends.some(([x, y]) => x < m || y < m || x > W - m || y > H - m)) continue; // edge / fold of the package or photo
      if (skipText) { let inside = 0; for (let k = 0; k <= 10; k++) if (inText(mx + ux * len * (k / 10 - 0.5), my + uy * len * (k / 10 - 0.5))) inside++; if (inside > 6) continue; }
      if (process.env.MEDVISION_DEBUG) console.log("   stroke", skipText ? "full" : "color", Math.round(mx), Math.round(my), len.toFixed(0), wid.toFixed(1), ((ang * 180) / Math.PI).toFixed(0));
      strokes.push({ cx: mx, cy: my, len, wid, ang, tilt });
    }
    if (!strokes.length) return { count: null, confidence: 0, status: "none", strokes: 0 };
    const parent = strokes.map((_, i) => i);
    const find = (i: number): number => (parent[i] === i ? i : (parent[i] = find(parent[i])));
    const angDiff = (a: number, b: number) => { const d = Math.abs(a - b) % Math.PI; return Math.min(d, Math.PI - d); };
    for (let i = 0; i < strokes.length; i++) for (let j = i + 1; j < strokes.length; j++) {
      const a = strokes[i], b = strokes[j];
      if (angDiff(a.ang, b.ang) > (22 * Math.PI) / 180) continue;
      const ratio = a.len / b.len; if (ratio < 0.45 || ratio > 2.2) continue;
      const ux = Math.cos(a.ang), uy = Math.sin(a.ang), dx = b.cx - a.cx, dy = b.cy - a.cy;
      const along = Math.abs(dx * ux + dy * uy), across = Math.abs(-dx * uy + dy * ux), L = Math.max(a.len, b.len);
      if (along < 0.6 * L && across < 1.4 * L) parent[find(i)] = find(j);
    }
    const groups = new Map<number, Stroke[]>();
    strokes.forEach((s, i) => { const r = find(i); groups.set(r, [...(groups.get(r) ?? []), s]); });
    // 5+ tightly packed parallel bars = a printed barcode, not hand marks
    const gs = [...groups.values()].filter((g) => g.length < 5);
    if (!gs.length) return { count: null, confidence: 0, status: "none", strokes: strokes.length };
    // Only single lines. Printed lines on a box are mostly upright edges and colour bands (thick, straight);
    // a pharmacist's single mark is a long, thin, slanted pen stroke ( ／ ). Accept exactly one such stroke.
    if (gs.every((g) => g.length === 1)) {
      const pen = gs.map((g) => g[0]).filter((t) => t.tilt >= 25 && t.len >= 0.2 * minDim && t.wid <= 0.008 * maxDim);
      if (process.env.MEDVISION_DEBUG) console.log("   single pen-like strokes:", pen.length);
      if (pen.length !== 1) return { count: null, confidence: pen.length > 1 ? 0.3 : 0, status: pen.length > 1 ? "unclear" : "none", strokes: strokes.length };
      const t = pen[0], ux = Math.cos(t.ang), uy = Math.sin(t.ang);
      const segs = [[(t.cx - ux * t.len / 2) / sc, (t.cy - uy * t.len / 2) / sc, (t.cx + ux * t.len / 2) / sc, (t.cy + uy * t.len / 2) / sc] as [number, number, number, number]];
      return { count: 1, confidence: 0.62, status: "clear", strokes: strokes.length, segs };
    }
    if (gs.filter((g) => g.length > 1).length !== 1 || gs.some((g) => g.length > 3)) return { count: null, confidence: 0.3, status: "unclear", strokes: strokes.length };
    gs.splice(0, gs.length, ...gs.filter((g) => g.length > 1));
    const g = gs[0];
    const lens = g.map((s) => s.len), meanLen = lens.reduce((a, b) => a + b, 0) / lens.length;
    const evenness = 1 - Math.min(1, Math.sqrt(lens.reduce((a, l) => a + (l - meanLen) ** 2, 0) / lens.length) / meanLen);
    // a lone line is the easiest to confuse with a fold or a printed rule, so it scores lower
    // A lone straight line is easily a printed rule, a fold or a background pattern, so it is never
    // treated as clear on its own — the patient is asked to confirm it.
    const confidence = Math.round(Math.min(0.85, g.length === 1 ? 0.45 : 0.62 + 0.2 * evenness) * 100) / 100;
    // segments in the original image's pixels, so callers can tell when marks cross the printed name
    const segs = g.map((s) => { const ux = Math.cos(s.ang), uy = Math.sin(s.ang); return [(s.cx - ux * s.len / 2) / sc, (s.cy - uy * s.len / 2) / sc, (s.cx + ux * s.len / 2) / sc, (s.cy + uy * s.len / 2) / sc] as [number, number, number, number]; });
    return { count: g.length, confidence, status: confidence >= MARKS_MIN_CONFIDENCE ? "clear" : "unclear", strokes: strokes.length, segs };
  };

  const byColor = run(color, false);
  const byInk = run(full, true);
  if (byColor.status === "clear") {
    // coloured pen found; if the all-ink pass saw a different number, drawing over print merged some strokes
    return byInk.status === "clear" && byInk.count !== byColor.count ? { ...byColor, confidence: Math.min(byColor.confidence, 0.7) } : byColor;
  }
  if (byColor.status === "unclear") return byColor;
  return byInk;
}

async function analyzeLocally(img: Buffer): Promise<AnalyzeResult> {
  const boxes = await findPackages(img);
  const items: MedDetection[] = [];
  const warnings: string[] = [];
  for (const box of boxes) {
    const crop = boxes.length === 1 && box[2] === 1 ? await sharp(img).resize({ width: 900, height: 900, fit: "inside", withoutEnlargement: true }).jpeg({ quality: 85 }).toBuffer() : await cropJpeg(img, box);
    // OCR on several enhanced versions: grey, inverted (light text on dark), and the blue channel
    // (makes yellow/orange lettering on blue boxes stand out). Readings found in more than one count more.
    const meta = await sharp(crop).metadata();
    const scale = Math.max(1, 1400 / (meta.width ?? 1400));
    const big = sharp(crop).resize({ width: Math.round((meta.width ?? 900) * scale) });
    const variants = [
      await big.clone().grayscale().normalise().sharpen().png().toBuffer(),
      await big.clone().grayscale().normalise().negate({ alpha: false }).sharpen().png().toBuffer(),
      await big.clone().extractChannel("blue").normalise().png().toBuffer(),
    ];
    const lines: (OcrLine & { pass: number })[] = [];
    for (const [pass, v] of variants.entries()) {
      try { (await ocr(v)).forEach((l) => lines.push({ ...l, pass })); } catch (e) { console.error("OCR failed:", (e as Error)?.message ?? e); if (!warnings.includes("ocr-failed")) warnings.push("ocr-failed"); }
    }
    const known = matchKnownNames(lines);
    let { bbox: nameBox, ...name } = nameFromOcr(lines);
    if (known.length) {
      // Prefer a brand name, then the printed generic name; other matches become alternatives.
      const top = known[0];
      const conf = Math.min(0.95, top.sim * (0.82 + 0.05 * Math.min(3, top.passes.size)));
      // alternatives: other verified names on the same box (e.g. the generic name, the Arabic name)
      const alt = known.slice(1).filter((k) => k.sim >= 0.9).map((k) => k.e.name);
      const seen = new Set([top.e.name.toLowerCase()]);
      name = { name: top.e.name, candidates: alt.filter((a) => !seen.has(a.toLowerCase()) && seen.add(a.toLowerCase())).slice(0, 3), strength: name.strength, nameConfidence: Math.round(conf * 100) / 100 };
      nameBox = top.bbox;
    } else if (name.name) {
      // Not a name we know: show the most prominent reading, flagged for checking; alternatives are
      // limited to readings that came out the same in several image versions (see nameFromOcr).
      name.nameConfidence = Math.min(name.nameConfidence, 0.45);
    }
    const textBoxes = lines.filter((l) => l.pass === 0).flatMap((l) => l.words).filter((w) => w.confidence >= 40 && !/^[|Il1!\/\\]+$/.test(w.text.trim())).map((w) => ({ x0: w.bbox.x0 / scale, y0: w.bbox.y0 / scale, x1: w.bbox.x1 / scale, y1: w.bbox.y1 / scale }));
    const marks = await detectMarks(crop, textBoxes);
    // A pen line drawn across the printed name often cuts letters off the OCR reading — trust it less.
    if (nameBox && marks.segs?.length) {
      const ext = Math.max(20, (nameBox.x1 - nameBox.x0) * 1.2); // a cut-off word ends right where the pen crossed it
      const b = { x0: (nameBox.x0 - ext) / scale, y0: nameBox.y0 / scale - 4, x1: (nameBox.x1 + ext) / scale, y1: nameBox.y1 / scale + 4 };
      const crosses = marks.segs.some(([x0, y0, x1, y1]) => [0, 0.25, 0.5, 0.75, 1].some((t) => { const x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t; return x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1; }));
      if (crosses) name.nameConfidence = Math.round(name.nameConfidence * 0.55 * 100) / 100;
    }
    items.push({
      ...name,
      marks: marks.status === "clear" ? marks.count : null,
      marksConfidence: marks.count !== null ? marks.confidence : 0,
      marksStatus: marks.status,
      crop,
      box,
    });
  }
  return { engine: "local", items, warnings };
}
