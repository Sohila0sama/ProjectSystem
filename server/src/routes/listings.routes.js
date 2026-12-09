import { Router } from "express";
import { protect } from "../middleware/auth.js";
import {
  getListings,
  getListing,
  getMyListings,
  createListing,
  updateListing,
  deleteListing,
} from "../controllers/listing.controller.js";
import { getReviews, createReview, getReviewEligibility, updateReview, deleteReview } from "../controllers/review.controller.js";

const router = Router();

router.get("/", getListings);
router.get("/mine", protect, getMyListings); // must be before "/:id"
router.post("/", protect, createListing);
router.get("/:id", getListing);
router.put("/:id", protect, updateListing);
router.put("/:id/reviews/:reviewId", protect, updateReview);
router.delete("/:id", protect, deleteListing);
router.get("/:id/reviews", getReviews);
router.get("/:id/reviews/eligibility", protect, getReviewEligibility);
router.post("/:id/reviews", protect, createReview);
router.delete("/:id/reviews/:reviewId", protect, deleteReview);

export default router;
