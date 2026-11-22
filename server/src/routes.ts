import { Router } from "express";
import answerRoute from "./modules/answer/answer.route.js";
import authRouter from "./modules/auth/auth.routes.js";
import { followRouter } from "./modules/follow/follow.routes.js";
import notificationRouter from "./modules/notification/notification.route.js";
import questionRoute from "./modules/queston/question.route.js";
import userRouter from "./modules/user/user.routes.js";
import adminRouter from "./modules/admin/admin.routes.js";
import { attachVoteCounts } from "./modules/vote/vote-counts.middleware.js";
import fileRoute from "./modules/files/file.route.js";
import folderRoute from "./modules/files/folder.route.js";

const routes: Router = Router();

routes.use("/auth", authRouter);
routes.use("/admin", adminRouter);
routes.use("/users", userRouter);
routes.use("/users", followRouter);
routes.use(
  "/questions",
  // "/:id/answers" lives on the question router but returns answers
  attachVoteCounts((path) => (/\/answers\/?$/.test(path) ? "Answer" : "Question")),
  questionRoute,
);
routes.use(
  "/answers",
  attachVoteCounts(() => "Answer"),
  answerRoute,
);
routes.use("/notifications", notificationRouter);
routes.use("/files", fileRoute);
routes.use("/folders", folderRoute);

export default routes;
