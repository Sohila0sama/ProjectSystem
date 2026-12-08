import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import routes from "./routes/index.js";
import ApiError from "./utils/ApiError.js";
import { notFound, errorHandler } from "./middleware/errorHandler.js";

const app = express();

// Render (and most hosts) sit behind a proxy; without this the rate limiter sees one IP for everybody.
app.set("trust proxy", 1);

// Exact origins from CLIENT_URL (comma separated, no trailing "/", no spaces), e.g.
//   CLIENT_URL=https://project-system-tqyz.vercel.app
const allowedOrigins = String(process.env.CLIENT_URL || "")
  .split(",")
  .map((s) => s.trim().replace(/\/+$/, ""))
  .filter(Boolean);

// Always allowed, so nobody on the team ever hits a CORS error again:
//   - the dev server on ANY local port (Vite jumps to 5174, 5175... when 5173 is busy)
//   - Vercel preview deployments of this project
// Set ALLOW_DEV_ORIGINS=false on the server to turn this off.
const allowDevOrigins = process.env.ALLOW_DEV_ORIGINS !== "false";
const isDevOrigin = (origin) =>
  allowDevOrigins &&
  (/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin) ||
    /^https:\/\/project-system-[a-z0-9-]+\.vercel\.app$/.test(origin));

app.use(helmet());
app.use(
  cors({
    origin: (origin, callback) => {
      if (
        !origin ||
        allowedOrigins.length === 0 ||
        allowedOrigins.includes(origin) ||
        isDevOrigin(origin)
      ) {
        return callback(null, true);
      }
      return callback(new ApiError(403, "Not allowed by CORS"));
    },
  })
);
app.use(express.json({ limit: "1mb" }));

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many attempts. Please try again later." },
});
app.use("/api/auth/login", authLimiter);
app.use("/api/auth/register", authLimiter);

app.use("/api", routes);
app.use(notFound);
app.use(errorHandler);

export default app;
