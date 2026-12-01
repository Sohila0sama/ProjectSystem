import { Router } from "express";
import { protect } from "../middleware/auth.js";
import { getListings, getListing } from "../controllers/listing.controller.js";
import { getReviews, createReview } from "../controllers/review.controller.js";

const router = Router();

router.get("/", getListings);
// أسماء: أي route ثابت زي "/mine" لازم يتحط هنا قبل "/:id"
router.get("/:id", getListing);
router.get("/:id/reviews", getReviews);
router.post("/:id/reviews", protect, createReview);

export default router;
