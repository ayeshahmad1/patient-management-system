// Shared patient-form helpers, used by the register and edit screens so the
// fields and validation rules live in one place.

// Blank form (all values are strings for the inputs).
export const EMPTY_PATIENT = {
  fullName: "",
  age: "",
  phone: "",
  husbandName: "",
  cnic: "",
  address: "",
};

// Convert a patient record from the API into form values.
export function patientToForm(p) {
  return {
    fullName: p.fullName ?? "",
    age: p.age == null ? "" : String(p.age),
    phone: p.phone ?? "",
    husbandName: p.husbandName ?? "",
    cnic: p.cnic ?? "",
    address: p.address ?? "",
  };
}

// Client-side validation (the server validates authoritatively too).
// Required: name, age, phone, address. Optional: husband's name, CNIC.
export function validatePatient(v) {
  if (!v.fullName.trim()) return "Name is required.";
  if (v.age === "" || v.age == null) return "Age is required.";
  const age = Number(v.age);
  if (!Number.isInteger(age) || age < 0 || age > 120) {
    return "Age must be a whole number between 0 and 120.";
  }
  if (!v.phone.trim()) return "Phone number is required.";
  if (!v.address.trim()) return "Address is required.";
  return "";
}
