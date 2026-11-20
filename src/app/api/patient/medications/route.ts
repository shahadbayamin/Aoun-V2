import crypto from "node:crypto";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { route } from "@/lib/api";
import { patientCtx } from "@/lib/portal-ctx";
import { audit } from "@/lib/audit";
import { storage } from "@/lib/storage";
import { badRequest } from "@/lib/errors";
import { sniffImage } from "@/lib/image-sniff";

/**
 * "هل تأخذ أدوية؟" — the patient answers yes / no and lists each medicine in one of two ways:
 *   1) by name, or by category when the name is unknown (e.g. "أدوية الضغط");
 *   2) by attaching a photo of the medicine box (camera or gallery).
 * Accepts JSON (no photos) or multipart: field "data" = JSON, files "photo_<i>" for item i.
 */
const Item = z.object({
  name: z.string().trim().max(120).optional(),
  category: z.string().trim().max(80).optional(),
  frequency: z.string().trim().max(120).optional(), // e.g. "مرتين في اليوم · صباحاً، مساءً" (optional)
  photo: z.string().max(80).optional(), // "new" → file photo_<i>; "keep:<medicationId>" → keep the existing photo
});
const Body = z.object({ takes: z.boolean(), items: z.array(Item).max(30) });
const MAX_PHOTO = 10 * 1024 * 1024;

export const PUT = route(async (req) => {
  const { patient, actor } = await patientCtx();
  const isForm = (req.headers.get("content-type") ?? "").includes("multipart/form-data");
  let raw: unknown;
  let form: FormData | null = null;
  if (isForm) {
    if (Number(req.headers.get("content-length") || 0) > 31 * MAX_PHOTO) throw badRequest("الصور كبيرة جداً / Photos too large");
    form = await req.formData();
    try { raw = JSON.parse(String(form.get("data") ?? "{}")); } catch { throw badRequest("Invalid data"); }
  } else {
    raw = await req.json().catch(() => ({}));
  }
  const parsed = Body.safeParse(raw);
  if (!parsed.success) throw badRequest("Invalid medications data");
  const b = parsed.data;

  const existing = await prisma.medication.findMany({ where: { patientId: patient.id } });
  const items: { name: string | null; category: string | null; frequency: string | null; photoKey: string | null; photoMime: string | null; photoHash: string | null }[] = [];
  const newKeys: string[] = [];
  if (b.takes) {
    for (const [i, it] of b.items.entries()) {
      let photoKey: string | null = null, photoMime: string | null = null, photoHash: string | null = null;
      if (it.photo === "new" && form) {
        const f = form.get(`photo_${i}`);
        if (f instanceof File && f.size > 0) {
          if (f.size > MAX_PHOTO) throw badRequest("حجم الصورة كبير (الحد 10 ميجا) / Photo too large (max 10 MB)");
          const buf = Buffer.from(await f.arrayBuffer());
          const mime = sniffImage(buf);
          if (!mime) throw badRequest("ارفع صورة (JPG أو PNG) / Upload a photo (JPG or PNG)");
          photoKey = `patients/${patient.id}/medications/${crypto.randomUUID()}`;
          await storage.put(photoKey, buf);
          newKeys.push(photoKey);
          photoMime = mime;
          photoHash = crypto.createHash("sha256").update(buf).digest("hex");
        }
      } else if (it.photo?.startsWith("keep:")) {
        const old = existing.find((m) => m.id === it.photo!.slice(5) && m.photoKey);
        if (old) { photoKey = old.photoKey; photoMime = old.photoMime; photoHash = old.photoHash; }
      }
      const name = it.name || null, category = it.category || null;
      if (name || category || photoKey) items.push({ name, category, frequency: it.frequency || null, photoKey, photoMime, photoHash });
    }
    if (items.length === 0) throw badRequest("أضف دواءً واحداً على الأقل (الاسم أو الفئة أو صورة) / Add at least one medicine (name, category or photo)");
  }

  await prisma.$transaction([
    prisma.medicalProfile.upsert({ where: { patientId: patient.id }, create: { patientId: patient.id, takesMedications: b.takes }, update: { takesMedications: b.takes } }),
    prisma.medication.deleteMany({ where: { patientId: patient.id } }),
    prisma.medication.createMany({ data: items.map((i) => ({ patientId: patient.id, ...i, source: "SELF_REPORTED" as const })) }),
  ]);
  // Remove photos that are no longer used
  const kept = new Set(items.map((i) => i.photoKey).filter(Boolean));
  for (const m of existing) if (m.photoKey && !kept.has(m.photoKey)) await storage.remove(m.photoKey).catch(() => {});

  await audit({ actor, action: "PATIENT_MEDICATIONS_UPDATED", patientId: patient.id, details: { takes: b.takes, count: items.length, photos: items.filter((i) => i.photoKey).length } });
  return { ok: true };
});
