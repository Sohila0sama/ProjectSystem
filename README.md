# ProjectSystem (Pickify)

A student marketplace where students can list items for sale, send purchase requests, save listings to a cart, and leave reviews after a purchase.

## Database Design (ERD)

The diagram below shows the seven collections in the database and how they connect: User, Profile, Listing, PurchaseRequest, Review, Cart, and CartItem.

![ERD](docs/Untitled.png)

## Project Structure

- `client`: the frontend of the application (React + Vite).
- `server`: the backend (Express + MongoDB), including the database models.
- `docs`: documentation, including the ERD image.

## Quick start

### Frontend only (no backend needed)

```bash
git pull origin main
cd client
npm install
cp .env.example .env      # on Windows PowerShell: copy .env.example .env
npm run dev
```

`.env` keeps `VITE_USE_MOCK=true`, so the site runs on fake data.
Demo accounts (password `Test@1234`): `sara@cu.edu.eg`, `omar@cu.edu.eg`, `mona@guc.edu.eg`, and `mod@cu.edu.eg` (moderator).

### Frontend with the real API

In `client/.env`:

```
VITE_USE_MOCK=false
VITE_API_URL=https://projectsystem-production-e3cd8a84.up.railway.app
```

Then **restart** `npm run dev`. Check the server first: open `<VITE_API_URL>/api/health`, it must show `{"ok":true}`.

### Backend

```bash
cd server
npm install
cp .env.example .env      # fill MONGO_URI, JWT_SECRET, Cloudinary keys
npm run dev
```

`CLIENT_URL` lists the websites allowed to call the API (CORS): comma separated, no spaces, no `/` at the end.
`http://localhost:<any port>` and this project's Vercel preview URLs are always allowed.

## Team rules

- Before you start: `git pull origin main`, then `npm install` (someone may have added packages).
- Before every PR: `npm run build` and `npm run lint` must pass in `client`.
- Never commit `.env`. A new variable goes into `.env.example` with a comment.
- Changing the shape of an API response? Tell the frontend team before merging. The only place that knows the server's JSON shape is `client/src/api/adapters.js` and `listingAdapters.js`.
- After every merge to `main`: wait for the Vercel redeploy, then test the live site yourself (Login, Register, Refresh on `/profile`).
- Reporting a problem? Send a screenshot of the browser **Console** and the **Network** tab, plus the URL you are on.

## Troubleshooting

| What you see | Why | Fix |
|---|---|---|
| `blocked by CORS policy` in the Console | The server doesn't allow your origin | Ask the backend (Fatma) to check `CLIENT_URL`, or work with `VITE_USE_MOCK=true` meanwhile |
| "Can't reach the server" on the page | The server is down, or CORS (see above) | Open `<VITE_API_URL>/api/health` |
| Nothing changes after editing `.env` | Vite reads `.env` only at start | Stop and run `npm run dev` again |
| Site runs on port 5174 / 5175 | An old `npm run dev` is still open | Close the old terminals (the site works on any port) |
| Suddenly logged out (401) | Your token expired | Log in again |
| 404 when refreshing a page on Vercel | Missing SPA rewrite | `client/vercel.json` has it; redeploy |
| White page / "module not found" after `git pull` | New packages were added | `npm install` in `client` and `server` |
| Register / Login works locally but not live | `VITE_API_URL` on Vercel points to the wrong place | Check Environment Variables in Vercel, then redeploy |

## Notes

- Each listing is a single item, so the cart does not store quantities.
- Contact details such as phone, faculty, bio, and avatar are stored in the Profile collection, not in User.
