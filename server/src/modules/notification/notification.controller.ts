import { ApiResponse } from "../../utils/api-response.js";
import asyncHandler from "../../utils/async-handler.js";
import { getUserId } from "../../utils/get-user-id.js";
import { notificationService } from "./notification.service.js";
import { idParamSchema, listQuerySchema } from "./notification.validation.js";

export const notificationController = {
  list: asyncHandler(async (req, res) => {
    const query = listQuerySchema.parse(req.query);
    const page = await notificationService.list(getUserId(req), query);
    res.status(200).json(new ApiResponse(200, page, "Notifications fetched"));
  }),

  unreadCount: asyncHandler(async (req, res) => {
    const result = await notificationService.unreadCount(getUserId(req));
    res.status(200).json(new ApiResponse(200, result, "Unread count fetched"));
  }),

  markRead: asyncHandler(async (req, res) => {
    const { id } = idParamSchema.parse(req.params);
    const result = await notificationService.markRead(getUserId(req), id);
    res.status(200).json(new ApiResponse(200, result, "Notification read"));
  }),

  markAllRead: asyncHandler(async (req, res) => {
    const result = await notificationService.markAllRead(getUserId(req));
    res.status(200).json(new ApiResponse(200, result, "All notifications read"));
  }),

  remove: asyncHandler(async (req, res) => {
    const { id } = idParamSchema.parse(req.params);
    await notificationService.remove(getUserId(req), id);
    res.sendStatus(204);
  }),
};
