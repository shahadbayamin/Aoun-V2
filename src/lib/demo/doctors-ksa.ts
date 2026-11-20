import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import type { PrismaClient } from "@prisma/client";

export const DOCTOR_PASSWORD = "Aoun@2026";

// [Arabic, English, email name] — men and women alternate.
const FIRST = [
  ["فهد", "Fahad", "fahad"], ["نورة", "Noura", "noura"], ["عبدالله", "Abdullah", "abdullah"], ["سارة", "Sarah", "sarah"],
  ["محمد", "Mohammed", "mohammed"], ["ريم", "Reem", "reem"], ["فيصل", "Faisal", "faisal"], ["لمى", "Lama", "lama"],
  ["خالد", "Khalid", "khalid"], ["هيا", "Haya", "haya"], ["سلطان", "Sultan", "sultan"], ["جود", "Joud", "joud"],
  ["تركي", "Turki", "turki"], ["دانة", "Dana", "dana"], ["ناصر", "Nasser", "nasser"], ["رهف", "Rahaf", "rahaf"],
  ["عمر", "Omar", "omar"], ["مها", "Maha", "maha"], ["يوسف", "Yousef", "yousef"], ["أسماء", "Asma", "asma"],
  ["سعود", "Saud", "saud"], ["العنود", "Alanoud", "alanoud"], ["بندر", "Bandar", "bandar"], ["شهد", "Shahad", "shahad"],
  ["ماجد", "Majed", "majed"], ["لينا", "Lina", "lina"], ["عبدالرحمن", "Abdulrahman", "abdulrahman"], ["أمل", "Amal", "amal"],
  ["راكان", "Rakan", "rakan"], ["غادة", "Ghada", "ghada"], ["مشعل", "Mishal", "mishal"], ["أروى", "Arwa", "arwa"],
  ["نايف", "Naif", "naif"], ["منيرة", "Munira", "munira"], ["زياد", "Ziyad", "ziyad"], ["وعد", "Waad", "waad"],
  ["أحمد", "Ahmed", "ahmed"], ["رغد", "Raghad", "raghad"], ["إبراهيم", "Ibrahim", "ibrahim"], ["ديما", "Dima", "dima"],
  ["حمد", "Hamad", "hamad"], ["بشاير", "Bashayer", "bashayer"], ["مازن", "Mazen", "mazen"], ["هند", "Hind", "hind"],
  ["عادل", "Adel", "adel"], ["ليان", "Layan", "layan"], ["طلال", "Talal", "talal"], ["نوف", "Nouf", "nouf"],
];
const LAST = [
  ["الشهري", "Al-Shehri"], ["القحطاني", "Al-Qahtani"], ["العتيبي", "Al-Otaibi"], ["الغامدي", "Al-Ghamdi"], ["الزهراني", "Al-Zahrani"],
  ["الدوسري", "Al-Dosari"], ["الحربي", "Al-Harbi"], ["المطيري", "Al-Mutairi"], ["الشمري", "Al-Shammari"], ["العنزي", "Al-Anazi"],
  ["السبيعي", "Al-Subaie"], ["البلوي", "Al-Balawi"], ["الجهني", "Al-Juhani"], ["المالكي", "Al-Malki"], ["العمري", "Al-Omari"],
  ["الرشيدي", "Al-Rashidi"], ["اليامي", "Al-Yami"], ["الفيفي", "Al-Faifi"], ["الأحمدي", "Al-Ahmadi"], ["التميمي", "Al-Tamimi"],
];

/** Old address format (first version) — renamed automatically. */
const oldDoctorEmail = (code: string) => `dr.${code.toLowerCase()}@aoun.med`;

const seedOf = (code: string) => [...code].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

/** Mail domain for a hospital, like "alshifa.med": its short code, plus the city when two hospitals share it. */
const DOMAIN_NAMES: Record<string, string> = { "HOSP-C": "alnoor", "RUH-HABIB2": "habib-takhassusi" };
export function hospitalDomains(codes: string[]) {
  const short = (c: string) => (c.split("-").slice(1).join("-") || c).toLowerCase();
  const count = new Map<string, number>();
  for (const c of codes) count.set(short(c), (count.get(short(c)) ?? 0) + 1);
  return new Map(codes.map((c) => [c, DOMAIN_NAMES[c] ?? (count.get(short(c))! > 1 ? `${short(c)}-${c.split("-")[0].toLowerCase()}` : short(c))]));
}

export function doctorFor(code: string, domain: string) {
  const n = seedOf(code);
  const [fa, fe, fm] = FIRST[n % FIRST.length];
  const [la, le] = LAST[Math.floor(n / FIRST.length) % LAST.length];
  return { nameAr: `د. ${fa} ${la}`, nameEn: `Dr. ${fe} ${le}`, email: `${fm}@${domain}.med` };
}

/**
 * Gives every active hospital that has no doctor yet one doctor account (password Aoun@2026).
 * Returns the accounts it created.
 */
export async function addHospitalDoctors(prisma: PrismaClient) {
  const hospitals = await prisma.hospital.findMany({
    where: { isActive: true },
    orderBy: { code: "asc" },
    select: { id: true, code: true, nameAr: true, nameEn: true, city: true, affiliations: { where: { status: "ACTIVE" }, select: { id: true } } },
  });
  const hash = await bcrypt.hash(DOCTOR_PASSWORD, 10);
  const made: { hospitalAr: string; hospitalEn: string; city: string; nameAr: string; email: string }[] = [];
  const domains = hospitalDomains(hospitals.map((h) => h.code));
  for (const h of hospitals) {
    const { nameAr, nameEn, email } = doctorFor(h.code, domains.get(h.code)!);
    // Rename accounts made with the first address format.
    const old = await prisma.user.findUnique({ where: { email: oldDoctorEmail(h.code) }, select: { id: true } });
    if (old) {
      if (!(await prisma.user.findUnique({ where: { email }, select: { id: true } }))) {
        await prisma.user.update({
          where: { id: old.id },
          data: { email, displayName: nameAr, professional: { update: { fullNameAr: nameAr, fullNameEn: nameEn } } },
        });
        made.push({ hospitalAr: h.nameAr, hospitalEn: h.nameEn, city: h.city, nameAr, email });
      }
      continue;
    }
    if (h.affiliations.length) continue;
    if (await prisma.user.findUnique({ where: { email }, select: { id: true } })) continue;
    await prisma.user.create({
      data: {
        role: "DOCTOR", email, passwordHash: hash, displayName: nameAr,
        professional: {
          create: {
            fullNameAr: nameAr, fullNameEn: nameEn,
            licenseNumber: `SCFHS-AOUN-${h.code}-${crypto.randomInt(1000, 9999)}`,
            profession: "PHYSICIAN", specialty: "Emergency Medicine", licenseVerified: true, licenseVerifiedAt: new Date(),
            affiliations: { create: { hospitalId: h.id, department: "EMERGENCY", status: "ACTIVE", verifiedAt: new Date(), verifiedBy: "aoun" } },
          },
        },
      },
    });
    made.push({ hospitalAr: h.nameAr, hospitalEn: h.nameEn, city: h.city, nameAr, email });
  }
  return made;
}
