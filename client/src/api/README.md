# API layer (client/src/api)

Everything the React app says to the server goes through this folder.
Pages never call `axios`/`fetch` directly and never read raw `_id` fields.

```
client.js         same thing under the name the lead uses: request("/api/users/me", { method, body })
api.js            the axios instance: base URL + "Authorization: Bearer <token>" on every request,
                  auto-logout on 401, and getErrorMessage(err) -> one sentence for the user
config.js         API_URL, USE_MOCK, assetUrl() (turns "/uploads/a.png" into a full URL)
token.js          saves the JWT (localStorage, with in-memory fallback)
adapters.js       the ONLY file that knows the shape of the server's JSON (-> clean objects with `id`)
auth.js           registerRequest, loginRequest, fetchMe, updateMeRequest
upload.js         uploadImage(file), uploadImages(files) (up to 5), validateImageFile(file)
listings.js       getListings, getListing, deleteListing
cart.js           getCart, addToCart, removeFromCart
reviews.js        getReviews, createReview
mock/             fake in-browser server so the UI works before the backend is ready
```

## Real server or mock?

Create `client/.env` (it is git-ignored; see `.env.example`):

```
VITE_API_URL=http://localhost:5000       # "/api" at the end is optional; port must match the server
VITE_USE_MOCK=false                      # true = fake data, no backend needed
```

Restart `npm run dev` after changing it. In mock mode, demo accounts (password `Test@1234`):
`sara@cu.edu.eg`, `omar@cu.edu.eg`, `mona@guc.edu.eg`, `mod@cu.edu.eg` (moderator).
Run `resetMockDb()` in the browser console to restore the demo data.

## Using it from a page

```jsx
import { useAuth } from "../context/useAuth";     // user, isAuthenticated, login, logout, updateUser
import { useCart } from "../context/useCart";     // items, count, total, addToCart, removeFromCart
import { getErrorMessage } from "../api/api";
import { getListing } from "../api/listings";

try {
  const listing = await getListing(id);           // { id, title, price, image, sellerId, seller, ... }
} catch (err) {
  setError(getErrorMessage(err));                 // friendly text, also for network/timeouts
}
```

Ready-made components: `<AddToCartButton listing={listing} />`,
`<DeleteListingButton listing={listing} />`, `<ReviewsSection listingId={listing.id} sellerId={listing.sellerId} />`.
For the listing form: `uploadImage(file)` returns the URL to store in `images`.

## Things to confirm with the backend owner

1. Server port / base URL (`VITE_API_URL`).
2. multer field name for `POST /upload` (we send `image`, change `UPLOAD_FIELD_NAME` in `upload.js`).
3. JSON shapes. The adapters accept the common variants (`{token,user}`, flat user, `{data: ...}`,
   `{cart}`, bare arrays, reviewer under `reviewer`/`user`/`author`). If something is still
   missing, fix it in `adapters.js` only.
4. Whether `comment` is required on reviews (the form currently requires 3-500 characters,
   see `utils/reviewValidation.js`).
