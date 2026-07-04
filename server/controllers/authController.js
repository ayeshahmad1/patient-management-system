// Handles login, logout, and "who am I". Passwords are checked against the
// bcrypt hash stored in the database; a successful login gets a signed JWT
// placed in an httpOnly cookie.
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import prisma from "../lib/prisma.js";

const TOKEN_NAME = "token";
const EIGHT_HOURS_MS = 8 * 60 * 60 * 1000; // a typical work shift

// Sign a JWT that proves who the user is. It expires after 8 hours.
function signToken(user) {
  return jwt.sign(
    { id: user.id, username: user.username, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: "8h" }
  );
}

// Cookie settings, shared by login (set) and logout (clear).
function cookieOptions() {
  return {
    httpOnly: true, // JavaScript in the browser cannot read it -> safer
    sameSite: "lax", // sensible CSRF protection for this app
    secure: process.env.NODE_ENV === "production", // HTTPS-only in production
    maxAge: EIGHT_HOURS_MS,
  };
}

export async function login(req, res) {
  const { username, password } = req.body ?? {};
  if (!username || !password) {
    return res
      .status(400)
      .json({ error: "Username and password are required." });
  }

  const user = await prisma.user.findUnique({ where: { username } });

  // Compare against the stored hash. If the user doesn't exist we still return
  // the same generic error so we don't reveal which usernames are valid.
  const passwordOk = user
    ? await bcrypt.compare(password, user.passwordHash)
    : false;

  if (!passwordOk) {
    return res.status(401).json({ error: "Invalid username or password." });
  }

  const token = signToken(user);
  res.cookie(TOKEN_NAME, token, cookieOptions());
  res.json({ user: { id: user.id, username: user.username, role: user.role } });
}

export async function logout(req, res) {
  res.clearCookie(TOKEN_NAME, cookieOptions());
  res.json({ ok: true });
}

// Returns the currently logged-in user. Protected by requireLogin, so by the
// time we get here req.user is already filled in.
export async function me(req, res) {
  res.json({ user: req.user });
}
