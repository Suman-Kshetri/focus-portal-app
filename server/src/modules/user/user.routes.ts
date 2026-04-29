import express from "express";
import { getUserProfile, updateUserProfile } from "./user.controller.js";
import { authenticate } from "../../common/middlewares/authenticate.js";

const userRouter: express.Router = express.Router();

userRouter.post("/profile/:username", getUserProfile);
userRouter.get("/profile/", authenticate, updateUserProfile);

export default userRouter;
