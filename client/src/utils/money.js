// Format a number as "Rs 1,234" with thousands separators. One place for this
// so every screen shows money the same way.
export function formatRs(amount) {
  const n = Number(amount) || 0;
  return `Rs ${n.toLocaleString()}`;
}
