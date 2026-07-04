// Auth routes: everything under /api/auth
import { Router } from "express";
import { login, logout, me } from "../controllers/authController.js";
import requireLogin from "../middleware/requireLogin.js";

const router = Router();

router.post("/login", login); // public: sign in
router.post("/logout", logout); // clear the cookie
router.get("/me", requireLogin, me); // protected: report the current user

export default router;
