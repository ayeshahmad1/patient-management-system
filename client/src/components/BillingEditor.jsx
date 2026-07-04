// Reusable billing editor: a checklist of services, each with an amount input,
// plus a live total. Used by both the Issue Token page and the Edit Billing
// page so the UI and behavior stay identical.
//
// Controlled component:
//   services  - list of { id, name }
//   charges   - object { [serviceId]: amountString }
//   onChange  - called with the next charges object
import { formatRs } from "../utils/money";
import { chargesTotal } from "../utils/billing";

export default function BillingEditor({ services, charges, onChange }) {
  function toggle(id) {
    const next = { ...charges };
    if (id in next) delete next[id];
    else next[id] = "";
    onChange(next);
  }

  function setAmount(id, value) {
    onChange({ ...charges, [id]: value });
  }

  return (
    <>
      <div className="service-list">
        {services.map((s) => {
          const selected = s.id in charges;
          return (
            <div
              key={s.id}
              className={`service-row ${selected ? "service-row-on" : ""}`}
            >
              <label className="service-check">
                <input
                  type="checkbox"
                  checked={selected}
                  onChange={() => toggle(s.id)}
                />
                <span>{s.name}</span>
              </label>
              <div className="service-amount">
                <span className="rs-prefix">Rs</span>
                <input
                  type="number"
                  min="0"
                  step="1"
                  inputMode="numeric"
                  placeholder="0"
                  disabled={!selected}
                  value={selected ? charges[s.id] : ""}
                  onChange={(e) => setAmount(s.id, e.target.value)}
                />
              </div>
            </div>
          );
        })}
      </div>

      <div className="bill-total">
        <span>Total</span>
        <strong>{formatRs(chargesTotal(charges))}</strong>
      </div>
    </>
  );
}
