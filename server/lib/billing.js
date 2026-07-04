// Shared billing helpers, kept in one place so the validation and shaping
// logic is never duplicated across controllers.

// Validate + clean the list of charges coming from the client.
// Returns { charges } on success, or { error } with a user-friendly message.
// Rules: services are OPTIONAL (an empty list is valid — a token can be issued
// with no services), but every entry that IS provided needs a service and a
// non-negative amount, empty rows are dropped, and no service is billed twice.
export function normalizeCharges(rawCharges) {
  // No billing at all is allowed (e.g. tokens created over the phone).
  if (rawCharges == null) {
    return { charges: [] };
  }
  if (!Array.isArray(rawCharges)) {
    return { error: "Billing information is invalid." };
  }

  // Drop entries that are completely empty (no service AND no amount).
  const entries = rawCharges.filter(
    (c) => c && (c.serviceId != null || (c.amount !== "" && c.amount != null))
  );

  const charges = [];
  for (const c of entries) {
    const serviceId = Number(c.serviceId);
    if (!Number.isInteger(serviceId)) {
      return { error: "Each charge must reference a valid service." };
    }
    if (c.amount === "" || c.amount == null) {
      return { error: "An amount is required for every selected service." };
    }
    const amount = Number(c.amount);
    if (!Number.isFinite(amount)) {
      return { error: "Amounts must be valid numbers." };
    }
    if (amount < 0) {
      return { error: "Amount cannot be negative." };
    }
    charges.push({ serviceId, amount });
  }

  const ids = charges.map((c) => c.serviceId);
  if (new Set(ids).size !== ids.length) {
    return { error: "The same service was selected more than once." };
  }

  return { charges };
}

// Turn a Prisma visit (with billItems -> service included) into a plain,
// JSON-safe object. The visit `total` is computed from the bill items every
// time — it is never stored — so it can't drift from the underlying charges.
// Decimal amounts are converted to numbers for the response.
export function shapeVisit(visit) {
  const charges = (visit.billItems ?? []).map((bi) => ({
    id: bi.id,
    serviceId: bi.serviceId,
    serviceName: bi.service?.name ?? null,
    amount: Number(bi.amount),
  }));
  const total = charges.reduce((sum, c) => sum + c.amount, 0);

  return {
    id: visit.id,
    tokenNumber: visit.tokenNumber,
    visitDate: visit.visitDate,
    status: visit.status,
    patient: visit.patient,
    doctor: visit.doctor,
    charges,
    total,
    // A receipt may only be printed once at least one service has been billed.
    printable: charges.length > 0,
  };
}
