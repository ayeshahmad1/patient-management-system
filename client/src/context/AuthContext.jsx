// Holds the "who is logged in" state for the whole app in one place, so any
// screen can read it (useAuth()) without passing props around.
import { createContext, useContext, useEffect, useState } from "react";
import { api } from "../api/client";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true); // true until we've checked

  // When the app first loads, ask the server "am I already logged in?".
  // (The httpOnly cookie is sent automatically.) This keeps you logged in
  // across page refreshes.
  useEffect(() => {
    api
      .get("/api/auth/me")
      .then((data) => setUser(data.user))
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  async function login(username, password) {
    const data = await api.post("/api/auth/login", { username, password });
    setUser(data.user);
  }

  async function logout() {
    await api.post("/api/auth/logout");
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

// Convenience hook so screens can write: const { user, login } = useAuth()
export function useAuth() {
  return useContext(AuthContext);
}
