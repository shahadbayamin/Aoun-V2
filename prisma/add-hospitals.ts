import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { addKsaHospitals } from "../src/lib/demo/hospitals-ksa";

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });

addKsaHospitals(prisma)
  .then((n) => console.log(`  ✓ hospitals directory: ${n} added`))
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
