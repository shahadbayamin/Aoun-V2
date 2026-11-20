import crypto from "node:crypto";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { route } from "@/lib/api";
import { patientCtx } from "@/lib/portal-ctx";
import { rateLimit } from "@/lib/rate-limit";
import { audit } from "@/lib/audit";
import { storage } from "@/lib/storage";
import { badRequest } from "@/lib/errors";
import { sniffImage } from "@/lib/image-sniff";

/**
 * Batch scanner, step 2: saves the medicines the patient reviewed and confirmed — each one as its own
 * Medication record with its photo. Adds to the existing list (never replaces it).
 *
 * Duplicates are prevented three ways:
 *   • the same scan session (batchId) is saved at most once, even if "save" is pressed twice;
 *   • a photo already in the patient's card (same SHA-256) is skipped;
 *   • a medicine with the same name and frequency as one already saved is skipped.
 * Multipart: "data" = JSON, files "photo_<i>" for item i.
 */
const Item = z.object({
  name: z.string().trim().min(1).max(120),
  frequency: z.string().trim().max(120).optional(),
});
const Body = z.object({
  batchId: z.string().uuid(),
  confirmed: z.literal(true), // the patient ticked "I checked these against the prescription / pharmacy label"
  items: z.array(Item).min(1).max(30),
});
const MAX_PHOTO = 10 * 1024 * 1024;
const norm = (s: string | null | undefined) => (s ?? "").toLowerCase().replace(/\s+/g, " ").trim();

export const POST = route(async (req) => {
  const { patient, actor } = await patientCtx();
  rateLimit(`med-batch:${patient.id}`, 20, 60_000);
  if (Number(req.headers.get("content-length") || 0) > 31 * MAX_PHOTO) throw badRequest("الصور كبيرة جداً / Photos too large");
  const form = await req.formData();
  let raw: unknown;
  try { raw = JSON.parse(String(form.get("data") ?? "{}")); } catch { throw badRequest("Invalid data"); }
  const parsed = Body.safeParse(raw);
  if (!parsed.success) throw badRequest("أكّد مراجعة الأدوية واكتب اسم كل دواء / Confirm the review and give every medicine a name");
  const b = parsed.data;

  // Read and check the photos before touching the database.
  const photos: ({ buf: Buffer; mime: string; hash: string } | null)[] = [];
  for (let i = 0; i < b.items.length; i++) {
    const f = form.get(`photo_${i}`);
    if (!(f instanceof File) || f.size === 0) { photos.push(null); continue; }
    if (f.size > MAX_PHOTO) throw badRequest("حجم الصورة كبير (الحد 10 ميجا) / Photo too large (max 10 MB)");
    const buf = Buffer.from(await f.arrayBuffer());
    const mime = sniffImage(buf);
    if (!mime) throw badRequest("ارفع صورة (JPG أو PNG) / Upload a photo (JPG or PNG)");
    photos.push({ buf, mime, hash: crypto.createHash("sha256").update(buf).digest("hex") });
  }

  const newKeys: string[] = [];
  try {
    const result = await prisma.$transaction(async (tx) => {
      // One save per scan session, even with simultaneous double clicks.
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`medbatch:${patient.id}:${b.batchId}`}))`;
      const already = await tx.medication.count({ where: { patientId: patient.id, scanBatchId: b.batchId } });
      if (already) return { saved: [] as string[], skipped: [] as { name: string; reason: string }[], replay: true };
      const existing = await tx.medication.findMany({ where: { patientId: patient.id }, select: { name: true, frequency: true, photoHash: true } });
      const seenHash = new Set(existing.map((m) => m.photoHash).filter(Boolean) as string[]);
      const seenName = new Set(existing.map((m) => `${norm(m.name)}|${norm(m.frequency)}`));
      const saved: string[] = [];
      const skipped: { name: string; reason: string }[] = [];
      for (const [i, it] of b.items.entries()) {
        const p = photos[i];
        const key = `${norm(it.name)}|${norm(it.frequency)}`;
        if (p && seenHash.has(p.hash)) { skipped.push({ name: it.name, reason: "same-photo" }); continue; }
        if (seenName.has(key)) { skipped.push({ name: it.name, reason: "same-medicine" }); continue; }
        let photoKey: string | null = null;
        if (p) {
          photoKey = `patients/${patient.id}/medications/${crypto.randomUUID()}`;
          await storage.put(photoKey, p.buf);
          newKeys.push(photoKey);
          seenHash.add(p.hash);
        }
        seenName.add(key);
        const m = await tx.medication.create({
          data: { patientId: patient.id, name: it.name, frequency: it.frequency || null, photoKey, photoMime: p?.mime ?? null, photoHash: p?.hash ?? null, scanBatchId: b.batchId, source: "SELF_REPORTED" },
        });
        saved.push(m.id);
      }
      if (saved.length) await tx.medicalProfile.upsert({ where: { patientId: patient.id }, create: { patientId: patient.id, takesMedications: true }, update: { takesMedications: true } });
      return { saved, skipped, replay: false };
    });
    await audit({ actor, action: "PATIENT_MEDICATIONS_SCANNED", patientId: patient.id, details: { batchId: b.batchId, saved: result.saved.length, skipped: result.skipped.length, replay: result.replay } });
    return { ok: true, saved: result.saved.length, skipped: result.skipped, replay: result.replay };
  } catch (e) {
    for (const k of newKeys) await storage.remove(k).catch(() => {});
    throw e;
  }
});
