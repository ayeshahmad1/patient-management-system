// Shared billing helpers for the create + edit screens, so the same rules and
// shapes live in exactly one place.
//
// The editor keeps billing as an object: { [serviceId]: amountString }. A
// service is "selected" only while it has an entry here.

// Build the editor object from a visit's saved charges (for edit mode).
export function chargesFromVisit(visit) {
  const obj = {};
  for (const c of visit?.charges ?? []) obj[c.serviceId] = String(c.amount);
  return obj;
}

// Client-side validation (the server validates authoritatively too). Services
// are optional; but any SELECTED service must have a valid, non-negative
// amount. Returns an error string, or "" when valid.
export function validateCharges(charges, services) {
  for (const [id, amount] of Object.entries(charges)) {
    if (amount === "" || amount == null) {
      const svc = services.find((s) => s.id === Number(id));
      return `Enter an amount for ${svc ? svc.name : "the selected service"}.`;
    }
    const n = Number(amount);
    if (!Number.isFinite(n)) return "Amounts must be valid numbers.";
    if (n < 0) return "Amounts cannot be negative.";
  }
  return "";
}

// Convert the editor object into the API payload array.
export function chargesToPayload(charges) {
  return Object.entries(charges).map(([id, amount]) => ({
    serviceId: Number(id),
    amount: Number(amount),
  }));
}

// Running total of the editor object (blank/invalid amounts count as 0).
export function chargesTotal(charges) {
  return Object.values(charges).reduce((sum, v) => sum + (Number(v) || 0), 0);
}
