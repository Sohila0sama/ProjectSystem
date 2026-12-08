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
import {
  getReviews,
  createReview,
  checkEligibility,
} from "../controllers/review.controller.js";

const router = Router();

router.get("/", getListings);
router.get("/mine", protect, getMyListings); 
router.post("/", protect, createListing);
router.get("/:id", getListing);
router.put("/:id", protect, updateListing);
router.delete("/:id", protect, deleteListing);
router.get("/:id/reviews/eligibility", protect, checkEligibility);
router.get("/:id/reviews", getReviews);
router.post("/:id/reviews", protect, createReview);

export default router;