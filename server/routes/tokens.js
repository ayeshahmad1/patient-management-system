// Token routes: everything under /api/tokens. All require login.
import { Router } from "express";
import requireLogin from "../middleware/requireLogin.js";
import {
  issueToken,
  getVisit,
  getTodayQueue,
  updateVisitStatus,
  updateBilling,
} from "../controllers/tokenController.js";

const router = Router();

router.post("/", requireLogin, issueToken); // issue the next token
router.get("/today", requireLogin, getTodayQueue); // queue (before /:id)
router.get("/:id", requireLogin, getVisit); // fetch a visit (ticket / edit)
router.patch("/:id/status", requireLogin, updateVisitStatus); // change status
router.put("/:id/billing", requireLogin, updateBilling); // edit billing

export default router;
