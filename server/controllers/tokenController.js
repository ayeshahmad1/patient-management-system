// Token issuing. The heart of this file is issueToken(), which generates the
// next per-doctor, per-day token number WITHOUT the read-then-write race that
// would let two patients get the same number.
import { Prisma } from "@prisma/client";
import prisma from "../lib/prisma.js";
import { normalizeCharges, shapeVisit } from "../lib/billing.js";
import { CLINIC_TZ, clinicTodayStr } from "../lib/clinicTime.js";

// Bill items to include so shapeVisit() can build the charges list + total.
const BILLING_INCLUDE = {
  patient: true,
  doctor: true,
  billItems: { include: { service: true } },
};

export async function issueToken(req, res) {
  const patientId = req.body?.patientId
    ? String(req.body.patientId).trim()
    : null;
  const doctorId = Number(req.body?.doctorId);

  if (!patientId) {
    return res.status(400).json({ error: "A patient must be selected." });
  }
  if (!Number.isInteger(doctorId)) {
    return res.status(400).json({ error: "A doctor must be selected." });
  }

  // Validate billing FIRST — the token is only issued once billing is valid,
  // and everything is saved together in one transaction below.
  const { charges, error: chargeError } = normalizeCharges(req.body?.charges);
  if (chargeError) {
    return res.status(400).json({ error: chargeError });
  }

  // Validate the doctor exists and is active, and the patient exists — this
  // gives friendly errors instead of a raw foreign-key failure.
  const doctor = await prisma.doctor.findUnique({ where: { id: doctorId } });
  if (!doctor || !doctor.active) {
    return res
      .status(400)
      .json({ error: "Please choose a doctor from the active list." });
  }
  const patient = await prisma.patient.findUnique({ where: { id: patientId } });
  if (!patient) {
    return res.status(404).json({ error: "Patient not found." });
  }

  // Confirm every charged service is a real, active service.
  const serviceIds = [...new Set(charges.map((c) => c.serviceId))];
  const services = await prisma.service.findMany({
    where: { id: { in: serviceIds }, active: true },
  });
  if (services.length !== serviceIds.length) {
    return res
      .status(400)
      .json({ error: "One or more selected services are not valid." });
  }

  // The bill-item insert is only added to the statement when services were
  // selected. With no services, a token is still issued (with no billing).
  const insCte = charges.length
    ? Prisma.sql`, ins AS (
        INSERT INTO "BillItem" ("visitId", "serviceId", "amount")
        SELECT v."id", c.service_id, c.amount
        FROM v CROSS JOIN (VALUES ${Prisma.join(
          charges.map((c) => Prisma.sql`(${c.serviceId}::int, ${c.amount}::numeric)`)
        )}) AS c(service_id, amount)
        RETURNING 1
      )`
    : Prisma.empty;
  // Referencing `ins` in the final query guarantees it runs (when present).
  const insGuard = charges.length
    ? Prisma.sql`WHERE (SELECT count(*) FROM ins) >= 0`
    : Prisma.empty;

  try {
    // EVERYTHING happens in ONE atomic SQL statement — no interactive
    // transaction — so the counter row is locked for only this single
    // statement (fast, even under heavy concurrency) yet the token, visit, and
    // any bill items are saved together or not at all:
    //   day    - the clinic-local date, from the DATABASE clock (so every
    //            computer/server agrees on the day, even at midnight)
    //   bumped - create/increment the day's counter; Postgres row-locks it, so
    //            concurrent requests can't collide or skip
    //   v      - insert the Visit with its token number and clinic day
    //   ins    - (only if services chosen) insert one BillItem per service
    const rows = await prisma.$queryRaw(Prisma.sql`
      WITH day AS (
        SELECT (now() AT TIME ZONE ${CLINIC_TZ})::date AS d
      ),
      bumped AS (
        INSERT INTO "DailyToken" ("doctorId", "visitDate", "lastToken")
        SELECT ${doctorId}, day.d, 1 FROM day
        ON CONFLICT ("doctorId", "visitDate")
        DO UPDATE SET "lastToken" = "DailyToken"."lastToken" + 1
        RETURNING "lastToken"
      ),
      v AS (
        INSERT INTO "Visit" ("patientId", "doctorId", "tokenNumber", "visitDay")
        SELECT ${patientId}, ${doctorId}, bumped."lastToken", day.d
        FROM bumped, day
        RETURNING "id", "tokenNumber", "visitDate", "status"
      )${insCte}
      SELECT v."id", v."tokenNumber", v."visitDate", v."status"
      FROM v
      ${insGuard}
    `);
    const created = rows[0];

    // Build the response from data we already have (no extra round-trip):
    // patient/doctor loaded above, service names from the validated services.
    const nameById = new Map(services.map((s) => [s.id, s.name]));
    const shapedCharges = charges.map((c) => ({
      serviceId: c.serviceId,
      serviceName: nameById.get(c.serviceId),
      amount: c.amount,
    }));
    const total = charges.reduce((sum, c) => sum + c.amount, 0);

    const visit = {
      id: created.id,
      tokenNumber: Number(created.tokenNumber),
      visitDate: created.visitDate,
      status: created.status,
      patient,
      doctor,
      charges: shapedCharges,
      total,
      // A receipt is only printable once at least one service is billed.
      printable: shapedCharges.length > 0,
    };

    res.status(201).json({ visit });
  } catch (err) {
    // The unique-index safety net fired (a token number was somehow reused for
    // this doctor/day). This should never happen with the atomic counter, but
    // if it did we ask the caller to simply retry.
    if (err.code === "P2002") {
      return res
        .status(409)
        .json({ error: "That token number was just taken. Please try again." });
    }
    console.error("issueToken failed:", err);
    res.status(500).json({ error: "Could not issue token. Please try again." });
  }
}

// GET /api/tokens/today            -> today's tokens (clinic day, from DB clock)
// GET /api/tokens/today?date=YYYY-MM-DD -> that day's tokens (for reprinting an
//                                          older token). Ordered by doctor then
//                                          token; the UI groups them by doctor.
export async function getTodayQueue(req, res) {
  const dateParam = String(req.query.date || "").trim();
  if (dateParam && !/^\d{4}-\d{2}-\d{2}$/.test(dateParam)) {
    return res.status(400).json({ error: "Provide a date as YYYY-MM-DD." });
  }
  const dayStr = dateParam || (await clinicTodayStr());

  const visits = await prisma.visit.findMany({
    where: { visitDay: new Date(dayStr) },
    include: BILLING_INCLUDE,
    orderBy: [{ doctorId: "asc" }, { tokenNumber: "asc" }],
  });
  // shapeVisit adds each visit's charges + computed total.
  res.json({ date: dayStr, visits: visits.map(shapeVisit) });
}

// PUT /api/tokens/:id/billing -> replace the billing of an EXISTING visit.
// The visit/token itself is untouched (no duplicate visit is created); only its
// bill items are swapped for the new set. The visit total is always recomputed
// from the items, so it stays correct automatically.
export async function updateBilling(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    return res.status(400).json({ error: "Invalid visit id." });
  }

  const { charges, error: chargeError } = normalizeCharges(req.body?.charges);
  if (chargeError) {
    return res.status(400).json({ error: chargeError });
  }

  const visit = await prisma.visit.findUnique({ where: { id } });
  if (!visit) {
    return res.status(404).json({ error: "Token not found." });
  }

  // If any services were provided, confirm they are real and active.
  if (charges.length) {
    const serviceIds = [...new Set(charges.map((c) => c.serviceId))];
    const services = await prisma.service.findMany({
      where: { id: { in: serviceIds }, active: true },
    });
    if (services.length !== serviceIds.length) {
      return res
        .status(400)
        .json({ error: "One or more selected services are not valid." });
    }
  }

  // Swap the bill items in one batched transaction: delete the old set, insert
  // the new one. Batched (not interactive) so it stays a single round-trip.
  const ops = [prisma.billItem.deleteMany({ where: { visitId: id } })];
  if (charges.length) {
    ops.push(
      prisma.billItem.createMany({
        data: charges.map((c) => ({
          visitId: id,
          serviceId: c.serviceId,
          amount: c.amount,
        })),
      })
    );
  }
  await prisma.$transaction(ops);

  const updated = await prisma.visit.findUnique({
    where: { id },
    include: BILLING_INCLUDE,
  });
  res.json({ visit: shapeVisit(updated) });
}

const ALLOWED_STATUS = ["waiting", "in-progress", "done"];

// PATCH /api/tokens/:id/status -> move a visit between waiting/in-progress/done.
export async function updateVisitStatus(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    return res.status(400).json({ error: "Invalid visit id." });
  }
  const status = String(req.body?.status || "");
  if (!ALLOWED_STATUS.includes(status)) {
    return res
      .status(400)
      .json({ error: "Status must be waiting, in-progress, or done." });
  }
  try {
    const visit = await prisma.visit.update({ where: { id }, data: { status } });
    res.json({ visit });
  } catch (err) {
    if (err.code === "P2025") {
      return res.status(404).json({ error: "Visit not found." });
    }
    console.error("updateVisitStatus failed:", err);
    return res.status(500).json({ error: "Could not update status." });
  }
}

// Fetch one visit (with patient + doctor) — used by the printable ticket page,
// so a ticket can be reopened/reprinted by its id.
export async function getVisit(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    return res.status(400).json({ error: "Invalid visit id." });
  }
  const visit = await prisma.visit.findUnique({
    where: { id },
    include: BILLING_INCLUDE,
  });
  if (!visit) {
    return res.status(404).json({ error: "Visit not found." });
  }
  res.json({ visit: shapeVisit(visit) });
}
