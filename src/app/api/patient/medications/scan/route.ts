import { route } from "@/lib/api";
import { patientCtx } from "@/lib/portal-ctx";
import { rateLimit } from "@/lib/rate-limit";
import { audit } from "@/lib/audit";
import { badRequest } from "@/lib/errors";
import { sniffImage } from "@/lib/image-sniff";
import { analyzeMedicationPhoto } from "@/lib/med-vision";

export const runtime = "nodejs";
export const maxDuration = 60;
const MAX = 12 * 1024 * 1024;

/**
 * Batch scanner, step 1: reads ONE photo (which may show several packages) and returns what it found.
 * Nothing is saved here — the patient reviews and confirms everything first (see ../batch).
 */
export const POST = route(async (req) => {
  const { patient, actor } = await patientCtx();
  rateLimit(`med-scan:${patient.id}`, 60, 60_000);
  if (Number(req.headers.get("content-length") || 0) > MAX + 64 * 1024) throw badRequest("الصورة كبيرة جداً / Photo too large");
  const form = await req.formData();
  const f = form.get("image");
  if (!(f instanceof File) || f.size === 0) throw badRequest("أرفق صورة / Attach a photo");
  if (f.size > MAX) throw badRequest("حجم الصورة كبير (الحد 12 ميجا) / Photo too large (max 12 MB)");
  const buf = Buffer.from(await f.arrayBuffer());
  if (!sniffImage(buf)) throw badRequest("ارفع صورة (JPG أو PNG) / Upload a photo (JPG or PNG)");
  let r;
  try { r = await analyzeMedicationPhoto(buf); } catch (e) {
    console.error("medication scan failed:", (e as Error)?.message ?? e);
    throw badRequest("تعذّرت قراءة الصورة، جرّب صورة أوضح / Could not read this photo — try a clearer one");
  }
  await audit({ actor, action: "PATIENT_MEDICATION_SCAN", patientId: patient.id, details: { engine: r.engine, found: r.items.length } });
  return {
    engine: r.engine,
    warnings: r.warnings,
    items: r.items.map((it) => ({
      name: it.name, candidates: it.candidates, strength: it.strength,
      nameConfidence: it.nameConfidence, marks: it.marks, marksConfidence: it.marksConfidence, marksStatus: it.marksStatus,
      image: `data:image/jpeg;base64,${it.crop.toString("base64")}`,
    })),
  };
});
