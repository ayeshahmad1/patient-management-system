import { useEffect, useState, useCallback } from "react";
import Navbar from "../components/Navbar";
import { api } from "../api/client";
import { formatRs } from "../utils/money";

// Today's date as YYYY-MM-DD for the date input's default value.
function todayStr() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
    now.getDate()
  ).padStart(2, "0")}`;
}

export default function Revenue() {
  const [date, setDate] = useState(todayStr());
  const [report, setReport] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const load = useCallback(async (d) => {
    setLoading(true);
    setError("");
    try {
      const data = await api.get(`/api/reports/revenue?date=${d}`);
      setReport(data);
    } catch (err) {
      setError(err.message);
      setReport(null);
    } finally {
      setLoading(false);
    }
  }, []);

  // Load once for today, and whenever the chosen date changes.
  useEffect(() => {
    load(date);
  }, [date, load]);

  return (
    <>
      <Navbar />
      <main className="page">
        <h1 className="page-title">Daily Revenue</h1>

        <div className="revenue-controls">
          <label className="field">
            <span>Date</span>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </label>
        </div>

        {error && <p className="error-box">{error}</p>}
        {loading && <p className="centered-msg">Loading…</p>}

        {report && !loading && (
          <>
            <div className="revenue-grid">
              {report.categories.map((c) => (
                <div className="revenue-card" key={c.serviceId}>
                  <div className="revenue-name">{c.name}</div>
                  <div className="revenue-count">{c.patientCount} patients</div>
                  <div className="revenue-amount">{formatRs(c.total)}</div>
                </div>
              ))}
            </div>

            <div className="grand-total">
              <span>Grand Total</span>
              <strong>{formatRs(report.grandTotal)}</strong>
            </div>
          </>
        )}
      </main>
    </>
  );
}
