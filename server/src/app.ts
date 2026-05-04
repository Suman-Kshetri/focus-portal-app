import express from "express";
import cors from "cors";
import { clerkMiddleware } from "@clerk/express";
import {
  errorHandler,
  notFoundHandler,
} from "./common/middlewares/error-handler.js";
import routes from "./routes.js";

const app: express.Application = express();

app.use(cors());
app.use(express.json());

app.use(clerkMiddleware());

// app.get('/', (req, res) => {
//   res.send('Hello, World!');
// });

app.use(notFoundHandler);
app.use(errorHandler);

app.use("/api", routes);

export default app;
