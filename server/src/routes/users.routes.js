import { Router } from "express";
import { getMe, updateMe } from "../controllers/user.controller.js";
import { changeMyPassword } from "../controllers/profile.controller.js";
import { protect } from "../middleware/auth.js";

const router = Router();
router.get("/me", protect, getMe);
router.put("/me", protect, updateMe);
router.put("/me/password", protect, changeMyPassword);

export default router;
