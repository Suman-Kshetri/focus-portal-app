import { ApiResponse } from "../../utils/api-response.js";
import asyncHandler from "../../utils/async-handler.js";
import { getUserId } from "../../utils/get-user-id.js";
import { userService } from "./user.service.js";

export const getUserProfile = asyncHandler(async (req, res) => {
  const profile = await userService.getPublicProfile(
    req.params.username as string,
  );
  res.status(200).json(new ApiResponse(200, profile, "Profile fetched"));
});

export const updateUserProfile = asyncHandler(async (req, res) => {
  const clerkId = getUserId(req);

  const profile = await userService.updateUser(clerkId, req.body);
  res.status(200).json(new ApiResponse(200, profile, "Profile updated"));
});
