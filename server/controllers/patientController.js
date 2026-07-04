// Patient registration, lookup, and editing.
import prisma from "../lib/prisma.js";

// "  " or "" becomes null; otherwise trimmed text. Storing null (not "") for
// optional fields matters: Postgres allows many NULLs in a unique column, so
// several patients can have "no CNIC", but never the SAME CNIC twice.
function clean(value) {
  if (value == null) return null;
  const t = String(value).trim();
  return t === "" ? null : t;
}

// Reduce a value to just its digits, so "12345-1234567-1" and "1234512345671"
// are treated as the SAME identity (prevents duplicate/ambiguous records).
function digitsOnly(value) {
  if (!value) return null;
  const d = String(value).replace(/\D/g, "");
  return d === "" ? null : d;
}

// Validate + normalize the patient fields shared by create and update.
// Required: fullName, age, phone, address. Optional: husbandName, cnic.
// Returns { data } on success, or { error } with a friendly message.
function normalizePatientInput(body) {
  const fullName = clean(body.fullName);
  if (!fullName) return { error: "Name is required." };

  const ageRaw = body.age;
  if (ageRaw === "" || ageRaw == null) return { error: "Age is required." };
  const age = Number(ageRaw);
  if (!Number.isInteger(age) || age < 0 || age > 120) {
    return { error: "Age must be a whole number between 0 and 120." };
  }

  const phoneRaw = clean(body.phone);
  if (!phoneRaw) return { error: "Phone number is required." };
  const phone = digitsOnly(phoneRaw);
  if (phone.length < 7 || phone.length > 15) {
    return { error: "Phone number must be 7 to 15 digits." };
  }

  const address = clean(body.address);
  if (!address) return { error: "Address is required." };

  const cnicRaw = clean(body.cnic);
  const cnic = digitsOnly(cnicRaw);
  if (cnicRaw && cnic.length !== 13) {
    return { error: "CNIC must be 13 digits (e.g. 12345-1234567-1)." };
  }

  const husbandName = clean(body.husbandName);

  return { data: { fullName, age, husbandName, cnic, phone, address } };
}

// Build a clear "already exists" message naming which field matched.
function duplicateMessage(existing, cnic, phone) {
  const matched = [];
  if (cnic && existing.cnic === cnic) matched.push("CNIC");
  if (phone && existing.phone === phone) matched.push("phone number");
  const field = matched.join(" and ") || "CNIC/phone";
  return `A patient with this ${field} is already registered: ${existing.fullName}.`;
}

// Find an existing patient with the same cnic/phone. `excludeId` skips the
// patient being edited (so updating a patient doesn't clash with itself).
function findDuplicate(cnic, phone, excludeId) {
  const or = [cnic ? { cnic } : null, phone ? { phone } : null].filter(Boolean);
  if (or.length === 0) return Promise.resolve(null);
  return prisma.patient.findFirst({
    where: excludeId ? { id: { not: excludeId }, OR: or } : { OR: or },
  });
}

// Fetch one patient by their permanent id (used by issue-token / edit screens).
export async function getPatient(req, res) {
  const patient = await prisma.patient.findUnique({
    where: { id: req.params.id },
  });
  if (!patient) {
    return res.status(404).json({ error: "Patient not found." });
  }
  res.json({ patient });
}

// Search by name, CNIC, or phone from a single box.
// - Letters  -> case-insensitive name match.
// - Digits   -> match against normalized CNIC/phone (dashes/spaces ignored).
// Returns up to 25 matches; the UI shows CNIC/phone/age so staff can pick the
// right person when a name is shared by several patients.
export async function searchPatients(req, res) {
  const q = (req.query.search ?? "").toString().trim();
  if (!q) {
    return res
      .status(400)
      .json({ error: "Please type a name, CNIC, or phone to search." });
  }

  const digits = q.replace(/\D/g, "");
  const or = [{ fullName: { contains: q, mode: "insensitive" } }];
  if (digits.length >= 3) {
    or.push({ cnic: { contains: digits } });
    or.push({ phone: { contains: digits } });
  }

  const patients = await prisma.patient.findMany({
    where: { OR: or },
    orderBy: { fullName: "asc" },
    take: 25,
  });

  res.json({ patients });
}

export async function createPatient(req, res) {
  const { data, error } = normalizePatientInput(req.body ?? {});
  if (error) return res.status(400).json({ error });

  const { cnic, phone } = data;

  // Friendly pre-check: if this CNIC/phone already exists, return the existing
  // patient so staff can use it instead of creating a duplicate.
  const existing = await findDuplicate(cnic, phone);
  if (existing) {
    return res.status(409).json({
      error: duplicateMessage(existing, cnic, phone),
      existingPatient: existing,
    });
  }

  try {
    const patient = await prisma.patient.create({ data });
    return res.status(201).json({ patient });
  } catch (err) {
    // Safety net for a race: two people registering the same CNIC/phone at the
    // same moment. The DB unique constraint rejects the loser (P2002).
    if (err.code === "P2002") {
      const dup = await findDuplicate(cnic, phone);
      return res.status(409).json({
        error: dup
          ? duplicateMessage(dup, cnic, phone)
          : "That CNIC or phone number is already registered.",
        existingPatient: dup ?? undefined,
      });
    }
    console.error("createPatient failed:", err);
    return res
      .status(500)
      .json({ error: "Could not register patient. Please try again." });
  }
}

// Update an existing patient's details (e.g. to add/edit Husband's Name).
export async function updatePatient(req, res) {
  const id = req.params.id;
  const existingPatient = await prisma.patient.findUnique({ where: { id } });
  if (!existingPatient) {
    return res.status(404).json({ error: "Patient not found." });
  }

  const { data, error } = normalizePatientInput(req.body ?? {});
  if (error) return res.status(400).json({ error });

  const { cnic, phone } = data;

  // A different patient must not already own this CNIC/phone.
  const dup = await findDuplicate(cnic, phone, id);
  if (dup) {
    return res.status(409).json({
      error: duplicateMessage(dup, cnic, phone),
      existingPatient: dup,
    });
  }

  try {
    const patient = await prisma.patient.update({ where: { id }, data });
    return res.json({ patient });
  } catch (err) {
    if (err.code === "P2002") {
      const clash = await findDuplicate(cnic, phone, id);
      return res.status(409).json({
        error: clash
          ? duplicateMessage(clash, cnic, phone)
          : "That CNIC or phone number is already registered.",
        existingPatient: clash ?? undefined,
      });
    }
    console.error("updatePatient failed:", err);
    return res
      .status(500)
      .json({ error: "Could not update patient. Please try again." });
  }
}
