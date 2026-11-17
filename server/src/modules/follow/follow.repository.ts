import { Types, type ClientSession } from "mongoose";
import { Follow } from "./follow.model.js";
import type { UserSchemaTypes } from "../user/user.model.js";

const isDuplicateKey = (err: unknown): boolean =>
  typeof err === "object" && err !== null && (err as { code?: number }).code === 11000;

export interface FollowRow {
  followId: Types.ObjectId;
  user: UserSchemaTypes | null; // null if account deleted
}

const cursorFilter = (cursor?: string) =>
  cursor ? { _id: { $lt: new Types.ObjectId(cursor) } } : {};

const SUMMARY_FIELDS = "username firstName lastName profilePicture bio";

export const followRepository = {
  // true = new follow created, false = already following
  async create(
    follower: Types.ObjectId,
    following: Types.ObjectId,
    session?: ClientSession | null,
  ): Promise<boolean> {
    try {
      const follow = new Follow({ follower, following });
      await (session ? follow.save({ session }) : follow.save());
      return true;
    } catch (error) {
      if (!session && isDuplicateKey(error)) {
        return false;
      }
      throw error;
    }
  },

  // true = follow removed, false = not following
  async remove(
    follower: Types.ObjectId,
    following: Types.ObjectId,
    session?: ClientSession | null,
  ): Promise<boolean> {
    const { deletedCount } = await Follow.deleteOne(
      { follower, following },
      session ? { session } : {},
    );
    return deletedCount === 1;
  },

  async exists(
    follower: Types.ObjectId,
    following: Types.ObjectId,
    session?: ClientSession | null,
  ): Promise<boolean> {
    const query = Follow.exists({ follower, following });
    return (await (session ? query.session(session) : query)) !== null;
  },

  // fetching limit + 1 rows so service can determine if there are more rows to fetch or pages exists
  async findFollowers(
    userId: Types.ObjectId,
    limit: number,
    cursor?: string,
  ): Promise<FollowRow[]> {
    const rows = await Follow.find({ following: userId, ...cursorFilter(cursor) })
      .sort({ _id: -1 })
      .limit(limit + 1)
      .populate<{ follower: UserSchemaTypes | null }>("follower", SUMMARY_FIELDS)
      .lean();

    return rows.map((row) => ({
      followId: row._id,
      user: row.follower,
    }));
  },

  async findFollowing(
    userId: Types.ObjectId,
    limit: number,
    cursor?: string,
  ): Promise<FollowRow[]> {
    const rows = await Follow.find({ follower: userId, ...cursorFilter(cursor) })
      .sort({ _id: -1 })
      .limit(limit + 1)
      .populate<{ following: UserSchemaTypes | null }>("following", SUMMARY_FIELDS)
      .lean();

    return rows.map((row) => ({
      followId: row._id,
      user: row.following,
    }));
  },

  findFollowingIds: (userId: Types.ObjectId) =>
    Follow.find({ follower: userId }).distinct("following"),
};
