import { Schema, model, type InferSchemaType } from 'mongoose';

const questionSchema = new Schema(
  {
    author: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true, minlength: 10, maxlength: 150 },
    body: { type: String, required: true, trim: true, maxlength: 5000 },
    tags: {
      type: [{ type: String, lowercase: true, trim: true }],
      default: [],
      validate: {
        validator: (v: string[]) => v.length <= 5,
        message: 'A question can have at most 5 tags',
      },
    },
    images: {
      type: [String],
      default: [],
      validate: {
        validator: (v: string[]) => v.length <= 4,
        message: 'A question can have at most 4 images',
      },
    },
    acceptedAnswer: { type: Schema.Types.ObjectId, ref: 'Answer', default: null },
    answersCount: { type: Number, default: 0, min: 0 },
    votesScore: { type: Number, default: 0 },
  },
  { timestamps: true }
);

questionSchema.index({ createdAt: -1 });
questionSchema.index({ author: 1, createdAt: -1 });
questionSchema.index({ tags: 1, createdAt: -1 });
questionSchema.index({ title: 'text', body: 'text' });

export type QuestionSchemaTypes = InferSchemaType<typeof questionSchema>;
export const Question = model('Question', questionSchema);