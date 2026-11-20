import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import type { PrismaClient } from "@prisma/client";

export const DOCTOR_PASSWORD = "Aoun@2026";

const FIRST = [
  ["عبدالله", "Abdullah"], ["نورة", "Noura"], ["محمد", "Mohammed"], ["سارة", "Sarah"], ["فيصل", "Faisal"], ["ريم", "Reem"],
  ["خالد", "Khalid"], ["لمى", "Lama"], ["سلطان", "Sultan"], ["هيا", "Haya"], ["تركي", "Turki"], ["جود", "Joud"],
  ["ناصر", "Nasser"], ["دانة", "Dana"], ["عمر", "Omar"], ["رهف", "Rahaf"], ["يوسف", "Yousef"], ["مها", "Maha"],
  ["سعود", "Saud"], ["أسماء", "Asma"], ["بندر", "Bandar"], ["العنود", "Alanoud"], ["ماجد", "Majed"], ["شهد", "Shahad"],
];
const LAST = [
  ["الشهري", "Al-Shehri"], ["القحطاني", "Al-Qahtani"], ["العتيبي", "Al-Otaibi"], ["الغامدي", "Al-Ghamdi"], ["الزهراني", "Al-Zahrani"],
  ["الدوسري", "Al-Dosari"], ["الحربي", "Al-Harbi"], ["المطيري", "Al-Mutairi"], ["الشمري", "Al-Shammari"], ["العنزي", "Al-Anazi"],
  ["السبيعي", "Al-Subaie"], ["البلوي", "Al-Balawi"], ["الجهني", "Al-Juhani"], ["المالكي", "Al-Malki"], ["العمري", "Al-Omari"],
  ["الرشيدي", "Al-Rashidi"], ["اليامي", "Al-Yami"], ["الفيفي", "Al-Faifi"], ["الأحمدي", "Al-Ahmadi"], ["التميمي", "Al-Tamimi"],
];

export const doctorEmail = (code: string) => `dr.${code.toLowerCase()}@aoun.med`;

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
  let i = 0;
  for (const h of hospitals) {
    i++;
    if (h.affiliations.length) continue;
    const email = doctorEmail(h.code);
    if (await prisma.user.findUnique({ where: { email }, select: { id: true } })) continue;
    const [fa, fe] = FIRST[i % FIRST.length];
    const [la, le] = LAST[(i * 7) % LAST.length];
    const nameAr = `د. ${fa} ${la}`, nameEn = `Dr. ${fe} ${le}`;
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
