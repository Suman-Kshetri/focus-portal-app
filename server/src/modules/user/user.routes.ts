import express from "express";
import {
  getCurrentUser,
  getUserProfile,
  syncUser,
  updateUserProfile,
} from "./user.controller.js";
import { authenticate } from "../../common/middlewares/authenticate.js";

const userRouter: express.Router = express.Router();

userRouter.get("/profile/:username", getUserProfile);

userRouter.get("/me", authenticate, getCurrentUser);
userRouter.post("/sync", authenticate, syncUser);
userRouter.put("/profile/", authenticate, updateUserProfile);

export default userRouter;
