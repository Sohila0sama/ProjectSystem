import express from "express";
import cors from "cors";
import routes from "./routes/index.js";
import { notFound, errorHandler } from "./middleware/errorHandler.js";

const app = express();
app.use(cors({ origin: process.env.CLIENT_URL }));
app.use(express.json());
app.use("/api", routes);
app.use(notFound);
app.use(errorHandler);
app.use('/api/cart', cartRoutes);

export default app;
