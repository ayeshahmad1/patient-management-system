// Displays one patient's key details. Reused for duplicate warnings, search
// results, and the issue-token screen. Pass an optional `footer` (e.g. buttons).
export default function PatientCard({ patient, footer }) {
  return (
    <div className="patient-card">
      <div className="patient-card-head">
        <span className="patient-name">{patient.fullName}</span>
        <span className="patient-id">ID: {patient.id}</span>
      </div>
      <dl className="patient-fields">
        <div>
          <dt>Age</dt>
          <dd>{patient.age ?? "—"}</dd>
        </div>
        <div>
          <dt>Phone</dt>
          <dd>{patient.phone || "—"}</dd>
        </div>
        <div>
          <dt>CNIC</dt>
          <dd>{patient.cnic || "—"}</dd>
        </div>
        <div>
          <dt>Husband's name</dt>
          <dd>{patient.husbandName || "—"}</dd>
        </div>
        <div>
          <dt>Address</dt>
          <dd>{patient.address || "—"}</dd>
        </div>
      </dl>
      {footer && <div className="patient-card-foot">{footer}</div>}
    </div>
  );
}
