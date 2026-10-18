import { Router } from "express";
import multer from "multer";
import { authenticate } from "../../common/middlewares/authenticate.js";
import {
  getCurrentUser,
  getUserProfile,
  updateUserProfile,
  uploadUserImage,
} from "./user.controller.js";

const userRouter: Router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 4 * 1024 * 1024 } });

userRouter.get("/profile/:username", getUserProfile);
userRouter.get("/me", authenticate, getCurrentUser);
userRouter.put("/profile", authenticate, updateUserProfile);
userRouter.post("/upload", authenticate, upload.single("image"), uploadUserImage);

export default userRouter;
