import { Router } from "express";
import { protect } from "../middleware/auth.js";
import { upload } from "../middleware/upload.js";
import { uploadOne, uploadMany } from "../controllers/upload.controller.js";

const router = Router();
router.post("/", protect, upload.single("image"), uploadOne);
router.post("/multiple", protect, upload.array("images", 5), uploadMany);

export default router;