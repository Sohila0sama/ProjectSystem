import mongoose from "mongoose";

const listingSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    price: { type: Number, required: true, min: 0 },
    category: {
      type: String,
      required: true,
      enum: ['Textbooks', 'Electronics', 'Stationery', 'Supplies'],
    },
    condition: {
      type: String,
      enum: ['New', 'Like New', 'Good', 'Fair'],
      default: 'Good',
    },
    image: { type: String, default: '' },
    seller: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    buyer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    soldAt: { type: Date },
    ratingAvg: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
    status: { type: String, enum: ["available", "reserved", "sold"], default: "available" },
  },
  { timestamps: true }
);

listingSchema.index({ title: 'text', description: 'text' });   // keyword search, matches any word in title or description
listingSchema.index({ category: 1, status: 1 });               // browse by category, filtered by status
listingSchema.index({ seller: 1 });                            // a seller's own listings

export default mongoose.model('Listing', listingSchema);