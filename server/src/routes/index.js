import { Router } from "express";
import authRoutes from "./auth.routes.js";
import userRoutes from "./users.routes.js";
import uploadRoutes from "./upload.routes.js";
import listingRoutes from "./listings.routes.js";
const router = Router();

router.get("/health", (req, res) => res.json({ ok: true }));

// كل واحدة تفك الكومنت بتاع جزئها لما ملفها يجهز:
router.use("/auth", authRoutes);
router.use("/users", userRoutes);
router.use("/upload", uploadRoutes);
router.use("/listings", listingRoutes); // أسماء + فاطمة
// router.use("/cart", cartRoutes);        // أسماء
// router.use("/reviews", reviewRoutes);   // فاطمة

export default router;