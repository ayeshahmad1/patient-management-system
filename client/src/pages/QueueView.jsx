import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import { api } from "../api/client";
import { formatRs } from "../utils/money";

const STATUSES = ["waiting", "in-progress", "done"];
const STATUS_LABELS = {
  waiting: "Waiting",
  "in-progress": "In progress",
  done: "Done",
};

function timeOf(value) {
  return new Date(value).toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function todayStr() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
    now.getDate()
  ).padStart(2, "0")}`;
}

export default function QueueView() {
  const navigate = useNavigate();
  const [date, setDate] = useState(todayStr());
  const [visits, setVisits] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const isToday = date === todayStr();

  const load = useCallback(async (d) => {
    try {
      const { visits } = await api.get(`/api/tokens/today?date=${d}`);
      setVisits(visits);
      setError("");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  // Load when the date changes. Auto-refresh every 15s only while viewing today
  // (older days don't change).
  useEffect(() => {
    load(date);
    if (date !== todayStr()) return;
    const timer = setInterval(() => load(date), 15000);
    return () => clearInterval(timer);
  }, [date, load]);

  async function setStatus(visit, status) {
    if (visit.status === status) return;
    setVisits((list) =>
      list.map((v) => (v.id === visit.id ? { ...v, status } : v))
    );
    try {
      await api.patch(`/api/tokens/${visit.id}/status`, { status });
    } catch (err) {
      setError(err.message);
      load(date);
    }
  }

  // Group visits by doctor for the board.
  const groups = {};
  for (const v of visits) {
    if (!groups[v.doctor.id]) groups[v.doctor.id] = { doctor: v.doctor, visits: [] };
    groups[v.doctor.id].visits.push(v);
  }
  const groupList = Object.values(groups);

  return (
    <>
      <Navbar />
      <main className="page">
        <div className="queue-head">
          <h1 className="page-title">{isToday ? "Today's Queue" : "Tokens"}</h1>
          <div className="queue-tools">
            <input
              type="date"
              className="queue-date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
            <button
              className="btn btn-secondary auto-w small"
              onClick={() => load(date)}
            >
              ↻ Refresh
            </button>
          </div>
        </div>

        {error && <p className="error-box">{error}</p>}
        {loading && <p className="centered-msg">Loading…</p>}

        {!loading && groupList.length === 0 && (
          <p className="centered-msg">No tokens for this date.</p>
        )}

        {groupList.map(({ doctor, visits }) => {
          const waiting = visits.filter((v) => v.status === "waiting").length;
          return (
            <section key={doctor.id} className="queue-doctor">
              <div className="queue-doctor-head">
                <h2>
                  {doctor.name}
                  {doctor.specialty ? (
                    <span className="queue-specialty"> · {doctor.specialty}</span>
                  ) : null}
                </h2>
                <span className="queue-count">{waiting} waiting</span>
              </div>

              <table className="queue-table">
                <thead>
                  <tr>
                    <th className="tok-col">Token</th>
                    <th>Patient</th>
                    <th>Services</th>
                    <th>Total</th>
                    <th>Time</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {visits.map((v) => (
                    <tr key={v.id} className={`status-${v.status}`}>
                      <td className="tok-col">
                        <span className="tok-badge">#{v.tokenNumber}</span>
                      </td>
                      <td>{v.patient.fullName}</td>
                      <td className="services-cell">
                        {v.charges?.length
                          ? v.charges.map((c) => (
                              <span key={c.serviceId} className="service-chip">
                                {c.serviceName} {formatRs(c.amount)}
                              </span>
                            ))
                          : "—"}
                      </td>
                      <td className="total-cell">{formatRs(v.total)}</td>
                      <td>{timeOf(v.visitDate)}</td>
                      <td>
                        <div className="status-control">
                          {STATUSES.map((s) => (
                            <button
                              key={s}
                              className={`status-btn ${
                                v.status === s ? "status-btn-active" : ""
                              }`}
                              onClick={() => setStatus(v, s)}
                            >
                              {STATUS_LABELS[s]}
                            </button>
                          ))}
                        </div>
                      </td>
                      <td className="row-action-cell">
                        <button
                          className="btn btn-secondary auto-w small"
                          onClick={() => navigate(`/ticket/${v.id}`)}
                          disabled={!v.printable}
                          title={
                            v.printable
                              ? "Print the receipt"
                              : "Add a service before printing a receipt"
                          }
                        >
                          Reprint Receipt
                        </button>
                        <button
                          className="btn btn-secondary auto-w small"
                          onClick={() => navigate(`/visit/${v.id}/edit`)}
                        >
                          Edit Billing
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          );
        })}
      </main>
    </>
  );
}
