import { Router } from "express";
import { protect } from "../middleware/auth.js";
import { checkout , getSent, getReceived ,getByListing , updateStatus} from "../controllers/request.controller.js";

const router = Router();
router.use(protect);
router.post("/", checkout);
router.get("/sent", getSent);
router.get("/received", getReceived);
router.get("/listing/:listingId", getByListing);
router.patch("/:id/status", updateStatus);

export default router;