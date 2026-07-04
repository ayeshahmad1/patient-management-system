// Reporting routes: everything under /api/reports. All require login.
import { Router } from "express";
import requireLogin from "../middleware/requireLogin.js";
import { getDailyRevenue } from "../controllers/reportController.js";

const router = Router();

router.get("/revenue", requireLogin, getDailyRevenue);

export default router;
