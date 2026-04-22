import express from "express";
import cors from "cors";
import { clerkMiddleware } from "@clerk/express";
import userRouter from "./modules/user/user.routes.js";
import { errorHandler, notFoundHandler } from "./common/middlewares/error-handler.js";
const app: express.Application = express();

app.use(cors());
app.use(express.json());

app.use(clerkMiddleware());

// app.get('/', (req, res) => {
//   res.send('Hello, World!');
// });

app.use('/api/user', userRouter)
app.use(notFoundHandler);
app.use(errorHandler);

export default app;