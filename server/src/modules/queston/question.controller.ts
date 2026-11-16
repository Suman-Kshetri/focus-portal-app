import { questionService } from "./question.service.js";
import { voteService } from "../vote/vote.service.js";
import { ApiResponse } from "../../utils/api-response.js";
import asyncHandler from "../../utils/async-handler.js";
import { getUploadedFiles, getViewer, validate } from "../../utils/validate.js";
import {
  createQuestionBody,
  idParams,
  listQuestionsQuery,
  updateQuestionBody,
  voteBody,
} from "./question.validator.js";

export const myQuestionStats = asyncHandler(async (req, res) => {
  const viewer = getViewer(req);
  const stats = await questionService.myStats(viewer);
  res.status(200).json(new ApiResponse(200, stats, "Question stats fetched"));
});

export const createQuestion = asyncHandler(async (req, res) => {
  const viewer = getViewer(req);
  const input = validate(createQuestionBody, req.body);
  const question = await questionService.create(viewer, input, getUploadedFiles(req));
  res.status(201).json(new ApiResponse(201, question, "Question created successfully"));
});

export const listQuestions = asyncHandler(async (req, res) => {
  const viewer = getViewer(req);
  const query = validate(listQuestionsQuery, req.query);
  const page = await questionService.list(viewer, query);
  res.status(200).json(new ApiResponse(200, page, "Questions fetched successfully"));
});

export const getQuestion = asyncHandler(async (req, res) => {
  const viewer = getViewer(req);
  const { id } = validate(idParams, req.params);
  const question = await questionService.getById(viewer, id);
  res.status(200).json(new ApiResponse(200, question, "Question fetched successfully"));
});

export const updateQuestion = asyncHandler(async (req, res) => {
  const viewer = getViewer(req);
  const { id } = validate(idParams, req.params);
  const patch = validate(updateQuestionBody, req.body);
  const question = await questionService.update(viewer, id, patch, getUploadedFiles(req));
  res.status(200).json(new ApiResponse(200, question, "Question updated successfully"));
});

export const deleteQuestion = asyncHandler(async (req, res) => {
  const viewer = getViewer(req);
  const { id } = validate(idParams, req.params);
  await questionService.remove(viewer, id);
  res.status(200).json(new ApiResponse(200, null, "Question deleted successfully"));
});

export const voteQuestion = asyncHandler(async (req, res) => {
  const viewer = getViewer(req);
  const { id } = validate(idParams, req.params);
  const { value } = validate(voteBody, req.body);
  const result = await voteService.cast(viewer.id, "Question", id, value);
  res.status(200).json(new ApiResponse(200, result, "Vote saved"));
});

export const removeQuestionVote = asyncHandler(async (req, res) => {
  const viewer = getViewer(req);
  const { id } = validate(idParams, req.params);
  const result = await voteService.cast(viewer.id, "Question", id, 0);
  res.status(200).json(new ApiResponse(200, result, "Vote removed"));
});
