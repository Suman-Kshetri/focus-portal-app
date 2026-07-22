import { Types } from "mongoose";
import { notificationService } from "../notification/notification.service.js";
import type { VoteTargetType } from "./vote.model.js";
import { answerRepository } from "../answer/answer.repository.js";
import { questionRepository } from "../queston/question.repository.js";
import { voteRepository } from "./vote.repository.js";
import type { VoteState } from "../../types/question.types.js";
import { ApiError } from "../../common/errors/api-error.js";

interface Votable {
  findMeta(id: string): Promise<{
    author: Types.ObjectId;
    votesScore: number;
    question?: Types.ObjectId; // set on answers only
  } | null>;
  incVotesScore(id: string, delta: number): Promise<number | null>;
}

const TARGETS: Record<VoteTargetType, Votable> = {
  Question: questionRepository,
  Answer: answerRepository,
};

export interface VoteResult {
  votesScore: number;
  myVote: VoteState;
}

export const voteService = {
  async cast(
    viewerId: string,
    targetType: VoteTargetType,
    targetId: string,
    value: VoteState,
  ): Promise<VoteResult> {
    const target = TARGETS[targetType];

    const meta = await target.findMeta(targetId);
    if (!meta) throw new ApiError(404, `${targetType} not found`);
    if (meta.author.toString() === viewerId) {
      throw new ApiError(403, "You cannot vote on your own post");
    }

    const previous =
      value === 0
        ? await voteRepository.remove(viewerId, targetType, targetId)
        : await voteRepository.upsert(viewerId, targetType, targetId, value);

    const delta = value - previous;
    if (delta === 0) return { votesScore: meta.votesScore, myVote: value };

    const votesScore = await target.incVotesScore(targetId, delta);

    // Only upvotes notify; a downvote or a removed vote takes the notification back
    const id = new Types.ObjectId(targetId);
    const params = {
      from: new Types.ObjectId(viewerId),
      to: meta.author,
      ...(meta.question ? { question: meta.question, answer: id } : { question: id }),
    };
    await (value === 1
      ? notificationService.notifyVote(params)
      : notificationService.removeVote(params));

    return { votesScore: votesScore ?? meta.votesScore + delta, myVote: value };
  },
};
