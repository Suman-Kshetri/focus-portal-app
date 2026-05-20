// import { Schema, model, type InferSchemaType } from 'mongoose';

// const commentSchema = new Schema(
//   {
//     author: { type: Schema.Types.ObjectId, ref: 'User', required: true },
//     targetType: { type: String, enum: ['question', 'answer'], required: true },
//     targetId: { type: Schema.Types.ObjectId, required: true },
//     // Always stored, even for answer comments: needed for deep links,
//     // notifications, and deleting everything when a question is removed
//     question: { type: Schema.Types.ObjectId, ref: 'Question', required: true, index: true },
//     body: { type: String, required: true, trim: true, maxlength: 500 },
//     votesScore: { type: Number, default: 0, min: 0 }, // comments are upvote-only
//   },
//   { timestamps: true }
// );

// // "Comments under this question/answer, oldest first"
// commentSchema.index({ targetType: 1, targetId: 1, createdAt: 1 });
// commentSchema.index({ author: 1, createdAt: -1 });

// export type CommentSchemaTypes = InferSchemaType<typeof commentSchema>;
// export const Comment = model('Comment', commentSchema);
