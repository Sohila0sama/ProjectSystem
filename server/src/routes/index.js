import { Router } from "express";
import authRoutes from "./auth.routes.js";
import userRoutes from "./users.routes.js";
import profileRoutes from "./profile.routes.js";
import uploadRoutes from "./upload.routes.js";
import listingsRoutes from "./listings.routes.js";
import cartRoutes from "./cart.routes.js";
import requestRoutes from "./requests.routes.js";
import adminRoutes from "./admin.routes.js";

const router = Router();

router.get("/health", (req, res) => res.json({ ok: true }));

router.use("/auth", authRoutes);
router.use("/users", userRoutes);
router.use("/profile", profileRoutes);
router.use("/upload", uploadRoutes);
router.use("/listings", listingsRoutes);
router.use("/cart", cartRoutes);
router.use("/requests", requestRoutes);
router.use("/admin", adminRoutes);

export default router;
