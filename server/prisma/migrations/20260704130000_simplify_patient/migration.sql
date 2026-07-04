-- Add the new patient fields (both nullable).
ALTER TABLE "Patient" ADD COLUMN "age" INTEGER;
ALTER TABLE "Patient" ADD COLUMN "husbandName" TEXT;

-- Preserve information: derive age (whole years) from any existing date of
-- birth before that column is removed.
UPDATE "Patient"
SET "age" = date_part('year', age("dob"))::int
WHERE "dob" IS NOT NULL;

-- The clinic only serves female patients, so gender is no longer used.
ALTER TABLE "Patient" DROP COLUMN "gender";

-- Date of birth is replaced by age.
ALTER TABLE "Patient" DROP COLUMN "dob";
