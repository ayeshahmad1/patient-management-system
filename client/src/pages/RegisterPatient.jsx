import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import PatientCard from "../components/PatientCard";
import PatientForm from "../components/PatientForm";
import { api } from "../api/client";
import { EMPTY_PATIENT, validatePatient } from "../utils/patient";

export default function RegisterPatient() {
  const navigate = useNavigate();

  const [form, setForm] = useState(EMPTY_PATIENT);
  const [error, setError] = useState("");
  const [duplicate, setDuplicate] = useState(null); // existing patient, if any
  const [saved, setSaved] = useState(null); // the newly created patient
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setDuplicate(null);

    const problem = validatePatient(form);
    if (problem) {
      setError(problem);
      return;
    }

    setSubmitting(true);
    try {
      const { patient } = await api.post("/api/patients", form);
      setSaved(patient);
    } catch (err) {
      setError(err.message);
      if (err.data?.existingPatient) setDuplicate(err.data.existingPatient);
    } finally {
      setSubmitting(false);
    }
  }

  function registerAnother() {
    setForm(EMPTY_PATIENT);
    setSaved(null);
    setError("");
    setDuplicate(null);
  }

  // ---- Success screen ----------------------------------------------------
  if (saved) {
    return (
      <>
        <Navbar />
        <main className="page">
          <h1 className="page-title">✅ Patient registered</h1>
          <PatientCard patient={saved} />
          <div className="row-actions">
            <button className="btn btn-primary" onClick={registerAnother}>
              Register another patient
            </button>
            <button className="btn btn-secondary" onClick={() => navigate("/")}>
              Back to home
            </button>
          </div>
        </main>
      </>
    );
  }

  // ---- Registration form -------------------------------------------------
  return (
    <>
      <Navbar />
      <main className="page">
        <h1 className="page-title">New Patient</h1>

        <form className="card form-card" onSubmit={handleSubmit}>
          <PatientForm value={form} onChange={setForm} />

          {error && <p className="error-box">{error}</p>}

          {duplicate && (
            <div className="duplicate-block">
              <p className="duplicate-heading">Existing patient on file:</p>
              <PatientCard patient={duplicate} />
            </div>
          )}

          <div className="row-actions">
            <button
              className="btn btn-primary"
              type="submit"
              disabled={submitting}
            >
              {submitting ? "Saving…" : "Register patient"}
            </button>
            <button
              className="btn btn-secondary"
              type="button"
              onClick={() => navigate("/")}
            >
              Cancel
            </button>
          </div>
        </form>
      </main>
    </>
  );
}
