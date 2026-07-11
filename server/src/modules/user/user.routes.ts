import { Router } from "express";
import { getCurrentUser, getUserProfile, updateUserProfile } from "./user.controller.js";
import { authenticate } from "../../common/middlewares/authenticate.js";

const userRouter: Router = Router();

userRouter.get("/profile/:username", getUserProfile);
userRouter.get("/me", authenticate, getCurrentUser);
userRouter.put("/profile", authenticate, updateUserProfile);

export default userRouter;
