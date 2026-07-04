import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import PatientCard from "../components/PatientCard";
import BillingEditor from "../components/BillingEditor";
import { api } from "../api/client";
import { validateCharges, chargesToPayload } from "../utils/billing";

export default function IssueToken() {
  const { patientId } = useParams();
  const navigate = useNavigate();

  const [patient, setPatient] = useState(null);
  const [doctors, setDoctors] = useState([]);
  const [services, setServices] = useState([]);
  const [doctorId, setDoctorId] = useState("");

  // Billing selection: { [serviceId]: amountString }. Optional — a token can be
  // issued with none selected.
  const [charges, setCharges] = useState({});

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [issuing, setIssuing] = useState(false);

  useEffect(() => {
    async function load() {
      setLoading(true);
      setError("");
      try {
        const [p, d, s] = await Promise.all([
          api.get(`/api/patients/${patientId}`),
          api.get("/api/doctors?active=1"),
          api.get("/api/services"),
        ]);
        setPatient(p.patient);
        setDoctors(d.doctors);
        setServices(s.services);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [patientId]);

  async function generate() {
    setError("");
    if (!doctorId) {
      setError("Please choose a doctor first.");
      return;
    }
    // Services are optional; only validate the ones that were selected.
    const chargeError = validateCharges(charges, services);
    if (chargeError) {
      setError(chargeError);
      return;
    }

    setIssuing(true);
    try {
      const { visit } = await api.post("/api/tokens", {
        patientId,
        doctorId: Number(doctorId),
        charges: chargesToPayload(charges),
      });
      navigate(`/ticket/${visit.id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setIssuing(false);
    }
  }

  return (
    <>
      <Navbar />
      <main className="page">
        <h1 className="page-title">Issue Token</h1>

        {loading && <p className="centered-msg">Loading…</p>}
        {error && <p className="error-box">{error}</p>}

        {!loading && patient && (
          <>
            <p className="section-label">Patient</p>
            <PatientCard patient={patient} />

            <div className="card issue-panel">
              <label className="field">
                <span>Choose doctor *</span>
                <select
                  value={doctorId}
                  onChange={(e) => setDoctorId(e.target.value)}
                >
                  <option value="">— select an active doctor —</option>
                  {doctors.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                      {d.specialty ? ` — ${d.specialty}` : ""}
                    </option>
                  ))}
                </select>
              </label>
              {doctors.length === 0 && (
                <p className="disambig-hint">
                  No active doctors. Add one under <b>Doctors</b> first.
                </p>
              )}

              <p className="section-label" style={{ marginTop: "1rem" }}>
                Services &amp; charges <span className="optional-hint">(optional)</span>
              </p>
              <BillingEditor
                services={services}
                charges={charges}
                onChange={setCharges}
              />

              <div className="row-actions">
                <button
                  className="btn btn-primary auto-w"
                  onClick={generate}
                  disabled={issuing || doctors.length === 0}
                >
                  {issuing ? "Saving…" : "Generate token"}
                </button>
                <button
                  className="btn btn-secondary auto-w"
                  onClick={() => navigate("/search")}
                >
                  Cancel
                </button>
              </div>
            </div>
          </>
        )}
      </main>
    </>
  );
}
