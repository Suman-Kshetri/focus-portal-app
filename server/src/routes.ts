import express, { Router } from "express";
import { followRouter } from "./modules/follow/follow.routes.js";
import userRouter from "./modules/user/user.routes.js";

const routes: express.Router = Router();

routes.use("/users", userRouter);
routes.use("/users", followRouter);

export default routes;
