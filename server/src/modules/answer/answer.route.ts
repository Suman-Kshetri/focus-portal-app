import express from "express";
import { authenticate } from "../../common/middlewares/authenticate.js";
import { deleteAnswer, removeAnswerVote, updateAnswer, voteAnswer } from "./answer.controller.js";
import { attachViewer } from "../../common/middlewares/authorize.js";

const answerRoute: express.Router = express.Router();

answerRoute.use(authenticate, attachViewer);

answerRoute.route("/:id").patch(updateAnswer).delete(deleteAnswer);

answerRoute.route("/:id/vote").put(voteAnswer).delete(removeAnswerVote);

export default answerRoute;
