import express from "express";
import cors from "cors";
import { errorHandler, notFoundHandler } from "./common/middlewares/error-handler.js";
import { arcjetProtect } from "./common/middlewares/arcjet-protect.js";
import routes from "./routes.js";
import connectDB from "./db/connection.js";
import { MAX_EDIT_REQUEST_BYTES } from "./modules/files/files.types.js";

const app: express.Application = express();

app.set("trust proxy", 1);

app.use(cors());
app.use(arcjetProtect); // reject blocked requests before parsing their bodies
app.use("/api/files", express.json({ limit: MAX_EDIT_REQUEST_BYTES }));
app.use(express.json()); // default 100kb everywhere else
app.get("/", (_req, res) => {
  res.send("Hello, World!");
});
app.use(
  "/api",
  async (_req, _res, next) => {
    try {
      await connectDB();
      next();
    } catch (error) {
      next(error);
    }
  },
  routes,
);
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
