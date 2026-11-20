-- Batch medication scanner: which scan session saved a medicine, and a fingerprint of its photo
-- (both used to stop the same scan or photo from being saved twice).
ALTER TABLE "Medication" ADD COLUMN IF NOT EXISTS "scanBatchId" TEXT;
ALTER TABLE "Medication" ADD COLUMN IF NOT EXISTS "photoHash" TEXT;
CREATE INDEX IF NOT EXISTS "Medication_patientId_photoHash_idx" ON "Medication"("patientId", "photoHash");
CREATE INDEX IF NOT EXISTS "Medication_patientId_scanBatchId_idx" ON "Medication"("patientId", "scanBatchId");
