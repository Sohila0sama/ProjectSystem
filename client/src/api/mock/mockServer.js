// FAKE BACKEND for UI work (only used when VITE_USE_MOCK=true).
//
// It behaves like the real Express API described by the team lead: same
// endpoints, same rules, same error messages and status codes, but the data
// lives in this browser's localStorage. Open DevTools > Application > Local
// Storage > "pickify_mock_db_v1" to see it, or run  resetMockDb()  from the
// console (window.resetMockDb) to start fresh.
//
// Demo accounts (password for all: Test@1234)
//   sara@cu.edu.eg   omar@cu.edu.eg   mona@guc.edu.eg   mod@cu.edu.eg (moderator)

import { tokenStorage } from "../token";

const DB_KEY = "pickify_mock_db_v1";
const DAY = 24 * 60 * 60 * 1000;

export class MockHttpError extends Error {
  constructor(status, message) {
    super(message);
    this.name = "MockHttpError";
    // Same shape axios errors have, so getErrorMessage() treats both the same.
    this.response = { status, data: { message } };
  }
}

const wait = () => new Promise((resolve) => setTimeout(resolve, 250 + Math.random() * 350));

// ---------- seed data ----------

function pic(label, color) {
  const svg =
    `<svg xmlns='http://www.w3.org/2000/svg' width='480' height='360'>` +
    `<rect width='100%' height='100%' fill='${color}'/>` +
    `<text x='50%' y='52%' font-family='sans-serif' font-size='30' fill='white' ` +
    `text-anchor='middle'>${label}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function seed() {
  const now = Date.now();
  const user = (n, name, email, faculty, phone, role = "student") => ({
    _id: `u${n}`, name, email, password: "Test@1234", phone, faculty, avatar: null, role,
  });
  const listing = (n, title, price, category, condition, seller, color, status = "available", days = n) => ({
    _id: `l${n}`,
    title,
    description: `${title}. Used by one student, in ${condition} condition. Meet on campus.`,
    price, category, condition, status,
    images: [pic(category, color)],
    seller,
    ratingAvg: 0,
    ratingCount: 0,
    createdAt: new Date(now - days * DAY).toISOString(),
  });
  const review = (n, listingId, reviewer, rating, comment, days) => ({
    _id: `r${n}`, listing: listingId, reviewer, rating, comment,
    createdAt: new Date(now - days * DAY).toISOString(),
  });

  const db = {
    users: [
      user(1, "Sara Ahmed", "sara@cu.edu.eg", "Engineering", "01012345678"),
      user(2, "Omar Hassan", "omar@cu.edu.eg", "Computer Science", "01123456789"),
      user(3, "Mona Ali", "mona@guc.edu.eg", "Pharmacy", "01234567890"),
      user(4, "Moderator", "mod@cu.edu.eg", "Administration", "01500000000", "moderator"),
    ],
    listings: [
      listing(1, "Calculus: Early Transcendentals", 350, "Books", "good", "u1", "#4a6b2f"),
      listing(2, "Casio fx-991EX Calculator", 400, "Electronics", "like new", "u1", "#8a5a2b"),
      listing(3, "Dell 24-inch Monitor", 1800, "Electronics", "good", "u2", "#3b5b7a"),
      listing(4, "Lab Coat (size M)", 120, "Supplies", "new", "u2", "#7a3b5b"),
      listing(5, "Data Structures Textbook", 260, "Books", "fair", "u3", "#5b5b5b", "sold"),
      listing(6, "Wireless Mouse", 150, "Electronics", "good", "u3", "#2b6b6b"),
    ],
    reviews: [
      review(1, "l1", "u2", 5, "Great condition, exactly as described. Easy meetup.", 6),
      review(2, "l1", "u3", 4, "Some highlighting inside but a fair price.", 3),
      review(3, "l3", "u1", 5, "Works perfectly, seller was very helpful.", 2),
    ],
    carts: [],
  };
  db.listings.forEach((l) => recalcRating(db, l._id));
  return db;
}

// ---------- storage (localStorage + in-memory fallback) ----------

let cache = null;

function loadDb() {
  if (cache) return cache;
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (raw) {
      cache = JSON.parse(raw);
      return cache;
    }
  } catch {
    /* corrupted or blocked storage: fall through to a fresh seed */
  }
  cache = seed();
  saveDb();
  return cache;
}

function saveDb() {
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(cache));
  } catch {
    /* quota / blocked: data still lives in memory for this tab */
  }
}

export function resetMockDb() {
  cache = seed();
  saveDb();
  tokenStorage.remove();
}
if (typeof window !== "undefined") window.resetMockDb = resetMockDb;

// ---------- helpers that mimic server behaviour ----------

const clone = (value) => JSON.parse(JSON.stringify(value));
const publicUser = ({ password: _password, ...rest }) => rest; // never send the password
const seller = (db, id) => {
  const u = db.users.find((x) => x._id === id);
  return u ? { _id: u._id, name: u.name, phone: u.phone, faculty: u.faculty, avatar: u.avatar } : null;
};

function requireUser(db) {
  const token = tokenStorage.get();
  const id = token?.startsWith("mock.") ? token.slice(5) : null;
  const user = db.users.find((u) => u._id === id);
  if (!user) throw new MockHttpError(401, "Not authorized, please log in.");
  return user;
}

function recalcRating(db, listingId) {
  const listing = db.listings.find((l) => l._id === listingId);
  if (!listing) return;
  const list = db.reviews.filter((r) => r.listing === listingId);
  listing.ratingCount = list.length;
  listing.ratingAvg = list.length
    ? Math.round((list.reduce((sum, r) => sum + r.rating, 0) / list.length) * 10) / 10
    : 0;
}

function getCartDoc(db, userId) {
  let cart = db.carts.find((c) => c.user === userId);
  if (!cart) {
    cart = { _id: `c_${userId}`, user: userId, items: [] };
    db.carts.push(cart);
  }
  return cart;
}

// Downscales the picked photo so it fits comfortably in localStorage.
async function shrinkToDataUrl(file, maxSize = 400) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.85);
}
// ---- requests (helpers) ----
const requestsOf = (db) => (db.requests ??= []); // old saved DBs don't have it yet

const party = (db, id, { showPhone }) => {
  const u = db.users.find((x) => x._id === id);
  if (!u) return null;
  return {
    _id: u._id, name: u.name, faculty: u.faculty, avatar: u.avatar,
    phone: showPhone ? u.phone : "", // phone only after accepted, only for the OTHER side
  };
};

function shapeRequest(db, r, viewerId) {
  const listing = db.listings.find((l) => l._id === r.listing);
  const isBuyer = r.buyer === viewerId;
  const isSeller = r.seller === viewerId;
  const reveal = ["accepted", "completed"].includes(r.status);
  return {
    ...clone(r),
    listing: listing
      ? { _id: listing._id, title: listing.title, price: listing.price, image: listing.images?.[0] ?? "", status: listing.status }
      : null,
    buyer: party(db, r.buyer, { showPhone: reveal && !isBuyer }),
    seller: party(db, r.seller, { showPhone: reveal && !isSeller }),
    isBuyer,
    isSeller,
  };
}

const SELLER_MOVES = { pending: ["accepted", "rejected"], accepted: ["completed"] };
const BUYER_MOVES = { pending: ["cancelled"], accepted: ["cancelled"] };

// ---------- the "endpoints" ----------

export const mockApi = {
  // POST /auth/register
  async register({ name, email, password }) {
    await wait();
    const db = loadDb();
    if (!name || !email || !password) throw new MockHttpError(400, "Name, email and password are required.");
    if (db.users.some((u) => u.email === email.toLowerCase())) {
      throw new MockHttpError(409, "This email is already registered.");
    }
    const user = {
      _id: `u${Date.now()}`, name, email: email.toLowerCase(), password,
      phone: "", faculty: "", avatar: null, role: "student",
    };
    db.users.push(user);
    saveDb();
    return { message: "Account created", user: publicUser(user) };
  },

  // POST /auth/login
  async login({ email, password }) {
    await wait();
    const db = loadDb();
    const user = db.users.find((u) => u.email === String(email).toLowerCase());
    if (!user || user.password !== password) throw new MockHttpError(401, "Incorrect email or password.");
    return { token: `mock.${user._id}`, user: publicUser(user) };
  },

  // GET /users/me
  async getMe() {
    await wait();
    return { user: publicUser(requireUser(loadDb())) };
  },

  // PUT /users/me
  async updateMe(patch) {
    await wait();
    const db = loadDb();
    const user = requireUser(db);
    for (const key of ["name", "phone", "faculty", "avatar"]) {
      if (patch[key] !== undefined) user[key] = patch[key];
    }
    saveDb();
    return { user: publicUser(user) };
  },

  // POST /upload   (multer: 5MB, jpg/png/webp, returns { url })
  async upload(file) {
    await wait();
    requireUser(loadDb());
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      throw new MockHttpError(400, "Only JPG, PNG or WEBP images are allowed.");
    }
    if (file.size > 5 * 1024 * 1024) throw new MockHttpError(413, "Image must be 5MB or smaller.");
    return { url: await shrinkToDataUrl(file) };
  },

  // GET /listings
  async getListings() {
    await wait();
    const db = loadDb();
    return {
      listings: clone(db.listings).map((l) => ({ ...l, seller: seller(db, l.seller) })),
    };
  },

  // GET /listings/:id   (seller is populated: name phone faculty avatar)
  async getListing(id) {
    await wait();
    const db = loadDb();
    const listing = db.listings.find((l) => l._id === id);
    if (!listing) throw new MockHttpError(404, "Listing not found.");
    return { listing: { ...clone(listing), seller: seller(db, listing.seller) } };
  },

  // DELETE /listings/:id   (owner or moderator only, otherwise 403)
  async deleteListing(id) {
    await wait();
    const db = loadDb();
    const user = requireUser(db);
    const listing = db.listings.find((l) => l._id === id);
    if (!listing) throw new MockHttpError(404, "Listing not found.");
    if (listing.seller !== user._id && user.role !== "moderator") {
      throw new MockHttpError(403, "You are not allowed to delete this listing.");
    }
    db.listings = db.listings.filter((l) => l._id !== id);
    db.reviews = db.reviews.filter((r) => r.listing !== id);
    // Carts are NOT cleaned on purpose: the real API's populate() returns
    // `listing: null` for deleted listings, and the UI must survive that.
    saveDb();
    return { message: "Listing deleted" };
  },

  // GET /cart   (populate('items.listing'): seller stays an id)
  async getCart() {
    await wait();
    const db = loadDb();
    const cart = getCartDoc(db, requireUser(db)._id);
    return {
      ...clone(cart),
      items: cart.items.map((item) => ({
        addedAt: item.addedAt,
        listing: clone(db.listings.find((l) => l._id === item.listing) ?? null),
      })),
    };
  },

  // POST /cart/add   body: { listingId }
  async addToCart(listingId) {
    await wait();
    const db = loadDb();
    const user = requireUser(db);
    const listing = db.listings.find((l) => l._id === listingId);
    if (!listing) throw new MockHttpError(404, "Listing not found.");
    if (listing.seller === user._id) throw new MockHttpError(400, "You can't add your own listing to the cart.");
    if (listing.status === "sold") throw new MockHttpError(400, "This listing has already been sold.");
    const cart = getCartDoc(db, user._id);
    if (cart.items.some((i) => i.listing === listingId)) {
      throw new MockHttpError(400, "This listing is already in your cart.");
    }
    cart.items.push({ listing: listingId, addedAt: new Date().toISOString() });
    saveDb();
    return { message: "Added to cart" };
  },

  // DELETE /cart/:listingId
  async removeFromCart(listingId) {
    await wait();
    const db = loadDb();
    const cart = getCartDoc(db, requireUser(db)._id);
    cart.items = cart.items.filter((i) => i.listing !== listingId);
    saveDb();
    return { message: "Removed from cart" };
  },

  // GET /listings/:id/reviews   (reviewer is populated: name avatar)
  async getReviews(listingId) {
    await wait();
    const db = loadDb();
    const listing = db.listings.find((l) => l._id === listingId);
    if (!listing) throw new MockHttpError(404, "Listing not found.");
    const reviews = db.reviews
      .filter((r) => r.listing === listingId)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .map((r) => {
        const u = db.users.find((x) => x._id === r.reviewer);
        return { ...r, reviewer: u ? { _id: u._id, name: u.name, avatar: u.avatar } : null };
      });
    return { reviews, ratingAvg: listing.ratingAvg, ratingCount: listing.ratingCount };
  },

  // POST /listings/:id/reviews   body: { rating, comment }
  async createReview(listingId, { rating, comment }) {
    await wait();
    const db = loadDb();
    const user = requireUser(db);
    const listing = db.listings.find((l) => l._id === listingId);
    if (!listing) throw new MockHttpError(404, "Listing not found.");
    if (listing.seller === user._id) throw new MockHttpError(403, "You can't review your own listing.");
    const stars = Number(rating);
    if (!Number.isInteger(stars) || stars < 1 || stars > 5) {
      throw new MockHttpError(400, "Rating must be a whole number from 1 to 5.");
    }
    if (String(comment ?? "").length > 500) throw new MockHttpError(400, "Comment must be 500 characters or fewer.");
    if (db.reviews.some((r) => r.listing === listingId && r.reviewer === user._id)) {
      // The real API will hit the unique index and answer with an error like this.
      throw new MockHttpError(409, "You already reviewed this listing.");
    }
    const review = {
      _id: `r${Date.now()}`, listing: listingId, reviewer: user._id,
      rating: stars, comment: String(comment ?? "").trim(), createdAt: new Date().toISOString(),
    };
    db.reviews.push(review);
    recalcRating(db, listingId);
    saveDb();
    return { review };
  },// GET /profile/me
  async getMyProfile() {
    await wait();
    const user = requireUser(loadDb());
    return { user: { ...publicUser(user), bio: user.bio ?? "" } };
  },

  // PUT /profile/me   body: { name, phone, faculty, bio, avatar }
  async updateMyProfile(patch) {
    await wait();
    const db = loadDb();
    const user = requireUser(db);
    if (!String(patch.name ?? "").trim()) throw new MockHttpError(400, "Name is required.");
    for (const key of ["name", "phone", "faculty", "avatar"]) {
      if (patch[key] !== undefined) user[key] = patch[key];
    }
    if (typeof patch.bio === "string") user.bio = patch.bio.trim().slice(0, 300);
    saveDb();
    return { user: { ...publicUser(user), bio: user.bio ?? "" } };
  },

  // GET /profile/:userId   (public: no email, no phone)
  async getPublicProfile(userId) {
    await wait();
    const db = loadDb();
    const user = db.users.find((u) => u._id === userId);
    if (!user) throw new MockHttpError(404, "User not found.");
    const mine = db.listings.filter((l) => l.seller === userId);
    const rated = mine.filter((l) => l.ratingCount > 0);
    const ratingAvg = rated.length
      ? Math.round((rated.reduce((s, l) => s + l.ratingAvg, 0) / rated.length) * 10) / 10
      : 0;
    return {
      id: user._id, name: user.name, faculty: user.faculty, bio: user.bio ?? "",
      avatar: user.avatar, memberSince: user.createdAt ?? new Date(Date.now() - 30 * DAY).toISOString(),
      listingsCount: mine.length, ratingAvg,
    };
  },

  // PUT /users/me/password   body: { currentPassword, newPassword }
  async changeMyPassword({ currentPassword, newPassword }) {
    await wait();
    const user = requireUser(loadDb());
    if (!currentPassword || !newPassword) {
      throw new MockHttpError(400, "Current password and new password are required.");
    }
    if (user.password !== currentPassword) {
      throw new MockHttpError(401, "Current password is incorrect.");
    }
    if (newPassword === currentPassword) {
      throw new MockHttpError(400, "New password must be different from current password.");
    }
    user.password = newPassword;
    saveDb();
    return { message: "Password updated successfully." };
  },

  // ---- requests ----

  // POST /requests   body: { listingIds, message }  -> { requests, skipped }
  async createRequests({ listingIds, message }) {
    await wait();
    const db = loadDb();
    const user = requireUser(db);
    if (!Array.isArray(listingIds) || listingIds.length === 0) {
      throw new MockHttpError(400, "listingIds must be a non-empty array.");
    }
    const text = String(message ?? "").trim().slice(0, 300);
    const created = [];
    const skipped = [];
    for (const listingId of new Set(listingIds.map(String))) {
      const skip = (reason) => skipped.push({ listingId, reason });
      const listing = db.listings.find((l) => l._id === listingId);
      if (!listing) { skip("Listing not found"); continue; }
      if (listing.seller === user._id) { skip("Your own listing"); continue; }
      if (listing.status !== "available") { skip("Not available"); continue; }
      const active = requestsOf(db).some(
        (r) => r.listing === listingId && r.buyer === user._id && ["pending", "accepted"].includes(r.status)
      );
      if (active) { skip("Already requested"); continue; }
      const now = new Date().toISOString();
      const request = {
        _id: `req${Date.now()}${created.length}`, listing: listingId, buyer: user._id,
        seller: listing.seller, message: text, status: "pending", createdAt: now, updatedAt: now,
      };
      requestsOf(db).push(request);
      created.push(request);
    }
    if (created.length === 0) {
      const err = new MockHttpError(400, "No request could be created.");
err.response.data.skipped = skipped; // the real server also sends this
throw err;
    }
    // like the server: requested listings leave the cart
    const cart = getCartDoc(db, user._id);
    const ids = created.map((r) => r.listing);
    cart.items = cart.items.filter((i) => !ids.includes(i.listing));
    saveDb();
    return { requests: created.map((r) => shapeRequest(db, r, user._id)), skipped };
  },

  // GET /requests/sent
  async getSentRequests() {
    await wait();
    const db = loadDb();
    const user = requireUser(db);
    return requestsOf(db)
      .filter((r) => r.buyer === user._id)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .map((r) => shapeRequest(db, r, user._id));
  },

  // GET /requests/received
  async getReceivedRequests() {
    await wait();
    const db = loadDb();
    const user = requireUser(db);
    return requestsOf(db)
      .filter((r) => r.seller === user._id)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .map((r) => shapeRequest(db, r, user._id));
  },

  // GET /requests/listing/:listingId/mine  -> request or null
  async getMyRequestForListing(listingId) {
    await wait();
    const db = loadDb();
    const user = requireUser(db);
    const mine = requestsOf(db)
      .filter((r) => r.listing === listingId && r.buyer === user._id)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))[0];
    return mine ? shapeRequest(db, mine, user._id) : null;
  },

  // PATCH /requests/:id/status   body: { status }
  async updateRequestStatus(id, status) {
    await wait();
    const db = loadDb();
    const user = requireUser(db);
    const request = requestsOf(db).find((r) => r._id === id);
    if (!request) throw new MockHttpError(404, "Request not found.");
    const isSeller = request.seller === user._id;
    const isBuyer = request.buyer === user._id;
    if (!isSeller && !isBuyer) throw new MockHttpError(403, "Not allowed.");

    const previous = request.status;
    const moves = isSeller ? SELLER_MOVES : BUYER_MOVES;
    if (!moves[previous]?.includes(status)) {
      throw new MockHttpError(400, `Cannot change status from ${previous} to ${status}.`);
    }
    const listing = db.listings.find((l) => l._id === request.listing);

    if (status === "accepted") {
      if (!listing || listing.status !== "available") {
        throw new MockHttpError(400, "This listing is no longer available.");
      }
      listing.status = "reserved";
      // the other pending requests for this listing are rejected automatically
      requestsOf(db).forEach((r) => {
        if (r._id !== id && r.listing === request.listing && r.status === "pending") r.status = "rejected";
      });
    }
    if (status === "completed" && listing) listing.status = "sold";
    if (previous === "accepted" && status === "cancelled" && listing?.status === "reserved") {
      listing.status = "available";
    }

    request.status = status;
    request.updatedAt = new Date().toISOString();
    if (status === "completed") request.completedAt = request.updatedAt;
    saveDb();
    return shapeRequest(db, request, user._id);
  },

};
