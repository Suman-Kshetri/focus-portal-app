import type { Request, Response } from "express";
import { getAuth } from "@clerk/express";
import { notificationService } from "./notification.service.js";
import { listQuerySchema, idParamSchema } from "./notification.validation.js";

const clerkIdOf = (req: Request) => getAuth(req).userId as string;

export const notificationController = {
  async list(req: Request, res: Response) {
    const query = listQuerySchema.parse(req.query);
    res.json(await notificationService.list(clerkIdOf(req), query));
  },

  async unreadCount(req: Request, res: Response) {
    res.json(await notificationService.unreadCount(clerkIdOf(req)));
  },

  async markRead(req: Request, res: Response) {
    const { id } = idParamSchema.parse(req.params);
    res.json(await notificationService.markRead(clerkIdOf(req), id));
  },

  async markAllRead(req: Request, res: Response) {
    res.json(await notificationService.markAllRead(clerkIdOf(req)));
  },

  async remove(req: Request, res: Response) {
    const { id } = idParamSchema.parse(req.params);
    await notificationService.remove(clerkIdOf(req), id);
    res.status(204).send();
  },
};
