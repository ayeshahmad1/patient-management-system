import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import BillingEditor from "../components/BillingEditor";
import { api } from "../api/client";
import {
  chargesFromVisit,
  validateCharges,
  chargesToPayload,
} from "../utils/billing";

// Open an existing token and edit its billing. Saves to the SAME visit — no
// new token or duplicate records are created.
export default function EditBilling() {
  const { visitId } = useParams();
  const navigate = useNavigate();

  const [visit, setVisit] = useState(null);
  const [services, setServices] = useState([]);
  const [charges, setCharges] = useState({});
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    async function load() {
      setLoading(true);
      setError("");
      try {
        const [v, s] = await Promise.all([
          api.get(`/api/tokens/${visitId}`),
          api.get("/api/services"),
        ]);
        setVisit(v.visit);
        setServices(s.services);
        setCharges(chargesFromVisit(v.visit)); // pre-fill with saved billing
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [visitId]);

  async function save() {
    setError("");
    const chargeError = validateCharges(charges, services);
    if (chargeError) {
      setError(chargeError);
      return;
    }
    setSaving(true);
    try {
      await api.put(`/api/tokens/${visitId}/billing`, {
        charges: chargesToPayload(charges),
      });
      // Go to the (updated) ticket so the change is visible / reprintable.
      navigate(`/ticket/${visitId}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <Navbar />
      <main className="page">
        <h1 className="page-title">Edit Billing</h1>

        {loading && <p className="centered-msg">Loading…</p>}
        {error && <p className="error-box">{error}</p>}

        {!loading && visit && (
          <div className="card issue-panel">
            {/* Read-only summary of which token this is */}
            <div className="edit-summary">
              <span className="tok-badge">#{visit.tokenNumber}</span>
              <div>
                <div className="edit-summary-name">{visit.patient.fullName}</div>
                <div className="edit-summary-sub">
                  {visit.doctor.name}
                  {visit.doctor.specialty ? ` · ${visit.doctor.specialty}` : ""}
                </div>
              </div>
            </div>

            <p className="section-label" style={{ marginTop: "1rem" }}>
              Services &amp; charges
            </p>
            <BillingEditor
              services={services}
              charges={charges}
              onChange={setCharges}
            />

            <div className="row-actions">
              <button
                className="btn btn-primary auto-w"
                onClick={save}
                disabled={saving}
              >
                {saving ? "Saving…" : "Save billing"}
              </button>
              <button
                className="btn btn-secondary auto-w"
                onClick={() => navigate(`/ticket/${visitId}`)}
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </main>
    </>
  );
}
