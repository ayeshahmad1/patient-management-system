import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import PatientCard from "../components/PatientCard";
import { api } from "../api/client";

export default function SearchPatient() {
  const navigate = useNavigate();

  const [query, setQuery] = useState("");
  const [results, setResults] = useState(null); // null = haven't searched yet
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSearch(e) {
    e.preventDefault();
    setError("");
    setResults(null);
    setLoading(true);
    try {
      const { patients } = await api.get(
        `/api/patients/search?search=${encodeURIComponent(query)}`
      );
      setResults(patients);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <Navbar />
      <main className="page">
        <h1 className="page-title">Find a patient</h1>

        <form className="search-bar" onSubmit={handleSearch}>
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name, CNIC, or phone number"
            autoFocus
          />
          <button className="btn btn-primary" type="submit" disabled={loading}>
            {loading ? "Searching…" : "Search"}
          </button>
        </form>

        {error && <p className="error-box">{error}</p>}

        {/* Results area */}
        {results && results.length === 0 && (
          <div className="card empty-state">
            <p>No patients matched that search.</p>
            <button className="btn btn-secondary" onClick={() => navigate("/register")}>
              Register as a new patient
            </button>
          </div>
        )}

        {results && results.length > 0 && (
          <>
            {results.length > 1 && (
              <p className="disambig-hint">
                {results.length} patients matched — check the CNIC, phone, and
                age to select the correct person.
              </p>
            )}
            {results.map((patient) => (
              <PatientCard
                key={patient.id}
                patient={patient}
                footer={
                  <div className="row-action-cell">
                    <button
                      className="btn btn-primary auto-w"
                      onClick={() => navigate(`/issue-token/${patient.id}`)}
                    >
                      Select &amp; issue token →
                    </button>
                    <button
                      className="btn btn-secondary auto-w"
                      onClick={() => navigate(`/patient/${patient.id}/edit`)}
                    >
                      Edit details
                    </button>
                  </div>
                }
              />
            ))}
          </>
        )}
      </main>
    </>
  );
}
