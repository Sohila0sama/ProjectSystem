import { Router } from "express";
import { protect } from "../middleware/auth.js";
import { checkout } from "../controllers/request.controller.js";

const router = Router();
router.use(protect);
router.post("/", checkout);

export default router;