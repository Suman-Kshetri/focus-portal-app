import { ApiResponse } from '../../utils/api-response.js';
import asyncHandler from '../../utils/async-handler.js';
import { userService } from './user.service.js';

export const getUserProfile = asyncHandler(async (req, res) => {
  const profile = await userService.getPublicProfile(req.params.username as string);
  res.status(200).json(new ApiResponse(200, profile, 'Profile fetched'));
});