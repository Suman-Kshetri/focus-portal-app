import { Types, type ClientSession } from "mongoose";
import { Vote, type VoteTargetType } from "./vote.model.js";
import type { VoteState, VoteValue } from "../../types/question.types.js";

export type VoteCounts = { upvotes: number; downvotes: number };

const DUPLICATE_KEY = 11000;

const isDuplicateKey = (error: unknown): boolean =>
  typeof error === "object" &&
  error !== null &&
  (error as { code?: number }).code === DUPLICATE_KEY;

export const voteRepository = {
  upsert: async (
    user: string,
    targetType: VoteTargetType,
    target: string,
    value: VoteValue,
    session?: ClientSession | null,
  ): Promise<VoteState> => {
    const run = () =>
      Vote.findOneAndUpdate(
        { user, targetType, target },
        { $set: { value } },
        { upsert: true, new: false, ...(session ? { session } : {}) },
      )
        .lean()
        .exec();

    if (session) {
      const previous = await run();
      return (previous?.value as VoteValue | undefined) ?? 0;
    }
    try {
      const previous = await run();
      return (previous?.value as VoteValue | undefined) ?? 0;
    } catch (error) {
      if (!isDuplicateKey(error)) throw error;
      const previous = await run();
      return (previous?.value as VoteValue | undefined) ?? 0;
    }
  },

  /** Removes the viewer's vote and returns what it was (0 if there was none). */
  remove: async (
    user: string,
    targetType: VoteTargetType,
    target: string,
    session?: ClientSession | null,
  ): Promise<VoteState> => {
    const query = Vote.findOneAndDelete({ user, targetType, target }).lean();
    const previous = await (session ? query.session(session) : query).exec();
    return (previous?.value as VoteValue | undefined) ?? 0;
  },

  /** One query for a whole page: targetId -> viewer's vote. */
  findForTargets: async (
    user: string,
    targetType: VoteTargetType,
    targets: string[],
  ): Promise<Map<string, VoteValue>> => {
    if (targets.length === 0) return new Map();
    const votes = await Vote.find({
      user,
      targetType,
      target: { $in: targets.map((target) => new Types.ObjectId(target)) },
    })
      .select("target value")
      .lean()
      .exec();
    return new Map(votes.map((vote) => [vote.target.toString(), vote.value as VoteValue]));
  },

  /** Up and down totals for many targets in one query. Targets without votes are absent. */
  countForTargets: async (
    targetType: VoteTargetType,
    targets: string[],
    session?: ClientSession | null,
  ): Promise<Map<string, VoteCounts>> => {
    if (targets.length === 0) return new Map();
    const query = Vote.aggregate<{ _id: Types.ObjectId } & VoteCounts>([
      {
        $match: {
          targetType,
          target: { $in: targets.map((target) => new Types.ObjectId(target)) },
        },
      },
      {
        $group: {
          _id: "$target",
          upvotes: { $sum: { $cond: [{ $eq: ["$value", 1] }, 1, 0] } },
          downvotes: { $sum: { $cond: [{ $eq: ["$value", -1] }, 1, 0] } },
        },
      },
    ]);
    if (session) query.session(session);
    const rows = await query.exec();
    return new Map(
      rows.map(({ _id, upvotes, downvotes }) => [_id.toString(), { upvotes, downvotes }]),
    );
  },

  deleteForTargets: (
    targetType: VoteTargetType,
    targets: string[],
    session?: ClientSession | null,
  ) =>
    targets.length === 0
      ? Promise.resolve()
      : Vote.deleteMany(
          {
            targetType,
            target: { $in: targets.map((target) => new Types.ObjectId(target)) },
          },
          session ? { session } : {},
        ).exec(),
};
