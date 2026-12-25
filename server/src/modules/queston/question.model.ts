import { Schema, model, type InferSchemaType } from "mongoose";

const questionSchema = new Schema(
  {
    author: { type: Schema.Types.ObjectId, ref: "User", required: true },
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 10,
      maxlength: 150,
    },
    body: { type: String, required: true, trim: true, maxlength: 5000 },
    tags: {
      type: [{ type: String, lowercase: true, trim: true }],
      default: [],
      validate: {
        validator: (v: string[]) => v.length <= 5,
        message: "A question can have at most 5 tags",
      },
    },
    images: {
      type: [String],
      default: [],
      validate: {
        validator: (v: string[]) => v.length <= 4,
        message: "A question can have at most 4 images",
      },
    },
    acceptedAnswer: {
      type: Schema.Types.ObjectId,
      ref: "Answer",
      default: null,
    },
    answersCount: { type: Number, default: 0, min: 0 },
    votesScore: { type: Number, default: 0 },
  },
  { timestamps: true },
);

// Feed (newest) — `_id` is the keyset tie-breaker for cursor pagination.
questionSchema.index({ createdAt: -1, _id: -1 });
// Feed (top)
questionSchema.index({ votesScore: -1, _id: -1 });
// "My questions" / profile pages
questionSchema.index({ author: 1, createdAt: -1, _id: -1 });
// Tag filter
questionSchema.index({ tags: 1, createdAt: -1, _id: -1 });
// "Unanswered" filter
questionSchema.index({ answersCount: 1, createdAt: -1, _id: -1 });
// Search — a title hit outranks a body hit.
questionSchema.index(
  { title: "text", body: "text" },
  { weights: { title: 5, body: 1 }, name: "question_text" },
);

export type QuestionSchemaTypes = InferSchemaType<typeof questionSchema>;
export const Question = model("Question", questionSchema);
