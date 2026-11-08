import { ApiError } from "../../common/errors/api-error.js";
import { ApiResponse } from "../../utils/api-response.js";
import asyncHandler from "../../utils/async-handler.js";
import { getUserId } from "../../utils/get-user-id.js";
import { uploadImageBuffers } from "../../utils/imageStorage.js";
import { userService } from "./user.service.js";
import { deleteImageBody, updateProfileBody } from "./user.validation.js";

export const getUserProfile = asyncHandler(async (req, res) => {
  const profile = await userService.getPublicProfile(req.params.username as string);
  res.status(200).json(new ApiResponse(200, profile, "Profile fetched"));
});

export const getCurrentUser = asyncHandler(async (req, res) => {
  const user = await userService.getUserProfile(getUserId(req));
  res.status(200).json(new ApiResponse(200, user, "Current user fetched"));
});

export const updateUserProfile = asyncHandler(async (req, res) => {
  const data = updateProfileBody.parse(req.body);
  const profile = await userService.updateUser(getUserId(req), data);
  res.status(200).json(new ApiResponse(200, profile, "Profile updated"));
});

export const uploadUserImage = asyncHandler(async (req, res) => {
  const file = req.file;
  if (!file?.mimetype.startsWith("image/")) throw new ApiError(400, "An image is required");

  const [url] = await uploadImageBuffers([file], `users/${getUserId(req)}`);
  res.status(200).json(new ApiResponse(200, { url }, "Image uploaded"));
});

export const deleteUserImage = asyncHandler(async (req, res) => {
  const { url } = deleteImageBody.parse(req.body);
  await userService.deleteUnusedImage(getUserId(req), url);
  res.status(200).json(new ApiResponse(200, null, "Image deleted"));
});
