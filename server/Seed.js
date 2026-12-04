import "dotenv/config";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import User from "./models/User.js";
import Profile from "./models/Profile.js";
import Listing from "./models/Listing.js";
import Review from "./models/Review.js";
import PurchaseRequest from "./models/PurchaseRequest.js";

const run = async () => {
  await mongoose.connect(process.env.MONGO_URI);
  console.log("Connected to Atlas");

  // Clear old sample data
  await Promise.all([
    Review.deleteMany({}),
    PurchaseRequest.deleteMany({}),
    Listing.deleteMany({}),
    Profile.deleteMany({}),
    User.deleteMany({}),
  ]);

  // Users (all have the password: Test@12345)
  const password = await bcrypt.hash("Test@12345", 10);
  const [sara, omar, nour, mod1, mod2] = await User.insertMany([
    { name: "Sara Hassan", email: "sara@student.edu", password },
    { name: "Omar Khaled", email: "omar@student.edu", password },
    { name: "Nour Ali", email: "nour@student.edu", password },
    { name: "Moderator One", email: "mod1@student.edu", password, role: "moderator" },
    { name: "Moderator Two", email: "mod2@student.edu", password, role: "moderator" },
  ]);

  // Profiles (one per user)
  await Profile.insertMany([
    { user: sara._id, phone: "01000000001", faculty: "Engineering", bio: "Engineering student" },
    { user: omar._id, phone: "01000000002", faculty: "Science", bio: "Selling things I no longer need" },
    { user: nour._id, phone: "01000000003", faculty: "Business", bio: "Business student" },
    { user: mod1._id, faculty: "Administration", bio: "Moderator" },
    { user: mod2._id, faculty: "Administration", bio: "Moderator" },
  ]);

  // Listings (12 products, 4 categories, mixed status and condition)
  const img = (n) => `https://picsum.photos/seed/pickify${n}/600/400`;
  const listings = await Listing.insertMany([
    { title: "Calculus Textbook, 3rd edition", description: "Lightly used, no highlights", price: 250, category: "Textbooks", condition: "Good", image: img(1), seller: sara._id, status: "sold", buyer: omar._id, soldAt: new Date() },
    { title: "Physics for Engineers", description: "Some notes in the margins", price: 180, category: "Textbooks", condition: "Fair", image: img(2), seller: omar._id, status: "sold", buyer: nour._id, soldAt: new Date() },
    { title: "Intro to Marketing", description: "Brand new, still in plastic", price: 300, category: "Textbooks", condition: "New", image: img(3), seller: nour._id },
    { title: "Scientific Calculator", description: "Casio, works perfectly", price: 400, category: "Electronics", condition: "Like New", image: img(4), seller: sara._id, status: "sold", buyer: nour._id, soldAt: new Date() },
    { title: "Wireless Mouse", description: "Used for one semester", price: 120, category: "Electronics", condition: "Good", image: img(5), seller: omar._id, status: "reserved" },
    { title: "USB Flash Drive 64GB", description: "Barely used", price: 150, category: "Electronics", condition: "New", image: img(6), seller: nour._id },
    { title: "Laptop Stand", description: "Foldable, aluminium", price: 220, category: "Electronics", condition: "Like New", image: img(7), seller: omar._id, status: "reserved" },
    { title: "Pack of 10 Notebooks", description: "A4, ruled", price: 90, category: "Stationery", condition: "New", image: img(8), seller: nour._id },
    { title: "Highlighter Set", description: "6 colours", price: 40, category: "Stationery", condition: "New", image: img(9), seller: sara._id },
    { title: "Geometry Set", description: "Compass, ruler, protractor", price: 60, category: "Stationery", condition: "Good", image: img(10), seller: omar._id, status: "sold", buyer: sara._id, soldAt: new Date() },
    { title: "Desk Lamp", description: "LED, adjustable", price: 200, category: "Supplies", condition: "Good", image: img(11), seller: nour._id },
    { title: "Lab Coat, size M", description: "Washed, clean", price: 130, category: "Supplies", condition: "Fair", image: img(12), seller: sara._id },
  ]);

  // Purchase requests (all 5 statuses)
  const [r1, r2, r3, r4, , , , , , r10] = await PurchaseRequest.insertMany([
    { listing: listings[0]._id, buyer: omar._id, seller: sara._id, message: "Is it still available?", status: "completed", completedAt: new Date() },
    { listing: listings[1]._id, buyer: nour._id, seller: omar._id, message: "Can I pick it up today?", status: "completed", completedAt: new Date() },
    { listing: listings[3]._id, buyer: nour._id, seller: sara._id, message: "I need it for my exam", status: "completed", completedAt: new Date() },
    { listing: listings[4]._id, buyer: sara._id, seller: omar._id, message: "Can we meet tomorrow?", status: "accepted" },
    { listing: listings[2]._id, buyer: omar._id, seller: nour._id, message: "Would you take less?", status: "pending" },
    { listing: listings[5]._id, buyer: sara._id, seller: nour._id, message: "Interested", status: "rejected" },
    { listing: listings[7]._id, buyer: omar._id, seller: nour._id, message: "Changed my mind", status: "cancelled" },
    { listing: listings[6]._id, buyer: nour._id, seller: omar._id, message: "Can I reserve it?", status: "accepted" },
    { listing: listings[10]._id, buyer: sara._id, seller: nour._id, message: "Is it adjustable?", status: "pending" },
    { listing: listings[9]._id, buyer: sara._id, seller: omar._id, message: "Great, I'll take it", status: "completed", completedAt: new Date() },
  ]);

  // Reviews (linked to completed requests)
  await Review.insertMany([
    { rating: 5, comment: "Great condition, fast reply", user: omar._id, listing: listings[0]._id, request: r1._id },
    { rating: 4, comment: "Good, as described", user: nour._id, listing: listings[1]._id, request: r2._id },
    { rating: 5, comment: "Perfect, like new", user: nour._id, listing: listings[3]._id, request: r3._id },
    { rating: 4, comment: "Complete set, thanks", user: sara._id, listing: listings[9]._id, request: r10._id },
  ]);

  // Keep ratingAvg and ratingCount on listings in sync
  const stats = await Review.aggregate([
    { $group: { _id: "$listing", avg: { $avg: "$rating" }, count: { $sum: 1 } } },
  ]);
  for (const s of stats) {
    await Listing.updateOne(
      { _id: s._id },
      { ratingAvg: Math.round(s.avg * 10) / 10, ratingCount: s.count }
    );
  }

  // Make sure the indexes exist
  await Promise.all([
    User.syncIndexes(),
    Profile.syncIndexes(),
    Listing.syncIndexes(),
    Review.syncIndexes(),
    PurchaseRequest.syncIndexes(),
  ]);

  console.log("Done: 5 users, 5 profiles, 12 listings, 10 requests, 4 reviews");
};

run()
  .catch((err) => console.error("Seed failed:", err.message))
  .finally(() => mongoose.disconnect());