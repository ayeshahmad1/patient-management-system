// Reusable patient fields, shared by the Register and Edit screens.
// Controlled: parent owns `value` (see EMPTY_PATIENT) and gets updates via
// onChange. No Gender field — the clinic serves female patients only.
export default function PatientForm({ value, onChange, autoFocus = true }) {
  const set = (field, v) => onChange({ ...value, [field]: v });

  return (
    <>
      <label className="field">
        <span>Name *</span>
        <input
          type="text"
          value={value.fullName}
          onChange={(e) => set("fullName", e.target.value)}
          autoFocus={autoFocus}
          required
        />
      </label>

      <div className="field-row">
        <label className="field">
          <span>Age *</span>
          <input
            type="number"
            min="0"
            max="120"
            step="1"
            inputMode="numeric"
            value={value.age}
            onChange={(e) => set("age", e.target.value)}
            required
          />
        </label>
        <label className="field">
          <span>Phone *</span>
          <input
            type="text"
            value={value.phone}
            onChange={(e) => set("phone", e.target.value)}
            placeholder="0300-1234567"
            required
          />
        </label>
      </div>

      <div className="field-row">
        <label className="field">
          <span>Husband's name</span>
          <input
            type="text"
            value={value.husbandName}
            onChange={(e) => set("husbandName", e.target.value)}
          />
        </label>
        <label className="field">
          <span>CNIC</span>
          <input
            type="text"
            value={value.cnic}
            onChange={(e) => set("cnic", e.target.value)}
            placeholder="12345-1234567-1"
          />
        </label>
      </div>

      <label className="field">
        <span>Address *</span>
        <textarea
          rows={2}
          value={value.address}
          onChange={(e) => set("address", e.target.value)}
          required
        />
      </label>
    </>
  );
}
