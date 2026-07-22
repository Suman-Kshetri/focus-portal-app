import express from "express";
import cors from "cors";
import { errorHandler, notFoundHandler } from "./common/middlewares/error-handler.js";
import { arcjetProtect } from "./common/middlewares/arcjet-protect.js";
import routes from "./routes.js";

const app: express.Application = express();

app.set("trust proxy", 1);

app.use(cors());
app.use(express.json());
app.use(arcjetProtect);
app.get("/", (_req, res) => {
  res.send("Hello, World!");
});
app.use("/api", routes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
