import type { Types } from "mongoose";
import type { ClerkUserData } from "./types/clerkData.types.js";
import { User } from "./user.model.js";

export const userRepository = {
  // ...existing methods (findByClerkId, upsertFromClerk, deleteByClerkId)

  findByUsername: (username: string) =>
    User.findOne({ username: username.toLowerCase() }).lean(),

  findOneAndUpdate: (clerkId: string, updateData: Record<string, any>) =>
    User.findOneAndUpdate(
      { clerkId: clerkId },
      { $set: updateData },
      { new: true },
    ).lean(),

  create: (userData: ClerkUserData) => User.create(userData),

  findByClerkId: (clerkId: string) => User.findOne({ clerkId: clerkId }).lean(),

  adjustFollowersCounts: (
    followerId: Types.ObjectId,
    followingId: Types.ObjectId,
    delta: 1 | -1,
  ) => {
    Promise.all([
      User.updateOne({ _id: followerId }, { $inc: { followingCount: delta } }),
      User.updateOne({ _id: followingId }, { $inc: { followersCount: delta } }),
    ]);
  },
};
