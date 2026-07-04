import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import PatientCard from "../components/PatientCard";
import PatientForm from "../components/PatientForm";
import { api } from "../api/client";
import { patientToForm, validatePatient } from "../utils/patient";

// Edit an existing patient's details (e.g. add/change Husband's Name).
export default function EditPatient() {
  const { patientId } = useParams();
  const navigate = useNavigate();

  const [form, setForm] = useState(null);
  const [error, setError] = useState("");
  const [duplicate, setDuplicate] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api
      .get(`/api/patients/${patientId}`)
      .then(({ patient }) => setForm(patientToForm(patient)))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [patientId]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setDuplicate(null);

    const problem = validatePatient(form);
    if (problem) {
      setError(problem);
      return;
    }

    setSaving(true);
    try {
      await api.put(`/api/patients/${patientId}`, form);
      navigate(-1); // back to where we came from (search results, etc.)
    } catch (err) {
      setError(err.message);
      if (err.data?.existingPatient) setDuplicate(err.data.existingPatient);
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <Navbar />
      <main className="page">
        <h1 className="page-title">Edit Patient</h1>

        {loading && <p className="centered-msg">Loading…</p>}

        {!loading && form && (
          <form className="card form-card" onSubmit={handleSubmit}>
            <PatientForm value={form} onChange={setForm} />

            {error && <p className="error-box">{error}</p>}

            {duplicate && (
              <div className="duplicate-block">
                <p className="duplicate-heading">
                  Another patient already uses that CNIC/phone:
                </p>
                <PatientCard patient={duplicate} />
              </div>
            )}

            <div className="row-actions">
              <button className="btn btn-primary" type="submit" disabled={saving}>
                {saving ? "Saving…" : "Save changes"}
              </button>
              <button
                className="btn btn-secondary"
                type="button"
                onClick={() => navigate(-1)}
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </main>
    </>
  );
}
