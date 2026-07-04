// Clinic-timezone helpers. The clinic's calendar day — used for token
// numbering, the queue, and revenue — is decided by the DATABASE, not by any
// app server's clock. That keeps every computer (and every backend instance)
// in perfect agreement about "what day it is", even at midnight.
import prisma from "./prisma.js";

// IANA timezone of the clinic. Override with the CLINIC_TZ env var if needed.
export const CLINIC_TZ = process.env.CLINIC_TZ || "Asia/Karachi";

// Today's clinic date as "YYYY-MM-DD", computed from the database's clock.
export async function clinicTodayStr() {
  const rows = await prisma.$queryRaw`
    SELECT to_char((now() AT TIME ZONE ${CLINIC_TZ})::date, 'YYYY-MM-DD') AS day
  `;
  return rows[0].day;
}
