import { Schema, model, type InferSchemaType } from 'mongoose';

const answerSchema = new Schema(
  {
    question: { type: Schema.Types.ObjectId, ref: 'Question', required: true },
    author: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    body: { type: String, required: true, trim: true, maxlength: 5000 },
    votesScore: { type: Number, default: 0 },
  },
  { timestamps: true }
);

// "Answers for a question, best first, then oldest first"
answerSchema.index({ question: 1, votesScore: -1, createdAt: 1 });
answerSchema.index({ author: 1, createdAt: -1 });

export type AnswerSchemaTypes = InferSchemaType<typeof answerSchema>;
export const Answer = model('Answer', answerSchema);