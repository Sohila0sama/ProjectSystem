import { Router } from "express";
import {
  createListing,
  updateListing,
  deleteListing,
  getMyListings,
} from "../controllers/listingController.js";
// import { protect } from "../middleware/auth.js"; // سهيلة لسه ما رفعتهاش

const router = Router();

// مؤقتًا: protect وهمي عشان الكود يشتغل لحد ما سهيلة تبعت الحقيقي
const protect = (req, res, next) => next();

router.get("/mine", protect, getMyListings); // لازم قبل /:id
router.post("/", protect, createListing);
router.put("/:id", protect, updateListing);
router.delete("/:id", protect, deleteListing);

export default router;