import mongoose from "mongoose";
import Cart from "../../models/Cart.js";
import Listing from "../../models/Listing.js";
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

// GET /api/cart
export const getCart = async (req, res) => {
  try {
    let cart = await Cart.findOne({ user: req.user._id || req.user.id }).populate(CART_POPULATE);

    if (!cart) {
      cart = await Cart.create({ user: req.user._id || req.user.id, items: [] });
    }

    return res.status(200).json({ cart: shapeCart(cart) });
  } catch (error) {
    return res.status(500).json({ message: error.message || "Failed to fetch cart" });
  }
};

// POST /api/cart/add
export const addToCart = async (req, res) => {
  try {
    const userId = String(req.user._id || req.user.id);
    const { listingId } = req.body ?? {};

    if (!listingId) {
      return res.status(400).json({ message: "listingId is required" });
    }
    if (!mongoose.isValidObjectId(listingId)) {
      return res.status(400).json({ message: "Invalid listing id." });
    }

    const listing = await Listing.findById(listingId);
    if (!listing) {
      return res.status(404).json({ message: "Listing not found" });
    }

    if (listing.status === "sold") {
      return res.status(400).json({ message: "Cannot add a sold listing to cart" });
    }

    if (listing.seller && String(listing.seller) === userId) {
      return res.status(400).json({ message: "You cannot add your own listing to cart" });
    }

    let cart = await Cart.findOne({ user: userId });
    if (!cart) {
      cart = new Cart({ user: userId, items: [] });
    }

    const alreadyExists = cart.items.some(
      (item) => String(item.listing) === String(listingId)
    );
    if (alreadyExists) {
      return res.status(400).json({ message: "Listing is already in the cart" });
    }

    cart.items.push({ listing: listingId });
    await cart.save();

    await cart.populate(CART_POPULATE);

    return res.status(200).json({ message: "Added to cart", cart: shapeCart(cart) });
  } catch (error) {
    return res.status(500).json({ message: error.message || "Failed to add item to cart" });
  }
};

// DELETE /api/cart/:listingId
export const removeFromCart = async (req, res) => {
  try {
    const userId = String(req.user._id || req.user.id);
    const { listingId } = req.params;

    const cart = await Cart.findOne({ user: userId });
    if (!cart) {
      return res.status(404).json({ message: "Cart not found" });
    }

    const initialLength = cart.items.length;
    cart.items = cart.items.filter((item) => String(item.listing) !== String(listingId));

    if (cart.items.length === initialLength) {
      return res.status(404).json({ message: "Listing not found in cart" });
    }

    await cart.save();
    await cart.populate(CART_POPULATE);

    return res.status(200).json({ message: "Removed from cart", cart: shapeCart(cart) });
  } catch (error) {
    return res.status(500).json({ message: error.message || "Failed to remove item from cart" });
  }
};
