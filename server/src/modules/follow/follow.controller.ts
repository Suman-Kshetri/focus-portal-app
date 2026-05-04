import { ApiResponse } from "../../utils/api-response.js";
import asyncHandler from "../../utils/async-handler.js";
import { getUserId } from "../../utils/get-user-id.js";
import { followService } from "./follow.service.js";
import { listQuerySchema } from "./follow.validaton.js";


export const followUser = asyncHandler(async (req, res) => {
  const result = await followService.follow(getUserId(req), req.params.username as string);
  res.status(200).json(new ApiResponse(200, result, 'User followed'));
});

export const unfollowUser = asyncHandler(async (req, res) => {
  const result = await followService.unfollow(getUserId(req), req.params.username as string);
  res.status(200).json(new ApiResponse(200, result, 'User unfollowed'));
});

export const getFollowStatus = asyncHandler(async (req, res) => {
  const result = await followService.getFollowStatus(getUserId(req), req.params.username as string);
  res.status(200).json(new ApiResponse(200, result, 'Follow status fetched'));
});

export const getFollowers = asyncHandler(async (req, res) => {
  const query = listQuerySchema.parse(req.query);
  const result  = await followService.getFollowers(req.params.username as string, query);
  res.status(200).json(new ApiResponse(200, result, 'Followers fetched'));
});

export const getFollowing = asyncHandler(async (req, res) => {
  const query = listQuerySchema.parse(req.query);
  const result = await followService.getFollowing(req.params.username as string, query);
  res.status(200).json(new ApiResponse(200, result, 'Following fetched'));
});