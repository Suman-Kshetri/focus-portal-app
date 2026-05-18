import { clerkClient } from "@clerk/express";
import { ApiResponse } from "../../utils/api-response.js";
import asyncHandler from "../../utils/async-handler.js";
import { getUserId } from "../../utils/get-user-id.js";
import { userService } from "./user.service.js";
import { ApiError } from "../../common/errors/api-error.js";
import type { ClerkUserData } from "./types/clerkData.types.js";
import { updateProfileBody } from "./user.validation.js";

export const getUserProfile = asyncHandler(async (req, res) => {
  const profile = await userService.getPublicProfile(req.params.username as string);
  res.status(200).json(new ApiResponse(200, profile, "Profile fetched"));
});

export const updateUserProfile = asyncHandler(async (req, res) => {
  const clerkId = getUserId(req);
  const data = updateProfileBody.parse(req.body);

  const profile = await userService.updateUser(clerkId, data);
  res.status(200).json(new ApiResponse(200, profile, "Profile updated"));
});

export const syncUser = asyncHandler(async (req, res) => {
  const clerkId = getUserId(req);

  const existingUser = await userService.getPublicProfile(clerkId);

  if (existingUser) {
    return res.status(200).json(new ApiResponse(200, existingUser, "User already exists"));
  }

  //create new user in clerk data
  const clerkUser = await clerkClient.users.getUser(clerkId);

  const primaryEmail = clerkUser.emailAddresses.find(
    (email) => email.id === clerkUser.primaryEmailAddressId,
  );

  if (!primaryEmail) {
    throw new ApiError(400, "Primary email not found");
  }

  const email = primaryEmail.emailAddress;
  const username = email.split("@")[0];
  if (!username) {
    throw new ApiError(400, "Unable to generate username");
  }

  const userData: ClerkUserData = {
    clerkId: clerkId,
    email: email,
    firstName: clerkUser.firstName ?? "",
    lastName: clerkUser.lastName ?? "",
    username: username,
    profilePicture: clerkUser.imageUrl ?? "",
  };
  const profile = await userService.createUser(userData);

  res.status(201).json(new ApiResponse(201, profile, "User created"));
});

export const getCurrentUser = asyncHandler(async (req, res) => {
  const clerkId = getUserId(req);

  const user = await userService.getUserProfile(clerkId);
  res.status(200).json(new ApiResponse(200, user, "Current user fetched"));
});
