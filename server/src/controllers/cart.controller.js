import mongoose from "mongoose";
import Cart from "../../models/Cart.js";
import Listing from "../../models/Listing.js";
import ApiError from "../utils/ApiError.js";
import { toSellerDto } from "../utils/dto.js";

const CART_POPULATE = {
  path: "items.listing",
  populate: { path: "seller", select: "name", populate: { path: "profile", select: "phone faculty avatar" } },
};

const shapeCart = (cart) => {
  // virtuals must stay on, otherwise seller.profile (phone, faculty, avatar) is dropped
  const obj = cart.toObject();
  obj.items = (obj.items || []).map((item) => {
    if (item.listing && item.listing.seller) {
      item.listing.seller = toSellerDto(item.listing.seller);
    }
    return item;
  });
  return obj;
};

const assertValidId = (id) => {
  if (!mongoose.isValidObjectId(id)) throw new ApiError(400, "Invalid listing id.");
};

// Errors are thrown as ApiError: Express 5 passes them to errorHandler,
// which answers { message } with the right status. No try/catch needed here.

// GET /api/cart
export const getCart = async (req, res) => {
  let cart = await Cart.findOne({ user: req.user._id }).populate(CART_POPULATE);
  if (!cart) cart = await Cart.create({ user: req.user._id, items: [] });

  res.json({ cart: shapeCart(cart) });
};

// POST /api/cart/add   { listingId }
export const addToCart = async (req, res) => {
  const userId = String(req.user._id);
  const { listingId } = req.body ?? {};

  if (!listingId) throw new ApiError(400, "listingId is required");
  assertValidId(listingId);

  const listing = await Listing.findById(listingId);
  if (!listing) throw new ApiError(404, "Listing not found");
  if (listing.status === "sold") throw new ApiError(400, "Cannot add a sold listing to cart");
  if (String(listing.seller) === userId) throw new ApiError(400, "You cannot add your own listing to cart");

  let cart = await Cart.findOne({ user: userId });
  if (!cart) cart = new Cart({ user: userId, items: [] });

  const alreadyExists = cart.items.some((item) => String(item.listing) === String(listingId));
  if (alreadyExists) throw new ApiError(400, "Listing is already in the cart");

  cart.items.push({ listing: listingId });
  await cart.save();
  await cart.populate(CART_POPULATE);

  res.json({ message: "Added to cart", cart: shapeCart(cart) });
};

// DELETE /api/cart/:listingId
export const removeFromCart = async (req, res) => {
  const userId = String(req.user._id);
  const { listingId } = req.params;
  assertValidId(listingId);

  const cart = await Cart.findOne({ user: userId });
  if (!cart) throw new ApiError(404, "Cart not found");

  const before = cart.items.length;
  cart.items = cart.items.filter((item) => String(item.listing) !== String(listingId));
  if (cart.items.length === before) throw new ApiError(404, "Listing not found in cart");

  await cart.save();
  await cart.populate(CART_POPULATE);

  res.json({ message: "Removed from cart", cart: shapeCart(cart) });
};
