import express from "express";
import { authenticate } from "../../common/middlewares/authenticate.js";
import {
  deleteAnswer,
  listMyAnswers,
  removeAnswerVote,
  updateAnswer,
  voteAnswer,
} from "./answer.controller.js";

const answerRoute: express.Router = express.Router();

answerRoute.use(authenticate);

answerRoute.get("/mine", listMyAnswers);

answerRoute.route("/:id").patch(updateAnswer).delete(deleteAnswer);

answerRoute.route("/:id/vote").put(voteAnswer).delete(removeAnswerVote);

export default answerRoute;
