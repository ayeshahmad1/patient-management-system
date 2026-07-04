// Patient routes: everything under /api/patients. All require login.
import { Router } from "express";
import requireLogin from "../middleware/requireLogin.js";
import {
  createPatient,
  searchPatients,
  getPatient,
  updatePatient,
} from "../controllers/patientController.js";

const router = Router();

router.get("/search", requireLogin, searchPatients); // find patients
router.get("/:id", requireLogin, getPatient); // one patient by id
router.post("/", requireLogin, createPatient); // register a new patient
router.put("/:id", requireLogin, updatePatient); // edit a patient

export default router;
