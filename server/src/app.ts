import express from "express";
import cors from "cors";
import { clerkMiddleware } from "@clerk/express";
import { errorHandler, notFoundHandler } from "./common/middlewares/error-handler.js";
import routes from "./routes.js";
import { arcjetProtect } from "./common/middlewares/arcjet-protect.js";
import { clerkWebhook } from "./modules/user/clerk.webhook.js";

const app: express.Application = express();

app.post("/api/webhooks/clerk", express.raw({ type: "application/json" }), clerkWebhook);
app.use(cors());
app.use(express.json());

app.use(clerkMiddleware());
app.use(arcjetProtect);
app.get("/", (req, res) => {
  res.send("Hello, World!");
});
app.use("/api", routes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
