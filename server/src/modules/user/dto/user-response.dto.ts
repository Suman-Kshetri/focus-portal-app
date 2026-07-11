import type { Types } from "mongoose";
import type { UserSchemaTypes } from "../user.model.js";

export const UserProfileResponseDto = (user: UserSchemaTypes & { _id: Types.ObjectId }) => ({
  id: String(user._id),
  username: user.username,
  firstName: user.firstName,
  lastName: user.lastName,
  profilePicture: user.profilePicture,
  bannerImage: user.bannerImage,
  bio: user.bio,
  location: user.location,
  followersCount: user.followersCount,
  followingCount: user.followingCount,
  createdAt: user.createdAt,
});

export const CurrentUserResponseDto = (user: UserSchemaTypes & { _id: Types.ObjectId }) => ({
  ...UserProfileResponseDto(user),
  role: user.role,
});
