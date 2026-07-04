// "Gatekeeper" middleware. Put this in front of any route that should only be
// reachable by a logged-in staff member. It reads the login token from the
// httpOnly cookie, verifies the signature, and either lets the request through
// (attaching the user to req.user) or rejects it with 401 Unauthorized.
import jwt from "jsonwebtoken";

export default function requireLogin(req, res, next) {
  const token = req.cookies?.token;
  if (!token) {
    return res.status(401).json({ error: "Not logged in." });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    // Make the logged-in user's info available to later handlers.
    req.user = {
      id: payload.id,
      username: payload.username,
      role: payload.role,
    };
    next();
  } catch {
    return res
      .status(401)
      .json({ error: "Session expired or invalid. Please log in again." });
  }
}
