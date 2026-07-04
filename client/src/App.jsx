import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import Login from "./pages/Login";
import Home from "./pages/Home";
import RegisterPatient from "./pages/RegisterPatient";
import SearchPatient from "./pages/SearchPatient";
import IssueToken from "./pages/IssueToken";
import Doctors from "./pages/Doctors";
import TicketPrint from "./pages/TicketPrint";
import QueueView from "./pages/QueueView";
import Revenue from "./pages/Revenue";
import EditBilling from "./pages/EditBilling";
import EditPatient from "./pages/EditPatient";
import "./App.css";

// Wrap any page that requires login. If we're still checking the session we
// show a brief "Loading…"; if there's no user we bounce to the login page.
function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <p className="centered-msg">Loading…</p>;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <Home />
          </ProtectedRoute>
        }
      />
      <Route
        path="/register"
        element={
          <ProtectedRoute>
            <RegisterPatient />
          </ProtectedRoute>
        }
      />
      <Route
        path="/search"
        element={
          <ProtectedRoute>
            <SearchPatient />
          </ProtectedRoute>
        }
      />
      <Route
        path="/issue-token/:patientId"
        element={
          <ProtectedRoute>
            <IssueToken />
          </ProtectedRoute>
        }
      />
      <Route
        path="/doctors"
        element={
          <ProtectedRoute>
            <Doctors />
          </ProtectedRoute>
        }
      />
      <Route
        path="/ticket/:visitId"
        element={
          <ProtectedRoute>
            <TicketPrint />
          </ProtectedRoute>
        }
      />
      <Route
        path="/queue"
        element={
          <ProtectedRoute>
            <QueueView />
          </ProtectedRoute>
        }
      />
      <Route
        path="/revenue"
        element={
          <ProtectedRoute>
            <Revenue />
          </ProtectedRoute>
        }
      />
      <Route
        path="/visit/:visitId/edit"
        element={
          <ProtectedRoute>
            <EditBilling />
          </ProtectedRoute>
        }
      />
      <Route
        path="/patient/:patientId/edit"
        element={
          <ProtectedRoute>
            <EditPatient />
          </ProtectedRoute>
        }
      />
      {/* Anything unknown goes home. */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
