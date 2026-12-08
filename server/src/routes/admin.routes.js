import { Router } from "express";
import { protect, restrictTo } from "../middleware/auth.js";
import { getStats, getUsers, getListings } from "../controllers/admin.controller.js";

const router = Router();

// Everything under /api/admin is for moderators only.
router.use(protect, restrictTo("moderator"));

router.get("/stats", getStats);
router.get("/users", getUsers);
router.get("/listings", getListings);

export default router;
