// Top bar shown on every logged-in screen: app title, nav links, user, logout.
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate("/login");
  }

  return (
    <header className="navbar">
      <div className="navbar-left">
        <span
          className="navbar-title"
          onClick={() => navigate("/")}
          role="button"
        >
          🏥 Clinic
        </span>
        <nav className="navbar-links">
          <NavLink to="/" end className="nav-link">
            Home
          </NavLink>
          <NavLink to="/queue" className="nav-link">
            Today's Queue
          </NavLink>
          <NavLink to="/revenue" className="nav-link">
            Revenue
          </NavLink>
          <NavLink to="/doctors" className="nav-link">
            Doctors
          </NavLink>
        </nav>
      </div>
      <div className="navbar-right">
        {user && <span className="navbar-user">{user.username}</span>}
        <button className="btn btn-secondary" onClick={handleLogout}>
          Log out
        </button>
      </div>
    </header>
  );
}
