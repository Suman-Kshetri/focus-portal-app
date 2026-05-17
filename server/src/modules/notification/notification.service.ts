import type { Types } from "mongoose";
import { ApiError } from "../../common/errors/api-error.js";
import { userRepository } from "../user/user.repository.js";
import {
  notificationRepository,
  type NotificationKey,
} from "./notification.repository.js";
import { NotificationResponseDto } from "./dto/notification-response.dto.js";
import type { ListQuery } from "./notification.validation.js";

type ObjectId = Types.ObjectId;

const getCurrentUser = async (clerkId: string) => {
  const currentUser = await userRepository.findByClerkId(clerkId);
  if (!currentUser) throw new ApiError(404, "User not found");
  return currentUser;
};

// Emitters never throw into the caller: a failed notification must not fail the action
const emit = async (key: NotificationKey) => {
  if (key.from.equals(key.to)) return; // no self-notifications
  try {
    await notificationRepository.upsert(key);
  } catch (error) {
    console.error(`[notification] emit ${key.type} failed`, error);
  }
};

const retract = async (key: NotificationKey) => {
  try {
    await notificationRepository.removeByKey(key);
  } catch (error) {
    console.error(`[notification] retract ${key.type} failed`, error);
  }
};

export const notificationService = {
  notifyFollow: (from: ObjectId, to: ObjectId) =>
    emit({ from, to, type: "follow" }),
  removeFollow: (from: ObjectId, to: ObjectId) =>
    retract({ from, to, type: "follow" }),

  notifyAnswer: (params: {
    from: ObjectId;
    to: ObjectId;
    question: ObjectId;
    answer: ObjectId;
  }) => emit({ ...params, type: "answer" }),

  notifyComment: (params: {
    from: ObjectId;
    to: ObjectId;
    question: ObjectId;
    answer?: ObjectId;
    comment: ObjectId;
  }) => emit({ ...params, type: "comment" }),

  // Upvotes only. `answer` is omitted when the vote targets the question itself
  notifyVote: (params: {
    from: ObjectId;
    to: ObjectId;
    question: ObjectId;
    answer?: ObjectId;
  }) => emit({ ...params, type: "vote" }),

  removeVote: (params: {
    from: ObjectId;
    to: ObjectId;
    question: ObjectId;
    answer?: ObjectId;
  }) => retract({ ...params, type: "vote" }),

  notifyAcceptedAnswer: (params: {
    from: ObjectId;
    to: ObjectId;
    question: ObjectId;
    answer: ObjectId;
  }) => emit({ ...params, type: "accepted_answer" }),

  removeAcceptedAnswer: (params: {
    from: ObjectId;
    to: ObjectId;
    question: ObjectId;
    answer: ObjectId;
  }) => retract({ ...params, type: "accepted_answer" }),

  // Cascade on content deletion
  async removeForContent(
    field: "question" | "answer" | "comment",
    contentId: ObjectId,
  ) {
    try {
      await notificationRepository.removeByRef(field, contentId);
    } catch (error) {
      console.error(`[notification] cascade ${field} failed`, error);
    }
  },

  // ---- Route-facing ----
  async list(clerkId: string, { limit, cursor }: ListQuery) {
    const currentUser = await getCurrentUser(clerkId);
    const rows = await notificationRepository.findByTo(
      currentUser._id,
      limit,
      cursor,
    );

    const hasMore = rows.length > limit;
    const page = hasMore ? rows.slice(0, limit) : rows;
    const lastNotification = page[page.length - 1];

    return {
      // Skip rows whose sender was deleted, or whose question was deleted (non-follow)
      items: page
        .filter(
          (notification) =>
            notification.from &&
            (notification.type === "follow" || notification.question),
        )
        .map((notification) => NotificationResponseDto(notification as never)),
      nextCursor:
        hasMore && lastNotification ? String(lastNotification._id) : null,
    };
  },

  async unreadCount(clerkId: string) {
    const currentUser = await getCurrentUser(clerkId);
    return { count: await notificationRepository.countUnread(currentUser._id) };
  },

  async markRead(clerkId: string, notificationId: string) {
    const currentUser = await getCurrentUser(clerkId);
    const updated = await notificationRepository.markRead(
      notificationId,
      currentUser._id,
    );
    if (!updated) throw new ApiError(404, "Notification not found");
    return { isRead: true };
  },

  async markAllRead(clerkId: string) {
    const currentUser = await getCurrentUser(clerkId);
    return {
      updated: await notificationRepository.markAllRead(currentUser._id),
    };
  },

  async remove(clerkId: string, notificationId: string) {
    const currentUser = await getCurrentUser(clerkId);
    const removed = await notificationRepository.removeById(
      notificationId,
      currentUser._id,
    );
    if (!removed) throw new ApiError(404, "Notification not found");
  },
};
