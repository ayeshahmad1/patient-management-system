// Doctor routes: everything under /api/doctors. All require login.
import { Router } from "express";
import requireLogin from "../middleware/requireLogin.js";
import {
  listDoctors,
  createDoctor,
  updateDoctor,
} from "../controllers/doctorController.js";

const router = Router();

router.get("/", requireLogin, listDoctors);
router.post("/", requireLogin, createDoctor);
router.put("/:id", requireLogin, updateDoctor);

export default router;
