// Home screen: the two main actions a receptionist takes.
import { useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";

export default function Home() {
  const navigate = useNavigate();

  return (
    <>
      <Navbar />
      <main className="page">
        <h1 className="page-title">What would you like to do?</h1>
        <div className="home-choices">
          <button
            className="choice-card"
            onClick={() => navigate("/register")}
          >
            <span className="choice-emoji">🆕</span>
            <span className="choice-label">New Patient</span>
            <span className="choice-sub">Register someone visiting for the first time</span>
          </button>

          <button className="choice-card" onClick={() => navigate("/search")}>
            <span className="choice-emoji">🔎</span>
            <span className="choice-label">Returning Patient</span>
            <span className="choice-sub">Find an existing patient and issue a token</span>
          </button>
        </div>
      </main>
    </>
  );
}
