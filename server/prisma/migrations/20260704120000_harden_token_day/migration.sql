-- Add the clinic-local day this token belongs to. Nullable at first so the
-- existing rows are allowed, then backfilled and made NOT NULL below.
ALTER TABLE "Visit" ADD COLUMN "visitDay" DATE;

-- Backfill existing visits from their recorded instant, using the clinic
-- timezone. (One-time data migration; the STABLE timezone function is fine
-- here — it is only rejected inside index expressions.)
UPDATE "Visit" SET "visitDay" = ("visitDate" AT TIME ZONE 'Asia/Karachi')::date;

-- Every row now has a value, so enforce NOT NULL.
ALTER TABLE "Visit" ALTER COLUMN "visitDay" SET NOT NULL;

-- Speeds up clinic-day filtering used by the queue and revenue report.
CREATE INDEX "Visit_visitDay_idx" ON "Visit"("visitDay");

-- Safety-net unique constraint: the database itself forbids two visits sharing
-- the same token number for one doctor on one clinic-day.
CREATE UNIQUE INDEX "Visit_doctorId_visitDay_tokenNumber_key" ON "Visit"("doctorId", "visitDay", "tokenNumber");
