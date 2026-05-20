import { UserProfileResponseDto } from "../../user/dto/user-response.dto.js";

type FromArg = Parameters<typeof UserProfileResponseDto>[0];

type NotificationRow = {
  _id: { toString(): string };
  type: string;
  isRead: boolean;
  createdAt: Date;
  from: unknown;
  question?: { _id: { toString(): string }; title?: string } | null;
  answer?: { toString(): string } | null;
  comment?: { toString(): string } | null;
};

export const NotificationResponseDto = (row: NotificationRow) => ({
  id: row._id.toString(),
  type: row.type,
  isRead: row.isRead,
  createdAt: row.createdAt,
  from: UserProfileResponseDto(row.from as FromArg),
  question: row.question
    ? { id: row.question._id.toString(), title: row.question.title ?? "" }
    : null,
  answer: row.answer?.toString() ?? null,
  comment: row.comment?.toString() ?? null,
});
