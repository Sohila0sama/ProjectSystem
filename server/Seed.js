import "dotenv/config";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import User from "./models/User.js";
import Listing from "./models/Listing.js";
import Review from "./models/Review.js";

const run = async () => {
  await mongoose.connect(process.env.MONGO_URI);
  console.log("Connected to Atlas");

  // Clear old sample data
  await Promise.all([
    Review.deleteMany({}),
    Listing.deleteMany({}),
    User.deleteMany({}),
  ]);

  // Users (all have the password: password123)
  const password = await bcrypt.hash("password123", 10);
  const [sara, omar, nour, mod] = await User.insertMany([
    { name: "Sara Hassan", email: "sara@student.edu", password, phone: "01000000001", bio: "Engineering student" },
    { name: "Omar Khaled", email: "omar@student.edu", password, phone: "01000000002", bio: "Selling things I no longer need" },
    { name: "Nour Ali", email: "nour@student.edu", password, phone: "01000000003", bio: "Business student" },
    { name: "Moderator", email: "mod@student.edu", password, role: "moderator" },
  ]);

  // Listings
  const listings = await Listing.insertMany([
    { title: "Calculus Textbook, 3rd edition", description: "Lightly used, no highlights", price: 250, category: "Textbooks", condition: "Good", seller: sara._id },
    { title: "Physics for Engineers", description: "Some notes in the margins", price: 180, category: "Textbooks", condition: "Fair", seller: omar._id },
    { title: "Intro to Marketing", description: "Brand new, still in plastic", price: 300, category: "Textbooks", condition: "New", seller: nour._id },
    { title: "Scientific Calculator", description: "Casio, works perfectly", price: 400, category: "Electronics", condition: "Like New", seller: sara._id },
    { title: "Wireless Mouse", description: "Used for one semester", price: 120, category: "Electronics", condition: "Good", seller: omar._id },
    { title: "USB Flash Drive 64GB", description: "", price: 150, category: "Electronics", condition: "New", seller: nour._id },
    { title: "Laptop Stand", description: "Foldable, aluminium", price: 220, category: "Electronics", condition: "Like New", seller: omar._id, status: "reserved" },
    { title: "Pack of 10 Notebooks", description: "A4, ruled", price: 90, category: "Stationery", condition: "New", seller: nour._id },
    { title: "Highlighter Set", description: "6 colours", price: 40, category: "Stationery", condition: "New", seller: sara._id },
    { title: "Geometry Set", description: "Compass, ruler, protractor", price: 60, category: "Stationery", condition: "Good", seller: omar._id, status: "sold" },
    { title: "Desk Lamp", description: "LED, adjustable", price: 200, category: "Supplies", condition: "Good", seller: nour._id },
    { title: "Lab Coat, size M", description: "Washed, clean", price: 130, category: "Supplies", condition: "Fair", seller: sara._id },
  ]);

  // Reviews (one per user per listing, never on your own listing)
  await Review.insertMany([
    { rating: 5, comment: "Great condition, fast reply", user: omar._id, listing: listings[0]._id },
    { rating: 4, comment: "As described", user: nour._id, listing: listings[0]._id },
    { rating: 3, comment: "Okay, a bit worn", user: sara._id, listing: listings[1]._id },
    { rating: 5, comment: "Perfect, like new", user: omar._id, listing: listings[3]._id },
  ]);

  // Make sure the indexes exist
  await Promise.all([User.syncIndexes(), Listing.syncIndexes(), Review.syncIndexes()]);

  console.log("Done: 4 users, 12 listings, 4 reviews");
};

run()
  .catch((err) => console.error("Seed failed:", err.message))
  .finally(() => mongoose.disconnect());