import express from "express";
import { uploadQuestionImages } from "../../common/middlewares/questionImages.middleware.js";
import {
  acceptAnswer,
  createAnswer,
  listAnswers,
  unacceptAnswer,
} from "../answer/answer.controller.js";
import {
  createQuestion,
  deleteQuestion,
  getQuestion,
  listQuestions,
  myQuestionStats,
  removeQuestionVote,
  updateQuestion,
  voteQuestion,
} from "./question.controller.js";
import { authenticate } from "../../common/middlewares/authenticate.js";

const questionRoute: express.Router = express.Router();

questionRoute.use(authenticate);

questionRoute.route("/").get(listQuestions).post(uploadQuestionImages, createQuestion);
questionRoute.get("/my-stats", myQuestionStats);

questionRoute
  .route("/:id")
  .get(getQuestion)
  .patch(uploadQuestionImages, updateQuestion)
  .delete(deleteQuestion);

questionRoute.route("/:id/vote").put(voteQuestion).delete(removeQuestionVote);

questionRoute.route("/:id/answers").get(listAnswers).post(createAnswer);

questionRoute.route("/:id/accepted-answer").put(acceptAnswer).delete(unacceptAnswer);

export default questionRoute;
