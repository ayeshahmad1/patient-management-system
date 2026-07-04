// Service catalogue routes: everything under /api/services. All require login.
import { Router } from "express";
import requireLogin from "../middleware/requireLogin.js";
import { listServices } from "../controllers/serviceController.js";

const router = Router();

router.get("/", requireLogin, listServices);

export default router;
