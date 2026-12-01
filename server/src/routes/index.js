import { Router } from "express";
import listingRoutes from "./listingRoutes.js";
const router = Router();

router.get("/health", (req, res) => res.json({ ok: true }));

// كل واحدة تفك الكومنت بتاع جزئها لما ملفها يجهز:
// router.use("/auth", authRoutes);        // سهيلة
// router.use("/users", userRoutes);       // سهيلة
// router.use("/upload", uploadRoutes);    // سهيلة
router.use("/listings", listingRoutes); // أسماء + فاطمة
// router.use("/cart", cartRoutes);        // أسماء
// router.use("/reviews", reviewRoutes);   // فاطمة

export default router;