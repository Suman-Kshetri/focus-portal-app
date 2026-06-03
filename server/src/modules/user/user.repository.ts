import type { Types } from "mongoose";
import type { ClerkUserData } from "./types/clerkData.types.js";
import { User } from "./user.model.js";

export const userRepository = {
  findByUsername: (username: string) => User.findOne({ username: username.toLowerCase() }).lean(),

  findByClerkId: (clerkId: string) => User.findOne({ clerkId }).lean(),

  findOneAndUpdate: (clerkId: string, updateData: Record<string, unknown>) =>
    User.findOneAndUpdate(
      { clerkId },
      { $set: updateData },
      { returnDocument: "after", runValidators: true },
    ).lean(),

  upsertFromClerk: ({ clerkId, email, ...profile }: ClerkUserData) =>
    User.findOneAndUpdate(
      { clerkId },
      // $setOnInsert keeps profile edits made in your app from being overwritten
      { $set: { email }, $setOnInsert: profile },
      { upsert: true, returnDocument: "after", setDefaultsOnInsert: true, runValidators: true },
    ).lean(),

  deleteByClerkId: (clerkId: string) => User.deleteOne({ clerkId }),

  adjustFollowersCounts: async (
    followerId: Types.ObjectId,
    followingId: Types.ObjectId,
    delta: 1 | -1,
  ) => {
    await Promise.all([
      User.updateOne({ _id: followerId }, { $inc: { followingCount: delta } }),
      User.updateOne({ _id: followingId }, { $inc: { followersCount: delta } }),
    ]);
  },
};
