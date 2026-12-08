import mongoose from "mongoose";

const reviewSchema = new mongoose.Schema(
  {
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, default: '', trim: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    listing: { type: mongoose.Schema.Types.ObjectId, ref: 'Listing', required: true },
    request: { type: mongoose.Schema.Types.ObjectId, ref: 'PurchaseRequest', required: true },
  },
  { timestamps: true }
);

reviewSchema.index({ listing: 1, user: 1 }, { unique: true });

export default mongoose.model('Review', reviewSchema);