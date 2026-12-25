import express, { Router } from "express";
import {
  followUser,
  getFollowers,
  getFollowing,
  getFollowStatus,
  unfollowUser,
} from "./follow.controller.js";
import { authenticate } from "../../common/middlewares/authenticate.js";

export const followRouter: express.Router = Router();

followRouter.get("/:username/followers", getFollowers);
followRouter.get("/:username/following", getFollowing);

followRouter.get("/:username/follow", authenticate, getFollowStatus);
followRouter.post("/:username/follow", authenticate, followUser);
followRouter.delete("/:username/follow", authenticate, unfollowUser);
