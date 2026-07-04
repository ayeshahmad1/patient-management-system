// Entry point for the clinic backend API.
// Load environment variables (.env) FIRST, before anything else uses them.
import "dotenv/config";

import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import prisma from "./lib/prisma.js";
import authRoutes from "./routes/auth.js";
import patientRoutes from "./routes/patients.js";
import doctorRoutes from "./routes/doctors.js";
import tokenRoutes from "./routes/tokens.js";
import serviceRoutes from "./routes/services.js";
import reportRoutes from "./routes/reports.js";

const app = express();

// Allow the React dev server (running on a different port) to call this API
// during development. `credentials: true` lets the login cookie flow through.
app.use(cors({ origin: true, credentials: true }));

// Let Express read JSON request bodies (needed once we accept form data).
app.use(express.json());

// Let Express read cookies (needed to find the login token).
app.use(cookieParser());

// --- Feature routes -----------------------------------------------------
app.use("/api/auth", authRoutes);
app.use("/api/patients", patientRoutes);
app.use("/api/doctors", doctorRoutes);
app.use("/api/tokens", tokenRoutes);
app.use("/api/services", serviceRoutes);
app.use("/api/reports", reportRoutes);

// --- Test endpoint -------------------------------------------------------
// A GET request to /api/hello returns a small JSON message.
app.get("/api/hello", (req, res) => {
  res.json({ message: "Hello from the clinic server!" });
});

// --- Database health check ----------------------------------------------
// Runs a trivial query. If it succeeds, the database connection works.
app.get("/api/db-check", async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ database: "connected" });
  } catch (err) {
    console.error("DB check failed:", err.message);
    res.status(500).json({ database: "error", detail: err.message });
  }
});

// --- Start the server ----------------------------------------------------
const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`Server is running: http://localhost:${PORT}`);
});
