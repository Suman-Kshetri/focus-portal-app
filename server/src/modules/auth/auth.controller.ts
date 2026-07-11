import asyncHandler from "../../utils/async-handler.js";
import { ApiResponse } from "../../utils/api-response.js";
import { validate } from "../../utils/validate.js";
import { authService } from "./auth.service.js";
import { sessionService } from "./session.service.js";
import { googleSignInBody, refreshBody } from "./auth.validate.js";

export const googleSignIn = asyncHandler(async (req, res) => {
  const { idToken } = validate(googleSignInBody, req.body);
  const result = await authService.signInWithGoogle(idToken);
  res.status(200).json(new ApiResponse(200, result, "Signed in"));
});

export const refresh = asyncHandler(async (req, res) => {
  const { refreshToken } = validate(refreshBody, req.body);
  const tokens = await sessionService.rotate(refreshToken);
  res.status(200).json(new ApiResponse(200, tokens, "Token refreshed"));
});

export const logout = asyncHandler(async (req, res) => {
  const { refreshToken } = validate(refreshBody, req.body);
  await sessionService.revoke(refreshToken);
  res.sendStatus(204);
});
