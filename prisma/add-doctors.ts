import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { addHospitalDoctors, DOCTOR_PASSWORD, doctorEmail } from "../src/lib/demo/doctors-ksa";
import { cityAr } from "../src/lib/cities";

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });

addHospitalDoctors(prisma)
  .then(async (made) => {
    console.log(`  ✓ hospital doctors: ${made.length} added`);
    // Full list of doctor sign-ins (one per hospital), saved next to the app.
    const rows = await prisma.professionalAffiliation.findMany({
      where: { status: "ACTIVE", hospital: { isActive: true } },
      select: { hospital: { select: { code: true, nameAr: true, city: true } }, professional: { select: { fullNameAr: true, user: { select: { email: true } } } } },
      orderBy: { hospital: { nameAr: "asc" } },
    });
    const esc = (v: string) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const csv = ["المستشفى,المدينة,الطبيب,البريد الإلكتروني,كلمة المرور"]
      .concat(rows.map((r) => [r.hospital.nameAr, cityAr(r.hospital.city), r.professional.fullNameAr, r.professional.user.email ?? "", r.professional.user.email === doctorEmail(r.hospital.code) ? DOCTOR_PASSWORD : "(كما هي)"].map(esc).join(",")))
      .join("\n");
    fs.writeFileSync(path.join(process.cwd(), "حسابات الأطباء.csv"), "﻿" + csv + "\n");
  })
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
