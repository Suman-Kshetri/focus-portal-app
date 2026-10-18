import type { Types } from "mongoose";
import type { UserSchemaTypes } from "../user.model.js";

type UserDoc = UserSchemaTypes & { _id: Types.ObjectId };

export const UserProfileResponseDto = (user: UserDoc) => ({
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

export const CurrentUserResponseDto = (user: UserDoc) => ({
  ...UserProfileResponseDto(user),
  email: user.email,
  role: user.role,
});
