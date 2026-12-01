import { Router } from "express";
import { protect } from "../middleware/auth.js";
import { getListings, getListing } from "../controllers/listing.controller.js";
import { getReviews, createReview } from "../controllers/review.controller.js";
import {
  createListing,
  updateListing,
  deleteListing,
  getMyListings,
} from "../controllers/listingController.js";

const router = Router();

router.get("/", getListings);
router.get("/mine", protect, getMyListings); // لازم قبل "/:id"
router.post("/", protect, createListing);
router.get("/:id", getListing);
router.put("/:id", protect, updateListing);
router.delete("/:id", protect, deleteListing);
router.get("/:id/reviews", getReviews);
router.post("/:id/reviews", protect, createReview);

export default router;