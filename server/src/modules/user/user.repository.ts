import type { ClientSession, Types } from "mongoose";
import { User } from "./user.model.js";

export interface NewUser {
  googleId: string;
  email: string;
  firstName: string;
  lastName: string;
  username: string;
  profilePicture: string;
}

export const userRepository = {
  findById: (id: string) => User.findById(id).lean(),

  findByUsername: (username: string) => User.findOne({ username: username.toLowerCase() }).lean(),

  findByGoogleId: (googleId: string) => User.findOne({ googleId }).lean(),

  findByEmail: (email: string) => User.findOne({ email }).lean(),

  create: async (data: NewUser) => (await User.create(data)).toObject(),

  linkGoogleId: (id: Types.ObjectId, googleId: string) =>
    User.findOneAndUpdate(
      { _id: id, googleId: { $exists: false } },
      { $set: { googleId } },
      { returnDocument: "after" },
    ).lean(),

  updateById: (id: string, updateData: Record<string, unknown>) =>
    User.findByIdAndUpdate(
      id,
      { $set: updateData },
      { returnDocument: "after", runValidators: true },
    ).lean(),

  adjustFollowersCounts: async (
    followerId: Types.ObjectId,
    followingId: Types.ObjectId,
    delta: 1 | -1,
    session?: ClientSession | null,
  ) => {
    const updateFollower = () =>
      User.updateOne(
        { _id: followerId },
        { $inc: { followingCount: delta } },
        session ? { session } : {},
      );
    const updateFollowing = () =>
      User.updateOne(
        { _id: followingId },
        { $inc: { followersCount: delta } },
        session ? { session } : {},
      );

    if (session) {
      await updateFollower();
      await updateFollowing();
      return;
    }
    await Promise.all([updateFollower(), updateFollowing()]);
  },
};
