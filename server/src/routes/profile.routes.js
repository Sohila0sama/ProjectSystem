import { Router } from "express";
import { protect } from "../middleware/auth.js";
import { getMyProfile, updateMyProfile, getPublicProfile } from "../controllers/profile.controller.js";

const router = Router();

router.get("/me", protect, getMyProfile);
router.put("/me", protect, updateMyProfile);
router.get("/:userId", getPublicProfile);

export default router;
