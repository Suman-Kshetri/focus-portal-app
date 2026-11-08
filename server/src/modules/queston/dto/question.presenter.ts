import type {
  AnswerDTO,
  AnswerRecord,
  AuthorDTO,
  LeanAuthor,
  QuestionDTO,
  QuestionRecord,
  VoteState,
} from "../../../types/question.types.js";

const toAuthorDTO = (author: LeanAuthor | null): AuthorDTO | null =>
  author
    ? {
        id: author._id.toString(),
        username: author.username,
        fullName: [author.firstName, author.lastName].filter(Boolean).join(" "),
        avatar: author.profilePicture,
      }
    : null; // author account was deleted

export const toQuestionDTO = (record: QuestionRecord, myVote: VoteState): QuestionDTO => ({
  id: record._id.toString(),
  title: record.title,
  body: record.body,
  tags: record.tags,
  images: record.images,
  author: toAuthorDTO(record.author),
  answersCount: record.answersCount,
  votesScore: record.votesScore,
  acceptedAnswerId: record.acceptedAnswer ? record.acceptedAnswer.toString() : null,
  myVote,
  createdAt: record.createdAt,
  updatedAt: record.updatedAt,
});

export const toAnswerDTO = (
  record: AnswerRecord,
  acceptedAnswerId: string | null,
  myVote: VoteState,
): AnswerDTO => ({
  id: record._id.toString(),
  questionId: record.question.toString(),
  body: record.body,
  author: toAuthorDTO(record.author),
  votesScore: record.votesScore,
  isAccepted: acceptedAnswerId === record._id.toString(),
  myVote,
  createdAt: record.createdAt,
  updatedAt: record.updatedAt,
});
