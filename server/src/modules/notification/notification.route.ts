import express, { Router } from "express";
import { authenticate } from "../../common/middlewares/authenticate.js";
import { notificationController as noc } from "./notification.controller.js";

export const notificationRouter: express.Router = Router();

notificationRouter.use(authenticate);

notificationRouter.get("/", noc.list);
notificationRouter.get("/unread-count", noc.unreadCount);
notificationRouter.patch("/read-all", noc.markAllRead);
notificationRouter.patch("/:id/read", noc.markRead);
notificationRouter.delete("/:id", noc.remove);

export default notificationRouter;
