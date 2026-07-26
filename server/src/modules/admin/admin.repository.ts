import { User } from "../user/user.model.js";
import { Question } from "../queston/question.model.js";
import { Answer } from "../answer/answer.model.js";

const FIELDS =
  "username firstName lastName email profilePicture role followersCount followingCount createdAt";

export const adminRepository = {
  /** Newest first. Fetches one extra row so the service knows if there is a next page. */
  findUsers: (limit: number, cursor?: string) =>
    User.find(cursor ? { _id: { $lt: cursor } } : {})
      .select(FIELDS)
      .sort({ _id: -1 })
      .limit(limit + 1)
      .lean(),

  findUser: (id: string) => User.findById(id).select(`${FIELDS} bio location`).lean(),

  countContent: (userId: string) =>
    Promise.all([
      Question.countDocuments({ author: userId }),
      Answer.countDocuments({ author: userId }),
    ]),
};
