import { Types, type QueryFilter } from "mongoose";
import { notificationService } from "../notification/notification.service.js";
import { MAX_IMAGES } from "../../common/middlewares/questionImages.middleware.js";
import type { QuestionSchemaTypes } from "./question.model.js";
import { toQuestionDTO } from "./dto/question.presenter.js";
import { answerRepository } from "../answer/answer.repository.js";
import { questionRepository } from "./question.repository.js";
import { voteRepository } from "../vote/vote.repository.js";
import { followRepository } from "../follow/follow.repository.js";
import type { PageResult, QuestionDTO, Viewer } from "../../types/question.types.js";
import { ApiError } from "../../common/errors/api-error.js";
import { decodeKeyset, encodeKeyset, keysetFilter } from "../../utils/cursor.js";
import { deleteImagesByUrl, uploadImageBuffers } from "../../utils/imageStorage.js";
import type {
  CreateQuestionInput,
  ListQuestionsQuery,
  UpdateQuestionInput,
} from "./question.validator.js";

const notFound = () => new ApiError(404, "Question not found");

export const questionService = {
  async myStats(viewer: Viewer) {
    const [asked, solved] = await Promise.all([
      questionRepository.countByAuthor(viewer.id),
      questionRepository.countSolvedByAuthor(viewer.id),
    ]);
    return { asked, solved };
  },

  async create(
    viewer: Viewer,
    input: CreateQuestionInput,
    files: Express.Multer.File[],
  ): Promise<QuestionDTO> {
    const images = await uploadImageBuffers(files);
    let created;
    try {
      created = await questionRepository.create({ ...input, images, author: viewer.id });
    } catch (error) {
      await deleteImagesByUrl(images); // don't orphan uploads if the insert fails
      throw error;
    }
    return this.getById(viewer, created._id.toString());
  },

  async getById(viewer: Viewer, id: string): Promise<QuestionDTO> {
    const [record, votes] = await Promise.all([
      questionRepository.findRecordById(id),
      voteRepository.findForTargets(viewer.id, "Question", [id]),
    ]);
    if (!record) throw notFound();
    return toQuestionDTO(record, votes.get(id) ?? 0);
  },

  async list(viewer: Viewer, query: ListQuestionsQuery): Promise<PageResult<QuestionDTO>> {
    const isTop = query.sort === "top";
    const sortField = isTop ? "votesScore" : "createdAt";

    const filter: QueryFilter<QuestionSchemaTypes> = {};
    if (query.tag) filter.tags = query.tag;
    if (query.author) filter.author = query.author;
    if (query.unanswered) filter.answersCount = 0;
    if (query.q) filter.$text = { $search: query.q };
    if (query.feed === "following") {
      const ids = await followRepository.findFollowingIds(new Types.ObjectId(viewer.id));
      filter.author = { $in: ids };
    }
    if (query.sinceHours) {
      filter.createdAt = { $gte: new Date(Date.now() - query.sinceHours * 60 * 60 * 1000) };
    }
    if (query.cursor) {
      const cursor = decodeKeyset(query.cursor, isTop ? "number" : "date");
      filter.$and = [keysetFilter(sortField, cursor, "desc")];
    }

    // limit + 1: the extra row tells us whether another page exists without a count().
    const rows = await questionRepository.findRecords(
      filter,
      { [sortField]: -1, _id: -1 },
      query.limit + 1,
    );
    const hasMore = rows.length > query.limit;
    const page = hasMore ? rows.slice(0, query.limit) : rows;

    const votes = await voteRepository.findForTargets(
      viewer.id,
      "Question",
      page.map((row) => row._id.toString()),
    );

    const last = page[page.length - 1];
    return {
      items: page.map((row) => toQuestionDTO(row, votes.get(row._id.toString()) ?? 0)),
      nextCursor:
        hasMore && last ? encodeKeyset(isTop ? last.votesScore : last.createdAt, last._id) : null,
    };
  },

  async update(
    viewer: Viewer,
    id: string,
    patch: UpdateQuestionInput,
    files: Express.Multer.File[],
  ): Promise<QuestionDTO> {
    const question = await questionRepository.findDocById(id);
    if (!question) throw notFound();
    if (question.author.toString() !== viewer.id) {
      throw new ApiError(403, "You can only edit your own questions");
    }

    const toRemove = new Set(patch.removeImages ?? []);
    const unknown = [...toRemove].filter((url) => !question.images.includes(url));
    if (unknown.length > 0) {
      throw new ApiError(400, "removeImages contains URLs that do not belong to this question");
    }

    const kept = question.images.filter((url) => !toRemove.has(url));
    if (kept.length + files.length > MAX_IMAGES) {
      throw new ApiError(400, `A question can have at most ${MAX_IMAGES} images`);
    }

    const hasChange =
      patch.title !== undefined ||
      patch.body !== undefined ||
      patch.tags !== undefined ||
      toRemove.size > 0 ||
      files.length > 0;
    if (!hasChange) throw new ApiError(400, "Nothing to update");

    const uploaded = await uploadImageBuffers(files);
    try {
      if (patch.title !== undefined) question.title = patch.title;
      if (patch.body !== undefined) question.body = patch.body;
      if (patch.tags !== undefined) question.set("tags", patch.tags);
      question.set("images", [...kept, ...uploaded]);
      await question.save();
    } catch (error) {
      await deleteImagesByUrl(uploaded);
      throw error;
    }

    // Only after the document is saved, so a failed save never loses the user's images.
    await deleteImagesByUrl([...toRemove]).catch((e) => console.error("Image cleanup failed:", e));
    return this.getById(viewer, id);
  },

  async remove(viewer: Viewer, id: string): Promise<void> {
    const question = await questionRepository.findDocById(id);
    if (!question) throw notFound();
    if (question.author.toString() !== viewer.id && viewer.role !== "admin") {
      throw new ApiError(403, "You can only delete your own questions");
    }

    const answerIds = await answerRepository.idsByQuestion(id);

    // Delete the question first so it vanishes from feeds immediately; the cascade is
    // best-effort (orphans are unreachable because every query goes through the question).
    await questionRepository.deleteById(id);
    const cascade = await Promise.allSettled([
      answerRepository.deleteByQuestion(id),
      voteRepository.deleteForTargets("Answer", answerIds),
      voteRepository.deleteForTargets("Question", [id]),
      deleteImagesByUrl(question.images),
      notificationService.removeForContent("question", question._id),
    ]);
    for (const result of cascade) {
      if (result.status === "rejected")
        console.error("Question cascade delete failed:", result.reason);
    }
  },
};
