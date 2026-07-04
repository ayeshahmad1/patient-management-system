// Doctor management: list, create, edit, and activate/deactivate.
// We never hard-delete a doctor (past visits reference them); instead we flip
// `active` to false so they drop out of the token-issuing list.
import prisma from "../lib/prisma.js";

function clean(value) {
  if (value == null) return null;
  const t = String(value).trim();
  return t === "" ? null : t;
}

// GET /api/doctors           -> all doctors (for the management screen)
// GET /api/doctors?active=1  -> only active doctors (for issuing tokens)
export async function listDoctors(req, res) {
  const activeOnly = req.query.active === "1" || req.query.active === "true";
  const doctors = await prisma.doctor.findMany({
    where: activeOnly ? { active: true } : undefined,
    orderBy: { name: "asc" },
  });
  res.json({ doctors });
}

export async function createDoctor(req, res) {
  const name = clean(req.body?.name);
  const specialty = clean(req.body?.specialty);
  if (!name) {
    return res.status(400).json({ error: "Doctor name is required." });
  }
  const doctor = await prisma.doctor.create({ data: { name, specialty } });
  res.status(201).json({ doctor });
}

// Update any of name / specialty / active. Only the fields that were sent get
// changed, so this handles both "edit details" and "toggle active".
export async function updateDoctor(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    return res.status(400).json({ error: "Invalid doctor id." });
  }

  const data = {};
  if (req.body?.name !== undefined) {
    const name = clean(req.body.name);
    if (!name) {
      return res.status(400).json({ error: "Doctor name cannot be empty." });
    }
    data.name = name;
  }
  if (req.body?.specialty !== undefined) {
    data.specialty = clean(req.body.specialty);
  }
  if (req.body?.active !== undefined) {
    data.active = Boolean(req.body.active);
  }

  try {
    const doctor = await prisma.doctor.update({ where: { id }, data });
    res.json({ doctor });
  } catch (err) {
    if (err.code === "P2025") {
      return res.status(404).json({ error: "Doctor not found." });
    }
    console.error("updateDoctor failed:", err);
    return res.status(500).json({ error: "Could not update doctor." });
  }
}
