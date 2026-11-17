import { answerService } from "./answer.service.js";
import { voteService } from "../vote/vote.service.js";
import { ApiResponse } from "../../utils/api-response.js";
import asyncHandler from "../../utils/async-handler.js";
import { getViewer, validate } from "../../utils/validate.js";
import {
  acceptAnswerBody,
  createAnswerBody,
  idParams,
  listAnswersQuery,
  updateAnswerBody,
  voteBody,
} from "../queston/question.validator.js";

export const listMyAnswers = asyncHandler(async (req, res) => {
  const viewer = getViewer(req);
  const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 50);
  const cursor = typeof req.query.cursor === "string" ? req.query.cursor : undefined;
  const page = await answerService.listMine(viewer, limit, cursor);
  res.status(200).json(new ApiResponse(200, page, "Answers fetched successfully"));
});

export const createAnswer = asyncHandler(async (req, res) => {
  const viewer = getViewer(req);
  const { id } = validate(idParams, req.params);
  const { body } = validate(createAnswerBody, req.body);
  const answer = await answerService.create(viewer, id, body);
  res.status(201).json(new ApiResponse(201, answer, "Answer posted successfully"));
});

export const listAnswers = asyncHandler(async (req, res) => {
  const viewer = getViewer(req);
  const { id } = validate(idParams, req.params);
  const query = validate(listAnswersQuery, req.query);
  const page = await answerService.list(viewer, id, query);
  res.status(200).json(new ApiResponse(200, page, "Answers fetched successfully"));
});

export const updateAnswer = asyncHandler(async (req, res) => {
  const viewer = getViewer(req);
  const { id } = validate(idParams, req.params);
  const { body } = validate(updateAnswerBody, req.body);
  const answer = await answerService.update(viewer, id, body);
  res.status(200).json(new ApiResponse(200, answer, "Answer updated successfully"));
});

export const deleteAnswer = asyncHandler(async (req, res) => {
  const viewer = getViewer(req);
  const { id } = validate(idParams, req.params);
  await answerService.remove(viewer, id);
  res.status(200).json(new ApiResponse(200, null, "Answer deleted successfully"));
});

export const acceptAnswer = asyncHandler(async (req, res) => {
  const viewer = getViewer(req);
  const { id } = validate(idParams, req.params);
  const { answerId } = validate(acceptAnswerBody, req.body);
  const acceptedAnswerId = await answerService.accept(viewer, id, answerId);
  res.status(200).json(new ApiResponse(200, { acceptedAnswerId }, "Answer accepted"));
});

export const unacceptAnswer = asyncHandler(async (req, res) => {
  const viewer = getViewer(req);
  const { id } = validate(idParams, req.params);
  await answerService.unaccept(viewer, id);
  res.status(200).json(new ApiResponse(200, { acceptedAnswerId: null }, "Accepted answer cleared"));
});

export const voteAnswer = asyncHandler(async (req, res) => {
  const viewer = getViewer(req);
  const { id } = validate(idParams, req.params);
  const { value } = validate(voteBody, req.body);
  const result = await voteService.cast(viewer.id, "Answer", id, value);
  res.status(200).json(new ApiResponse(200, result, "Vote saved"));
});

export const removeAnswerVote = asyncHandler(async (req, res) => {
  const viewer = getViewer(req);
  const { id } = validate(idParams, req.params);
  const result = await voteService.cast(viewer.id, "Answer", id, 0);
  res.status(200).json(new ApiResponse(200, result, "Vote removed"));
});
