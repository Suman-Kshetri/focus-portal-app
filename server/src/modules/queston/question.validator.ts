import { z } from "zod";

export const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");

export const idParams = z.object({ id: objectId });

const parseListField = (value: unknown): unknown => {
  if (typeof value !== "string") return value;
  const trimmed = value.trim();
  if (trimmed === "") return [];
  if (trimmed.startsWith("[")) {
    try {
      return JSON.parse(trimmed);
    } catch {
      return value; // let the array check below report it
    }
  }
  return trimmed
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
};

const tag = z
  .string()
  .trim()
  .toLowerCase()
  .min(1)
  .max(30)
  .regex(/^[a-z0-9][a-z0-9+#._-]*$/, "Tags may only contain letters, digits and + # . _ -");

const tagList = z
  .array(tag)
  .max(5, "A question can have at most 5 tags")
  .transform((tags) => [...new Set(tags)]);

const title = z.string().trim().min(10, "Title must be at least 10 characters").max(150);
const body = z.string().trim().min(1, "Body is required").max(5000);

export const createQuestionBody = z.object({
  title,
  body,
  tags: z.preprocess(parseListField, tagList.default([])),
});

export const updateQuestionBody = z.object({
  title: title.optional(),
  body: body.optional(),
  tags: z.preprocess(parseListField, tagList.optional()),
  removeImages: z.preprocess(parseListField, z.array(z.string().url()).max(4).optional()),
});

export const listQuestionsQuery = z.object({
  cursor: z.string().max(200).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  sort: z.enum(["newest", "top"]).default("newest"),
  tag: tag.optional(),
  q: z.string().trim().min(2).max(100).optional(),
  author: objectId.optional(),
  unanswered: z
    .enum(["true", "false"])
    .transform((v) => v === "true")
    .optional(),
  feed: z.enum(["following"]).optional(),
  sinceHours: z.coerce.number().int().min(1).max(168).optional(),
});

export const listAnswersQuery = z.object({
  cursor: z.string().max(200).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export const createAnswerBody = z.object({
  body: z.string().trim().min(5, "Answer must be at least 5 characters").max(5000),
});

export const updateAnswerBody = createAnswerBody;

export const voteBody = z.object({
  value: z.union([z.literal(1), z.literal(-1)]),
});

export const acceptAnswerBody = z.object({ answerId: objectId });

export type CreateQuestionInput = z.output<typeof createQuestionBody>;
export type UpdateQuestionInput = z.output<typeof updateQuestionBody>;
export type ListQuestionsQuery = z.output<typeof listQuestionsQuery>;
export type ListAnswersQuery = z.output<typeof listAnswersQuery>;
