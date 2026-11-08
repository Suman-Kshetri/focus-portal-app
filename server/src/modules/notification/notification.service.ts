import { Types, type ClientSession } from "mongoose";
import { ApiError } from "../../common/errors/api-error.js";
import { notificationRepository, type NotificationKey } from "./notification.repository.js";
import { NotificationResponseDto } from "./dto/notification-response.dto.js";
import type { ListQuery } from "./notification.validation.js";

type ObjectId = Types.ObjectId;
const toId = (id: string) => new Types.ObjectId(id);

// Non-transactional emitters are best-effort. Transactional calls propagate failures so the
// notification effect commits or rolls back with the action that caused it.
const emit = async (key: NotificationKey, session?: ClientSession | null) => {
  if (key.from.equals(key.to)) return; // no self-notifications
  if (session) {
    await notificationRepository.upsert(key, session);
    return;
  }
  try {
    await notificationRepository.upsert(key);
  } catch (error) {
    console.error(`[notification] emit ${key.type} failed`, error);
  }
};

const retract = async (key: NotificationKey, session?: ClientSession | null) => {
  if (session) {
    await notificationRepository.removeByKey(key, session);
    return;
  }
  try {
    await notificationRepository.removeByKey(key);
  } catch (error) {
    console.error(`[notification] retract ${key.type} failed`, error);
  }
};

export const notificationService = {
  notifyFollow: (from: ObjectId, to: ObjectId, session?: ClientSession | null) =>
    emit({ from, to, type: "follow" }, session),
  removeFollow: (from: ObjectId, to: ObjectId, session?: ClientSession | null) =>
    retract({ from, to, type: "follow" }, session),

  notifyAnswer: (
    params: { from: ObjectId; to: ObjectId; question: ObjectId; answer: ObjectId },
    session?: ClientSession | null,
  ) => emit({ ...params, type: "answer" }, session),

  notifyComment: (
    params: {
      from: ObjectId;
      to: ObjectId;
      question: ObjectId;
      answer?: ObjectId;
      comment: ObjectId;
    },
    session?: ClientSession | null,
  ) => emit({ ...params, type: "comment" }, session),

  // Upvotes only. `answer` is omitted when the vote targets the question itself
  notifyVote: (
    params: { from: ObjectId; to: ObjectId; question: ObjectId; answer?: ObjectId },
    session?: ClientSession | null,
  ) => emit({ ...params, type: "vote" }, session),

  removeVote: (
    params: { from: ObjectId; to: ObjectId; question: ObjectId; answer?: ObjectId },
    session?: ClientSession | null,
  ) => retract({ ...params, type: "vote" }, session),

  notifyAcceptedAnswer: (
    params: {
      from: ObjectId;
      to: ObjectId;
      question: ObjectId;
      answer: ObjectId;
    },
    session?: ClientSession | null,
  ) => emit({ ...params, type: "accepted_answer" }, session),

  removeAcceptedAnswer: (
    params: {
      from: ObjectId;
      to: ObjectId;
      question: ObjectId;
      answer: ObjectId;
    },
    session?: ClientSession | null,
  ) => retract({ ...params, type: "accepted_answer" }, session),

  // Cascade on content deletion
  async removeForContent(
    field: "question" | "answer" | "comment",
    contentId: ObjectId,
    session?: ClientSession | null,
  ) {
    if (session) {
      await notificationRepository.removeByRef(field, contentId, session);
      return;
    }
    try {
      await notificationRepository.removeByRef(field, contentId);
    } catch (error) {
      console.error(`[notification] cascade ${field} failed`, error);
    }
  },

  // ---- Route-facing ----
  async list(userId: string, { limit, cursor }: ListQuery) {
    const rows = await notificationRepository.findByTo(toId(userId), limit, cursor);

    const hasMore = rows.length > limit;
    const page = hasMore ? rows.slice(0, limit) : rows;
    const lastNotification = page[page.length - 1];

    return {
      // Skip rows whose sender was deleted, or whose question was deleted (non-follow)
      items: page
        .filter(
          (notification) =>
            notification.from && (notification.type === "follow" || notification.question),
        )
        .map((notification) => NotificationResponseDto(notification as never)),
      nextCursor: hasMore && lastNotification ? String(lastNotification._id) : null,
    };
  },

  async unreadCount(userId: string) {
    return { count: await notificationRepository.countUnread(toId(userId)) };
  },

  async markRead(userId: string, notificationId: string) {
    const updated = await notificationRepository.markRead(notificationId, toId(userId));
    if (!updated) throw new ApiError(404, "Notification not found");
    return { isRead: true };
  },

  async markAllRead(userId: string) {
    return {
      updated: await notificationRepository.markAllRead(toId(userId)),
    };
  },

  async remove(userId: string, notificationId: string) {
    const removed = await notificationRepository.removeById(notificationId, toId(userId));
    if (!removed) throw new ApiError(404, "Notification not found");
  },
};
