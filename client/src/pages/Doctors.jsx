import { useEffect, useState } from "react";
import Navbar from "../components/Navbar";
import { api } from "../api/client";

export default function Doctors() {
  const [doctors, setDoctors] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  // "Add doctor" form state
  const [newName, setNewName] = useState("");
  const [newSpecialty, setNewSpecialty] = useState("");

  // Inline-edit state (which row is being edited + its draft values)
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState("");
  const [editSpecialty, setEditSpecialty] = useState("");

  async function load() {
    setLoading(true);
    setError("");
    try {
      const { doctors } = await api.get("/api/doctors");
      setDoctors(doctors);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function addDoctor(e) {
    e.preventDefault();
    setError("");
    try {
      await api.post("/api/doctors", {
        name: newName,
        specialty: newSpecialty,
      });
      setNewName("");
      setNewSpecialty("");
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  function startEdit(doc) {
    setEditingId(doc.id);
    setEditName(doc.name);
    setEditSpecialty(doc.specialty || "");
  }

  async function saveEdit(id) {
    setError("");
    try {
      await api.put(`/api/doctors/${id}`, {
        name: editName,
        specialty: editSpecialty,
      });
      setEditingId(null);
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function toggleActive(doc) {
    setError("");
    try {
      await api.put(`/api/doctors/${doc.id}`, { active: !doc.active });
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <Navbar />
      <main className="page">
        <h1 className="page-title">Doctor Management</h1>

        {/* Add a new doctor */}
        <form className="card add-doctor" onSubmit={addDoctor}>
          <div className="field-row">
            <label className="field">
              <span>Name *</span>
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Dr. Full Name"
                required
              />
            </label>
            <label className="field">
              <span>Specialty</span>
              <input
                type="text"
                value={newSpecialty}
                onChange={(e) => setNewSpecialty(e.target.value)}
                placeholder="e.g. Pediatrics"
              />
            </label>
          </div>
          <button className="btn btn-primary auto-w" type="submit">
            + Add doctor
          </button>
        </form>

        {error && <p className="error-box">{error}</p>}
        {loading && <p className="centered-msg">Loading doctors…</p>}

        {/* Doctor list */}
        {!loading && doctors.length === 0 && (
          <p className="centered-msg">No doctors yet. Add one above.</p>
        )}

        {!loading && doctors.length > 0 && (
          <table className="doctor-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Specialty</th>
                <th>Status</th>
                <th className="actions-col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {doctors.map((doc) => {
                const editing = editingId === doc.id;
                return (
                  <tr key={doc.id} className={doc.active ? "" : "row-inactive"}>
                    <td>
                      {editing ? (
                        <input
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                        />
                      ) : (
                        doc.name
                      )}
                    </td>
                    <td>
                      {editing ? (
                        <input
                          value={editSpecialty}
                          onChange={(e) => setEditSpecialty(e.target.value)}
                        />
                      ) : (
                        doc.specialty || "—"
                      )}
                    </td>
                    <td>
                      <span
                        className={`badge ${doc.active ? "badge-on" : "badge-off"}`}
                      >
                        {doc.active ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="actions-col">
                      {editing ? (
                        <>
                          <button
                            className="btn btn-primary auto-w small"
                            onClick={() => saveEdit(doc.id)}
                          >
                            Save
                          </button>
                          <button
                            className="btn btn-secondary auto-w small"
                            onClick={() => setEditingId(null)}
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            className="btn btn-secondary auto-w small"
                            onClick={() => startEdit(doc)}
                          >
                            Edit
                          </button>
                          <button
                            className="btn btn-secondary auto-w small"
                            onClick={() => toggleActive(doc)}
                          >
                            {doc.active ? "Deactivate" : "Activate"}
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </main>
    </>
  );
}
