import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { api } from "../api/client";
import { formatRs } from "../utils/money";
import "../styles/print.css";

// Show a date as a readable local date + time.
function formatDateTime(value) {
  const d = new Date(value);
  return d.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function TicketPrint() {
  const { visitId } = useParams();
  const navigate = useNavigate();

  const [visit, setVisit] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get(`/api/tokens/${visitId}`)
      .then(({ visit }) => setVisit(visit))
      .catch((err) => setError(err.message));
  }, [visitId]);

  if (error) {
    return (
      <main className="page">
        <p className="error-box">{error}</p>
        <button className="btn btn-secondary" onClick={() => navigate("/")}>
          Home
        </button>
      </main>
    );
  }
  if (!visit) {
    return <p className="centered-msg">Loading ticket…</p>;
  }

  return (
    <div className="ticket-screen">
      {/* This block is the only thing that prints (see print.css). */}
      <div className="ticket print-area">
        <div className="ticket-clinic">🏥 CLINIC</div>
        <div className="ticket-divider" />
        <div className="ticket-token-label">TOKEN</div>
        <div className="ticket-token-number">{visit.tokenNumber}</div>
        <div className="ticket-divider" />
        <div className="ticket-row">
          <span>Doctor</span>
          <strong>{visit.doctor.name}</strong>
        </div>
        {visit.doctor.specialty && (
          <div className="ticket-row">
            <span>Specialty</span>
            <strong>{visit.doctor.specialty}</strong>
          </div>
        )}
        <div className="ticket-row">
          <span>Patient</span>
          <strong>{visit.patient.fullName}</strong>
        </div>
        <div className="ticket-row">
          <span>Date/Time</span>
          <strong>{formatDateTime(visit.visitDate)}</strong>
        </div>

        {/* Itemized bill */}
        {visit.charges?.length > 0 && (
          <>
            <div className="ticket-divider" />
            <div className="ticket-bill-title">SERVICES</div>
            {visit.charges.map((c) => (
              <div className="ticket-row" key={c.serviceId}>
                <span>{c.serviceName}</span>
                <strong>{formatRs(c.amount)}</strong>
              </div>
            ))}
            <div className="ticket-row ticket-total-row">
              <span>TOTAL</span>
              <strong>{formatRs(visit.total)}</strong>
            </div>
          </>
        )}

        <div className="ticket-divider" />
        <div className="ticket-footer">Please keep this slip and wait<br />for your number to be called.</div>
      </div>

      {/* On-screen controls — hidden when printing. */}
      <div className="ticket-actions no-print">
        {visit.printable ? (
          <button
            className="btn btn-primary auto-w"
            onClick={() => window.print()}
          >
            🖨 Print receipt
          </button>
        ) : (
          <p className="no-services-note">
            🚫 No billable services yet — add services to enable the receipt.
          </p>
        )}
        <button
          className="btn btn-secondary auto-w"
          onClick={() => navigate(`/visit/${visit.id}/edit`)}
        >
          {visit.printable ? "Edit billing" : "Add services"}
        </button>
        <button
          className="btn btn-secondary auto-w"
          onClick={() => navigate("/search")}
        >
          Issue another
        </button>
        <button className="btn btn-secondary auto-w" onClick={() => navigate("/")}>
          Home
        </button>
      </div>
    </div>
  );
}
