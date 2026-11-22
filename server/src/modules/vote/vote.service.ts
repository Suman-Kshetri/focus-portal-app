import { Types, type ClientSession } from "mongoose";
import { notificationService } from "../notification/notification.service.js";
import type { VoteTargetType } from "./vote.model.js";
import { answerRepository } from "../answer/answer.repository.js";
import { questionRepository } from "../queston/question.repository.js";
import { voteRepository } from "./vote.repository.js";
import type { VoteState } from "../../types/question.types.js";
import { ApiError } from "../../common/errors/api-error.js";
import { withTransaction } from "../../db/transaction.js";

interface Votable {
  findMeta(
    id: string,
    session?: ClientSession | null,
  ): Promise<{
    author: Types.ObjectId;
    votesScore: number;
    question?: Types.ObjectId; // set on answers only
  } | null>;
  incVotesScore(id: string, delta: number, session?: ClientSession | null): Promise<number | null>;
}

const TARGETS: Record<VoteTargetType, Votable> = {
  Question: questionRepository,
  Answer: answerRepository,
};

export interface VoteResult {
  votesScore: number;
  myVote: VoteState;
  upvotes: number;
  downvotes: number;
}

export const voteService = {
  async cast(
    viewerId: string,
    targetType: VoteTargetType,
    targetId: string,
    value: VoteState,
  ): Promise<VoteResult> {
    const target = TARGETS[targetType];

    return withTransaction(async (session) => {
      const meta = await target.findMeta(targetId, session);
      if (!meta) throw new ApiError(404, `${targetType} not found`);
      if (meta.author.toString() === viewerId) {
        throw new ApiError(403, "You cannot vote on your own post");
      }

      const previous =
        value === 0
          ? await voteRepository.remove(viewerId, targetType, targetId, session)
          : await voteRepository.upsert(viewerId, targetType, targetId, value, session);

      const delta = value - previous;
      // Always write the score, including a zero delta, so concurrent voters conflict and the
      // returned score is never an unchanged snapshot from before another vote committed.
      const votesScore = await target.incVotesScore(targetId, delta, session);
      if (votesScore === null) throw new ApiError(404, `${targetType} not found`);

      // Only upvotes notify; a downvote or a removed vote takes the notification back
      const id = new Types.ObjectId(targetId);
      const params = {
        from: new Types.ObjectId(viewerId),
        to: meta.author,
        ...(meta.question ? { question: meta.question, answer: id } : { question: id }),
      };
      await (value === 1
        ? notificationService.notifyVote(params, session)
        : notificationService.removeVote(params, session));

      const counts = await voteRepository.countForTargets(targetType, [targetId], session);
      const { upvotes, downvotes } = counts.get(targetId) ?? { upvotes: 0, downvotes: 0 };

      return { votesScore, myVote: value, upvotes, downvotes };
    });
  },
};
