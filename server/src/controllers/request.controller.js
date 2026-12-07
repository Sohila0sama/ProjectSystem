import Cart from "../../models/Cart.js";
import PurchaseRequest from "../../models/PurchaseRequest.js";
import ApiError from "../utils/ApiError.js";

// POST /api/requests  — one request per listing in the cart
export const checkout = async (req, res) => {
  const cart = await Cart.findOne({ user: req.user._id }).populate("items.listing");
  if (!cart || cart.items.length === 0)
    throw new ApiError(400, "Your cart is empty.");

  const message = String(req.body?.message ?? "").trim().slice(0, 300);
  const created = [];
  const skipped = [];

  for (const { listing } of cart.items) {
    if (!listing) continue; // listing was deleted
    if (listing.status !== "available") {
      skipped.push({ listing: listing._id, reason: "Not available" });
      continue;
    }
    if (listing.seller.toString() === req.user.id) {
      skipped.push({ listing: listing._id, reason: "Your own listing" });
      continue;
    }
    try {
      const request = await PurchaseRequest.create({
        listing: listing._id,
        buyer: req.user._id,
        seller: listing.seller,
        message,
      });
      created.push(request);
    } catch (err) {
      if (err.code === 11000) {
        skipped.push({ listing: listing._id, reason: "Already requested" });
        continue;
      }
      throw err;
    }
  }

  if (created.length === 0)
    throw new ApiError(400, "No request could be created from your cart.");

  // remove only the listings that became requests
  const done = new Set(created.map((r) => r.listing.toString()));
  cart.items = cart.items.filter((i) => !done.has(i.listing?._id.toString()));
  await cart.save();

  res.status(201).json({ requests: created, skipped });
};