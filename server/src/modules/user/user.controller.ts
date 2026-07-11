import { ApiResponse } from "../../utils/api-response.js";
import asyncHandler from "../../utils/async-handler.js";
import { getUserId } from "../../utils/get-user-id.js";
import { userService } from "./user.service.js";
import { updateProfileBody } from "./user.validation.js";

export const getUserProfile = asyncHandler(async (req, res) => {
  const profile = await userService.getPublicProfile(req.params.username as string);
  res.status(200).json(new ApiResponse(200, profile, "Profile fetched"));
});

export const updateUserProfile = asyncHandler(async (req, res) => {
  const data = updateProfileBody.parse(req.body);
  const profile = await userService.updateUser(getUserId(req), data);
  res.status(200).json(new ApiResponse(200, profile, "Profile updated"));
});

export const getCurrentUser = asyncHandler(async (req, res) => {
  const user = await userService.getUserProfile(getUserId(req));
  res.status(200).json(new ApiResponse(200, user, "Current user fetched"));
});
