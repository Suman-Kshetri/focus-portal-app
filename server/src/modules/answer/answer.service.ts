import { Types, type QueryFilter } from "mongoose";
import { notificationService } from "../notification/notification.service.js";
import type { AnswerSchemaTypes } from "./answer.model.js";
import { toAnswerDTO } from "../queston/dto/question.presenter.js";
import { answerRepository } from "./answer.repository.js";
import { questionRepository } from "../queston/question.repository.js";
import { voteRepository } from "../vote/vote.repository.js";
import type { AnswerDTO, AnswerRecord, PageResult, Viewer } from "../../types/question.types.js";
import { ApiError } from "../../common/errors/api-error.js";
import { decodeKeyset, encodeKeyset, keysetFilter } from "../../utils/cursor.js";
import type { ListAnswersQuery } from "../queston/question.validator.js";

const questionNotFound = () => new ApiError(404, "Question not found");
const answerNotFound = () => new ApiError(404, "Answer not found");

const toDTOs = async (
  viewer: Viewer,
  records: AnswerRecord[],
  acceptedAnswerId: string | null,
): Promise<AnswerDTO[]> => {
  const votes = await voteRepository.findForTargets(
    viewer.id,
    "Answer",
    records.map((record) => record._id.toString()),
  );
  return records.map((record) =>
    toAnswerDTO(record, acceptedAnswerId, votes.get(record._id.toString()) ?? 0),
  );
};

/** Removes the notification sent for the previously accepted answer, if any. */
const retractAccepted = async (question: {
  _id: Types.ObjectId;
  author: Types.ObjectId;
  acceptedAnswer?: Types.ObjectId | null;
}) => {
  if (!question.acceptedAnswer) return;
  const previous = await answerRepository.findMeta(question.acceptedAnswer.toString());
  if (!previous) return;
  await notificationService.removeAcceptedAnswer({
    from: question.author,
    to: previous.author,
    question: question._id,
    answer: previous._id,
  });
};

export const answerService = {
  async listMine(viewer: Viewer, limit: number, cursor?: string) {
    const rows = await answerRepository.findMyAnswers(viewer.id, limit, cursor);
    const hasMore = rows.length > limit;
    const page = hasMore ? rows.slice(0, limit) : rows;
    const last = page[page.length - 1];
    return {
      items: page.map((row) => ({
        id: row._id.toString(),
        body: row.body,
        votesScore: row.votesScore,
        createdAt: row.createdAt,
        updatedAt: row.updatedAt,
        question: row.question
          ? { id: row.question._id.toString(), title: row.question.title }
          : null,
      })),
      nextCursor: hasMore && last ? last._id.toString() : null,
    };
  },

  async create(viewer: Viewer, questionId: string, body: string): Promise<AnswerDTO> {
    const question = await questionRepository.findMeta(questionId);
    if (!question) throw questionNotFound();

    const created = await answerRepository.create({
      question: questionId,
      author: viewer.id,
      body,
    });
    const [record] = await Promise.all([
      answerRepository.findRecordById(created._id.toString()),
      questionRepository.incAnswersCount(questionId, 1),
      // A failed notification must not fail a saved answer (a retry would post it twice).
      notificationService
        .notifyAnswer({
          from: new Types.ObjectId(viewer.id),
          to: question.author,
          question: question._id,
          answer: created._id,
        })
        .catch((e) => console.error("Answer notification failed:", e)),
    ]);
    if (!record) throw answerNotFound();
    const [dto] = await toDTOs(viewer, [record], question.acceptedAnswer?.toString() ?? null);
    return dto as AnswerDTO;
  },

  /**
   * Accepted answer first (page 1 only), then the rest by votes desc / oldest first.
   * The accepted one is excluded from the keyset query so it never repeats on later pages.
   */
  async list(
    viewer: Viewer,
    questionId: string,
    query: ListAnswersQuery,
  ): Promise<PageResult<AnswerDTO>> {
    const question = await questionRepository.findMeta(questionId);
    if (!question) throw questionNotFound();
    const acceptedId = question.acceptedAnswer?.toString() ?? null;

    const filter: QueryFilter<AnswerSchemaTypes> = { question: questionId };
    if (acceptedId) filter._id = { $ne: acceptedId };
    if (query.cursor) {
      filter.$and = [keysetFilter("votesScore", decodeKeyset(query.cursor, "number"), "asc")];
    }

    const [rows, accepted] = await Promise.all([
      answerRepository.findRecords(filter, query.limit + 1),
      !query.cursor && acceptedId ? answerRepository.findRecordById(acceptedId) : null,
    ]);
    const hasMore = rows.length > query.limit;
    const page = hasMore ? rows.slice(0, query.limit) : rows;

    if (accepted) page.unshift(accepted);

    const last = page[page.length - 1];
    return {
      items: await toDTOs(viewer, page, acceptedId),
      nextCursor: hasMore && last ? encodeKeyset(last.votesScore, last._id) : null,
    };
  },

  async update(viewer: Viewer, answerId: string, body: string): Promise<AnswerDTO> {
    const answer = await answerRepository.findDocById(answerId);
    if (!answer) throw answerNotFound();
    if (answer.author.toString() !== viewer.id) {
      throw new ApiError(403, "You can only edit your own answers");
    }
    answer.body = body;
    await answer.save();

    const [record, question] = await Promise.all([
      answerRepository.findRecordById(answerId),
      questionRepository.findMeta(answer.question.toString()),
    ]);
    if (!record) throw answerNotFound();
    const [dto] = await toDTOs(viewer, [record], question?.acceptedAnswer?.toString() ?? null);
    return dto as AnswerDTO;
  },

  async remove(viewer: Viewer, answerId: string): Promise<void> {
    const answer = await answerRepository.findDocById(answerId);
    if (!answer) throw answerNotFound();
    if (answer.author.toString() !== viewer.id && viewer.role !== "admin") {
      throw new ApiError(403, "You can only delete your own answers");
    }

    const questionId = answer.question.toString();
    await answerRepository.deleteById(answerId);
    await Promise.all([
      questionRepository.incAnswersCount(questionId, -1),
      questionRepository.clearAcceptedIf(questionId, answerId),
      voteRepository.deleteForTargets("Answer", [answerId]),
      notificationService.removeForContent("answer", answer._id),
    ]);
  },

  /** Only the question's author may accept; accepting another answer replaces the previous one. */
  async accept(viewer: Viewer, questionId: string, answerId: string): Promise<string> {
    const question = await questionRepository.findMeta(questionId);
    if (!question) throw questionNotFound();
    if (question.author.toString() !== viewer.id) {
      throw new ApiError(403, "Only the question author can accept an answer");
    }

    const answer = await answerRepository.findMeta(answerId);
    if (!answer || answer.question.toString() !== questionId) {
      throw new ApiError(404, "Answer not found for this question");
    }

    if (question.acceptedAnswer?.toString() === answerId) return answerId; // no repeat notification

    await questionRepository.setAcceptedAnswer(questionId, answerId);
    await retractAccepted(question);
    await notificationService.notifyAcceptedAnswer({
      from: question.author,
      to: answer.author,
      question: question._id,
      answer: answer._id,
    });
    return answerId;
  },

  async unaccept(viewer: Viewer, questionId: string): Promise<void> {
    const question = await questionRepository.findMeta(questionId);
    if (!question) throw questionNotFound();
    if (question.author.toString() !== viewer.id) {
      throw new ApiError(403, "Only the question author can change the accepted answer");
    }
    await questionRepository.setAcceptedAnswer(questionId, null);
    await retractAccepted(question);
  },
};
