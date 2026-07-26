import { Router } from "express";
import { z } from "zod";
import { authenticate } from "../../common/middlewares/authenticate.js";
import { requireRole } from "../../common/middlewares/authorize.js";
import { ApiResponse } from "../../utils/api-response.js";
import asyncHandler from "../../utils/async-handler.js";
import { validate } from "../../utils/validate.js";
import { adminService } from "./admin.service.js";

const id = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");
const listQuery = z.object({
  limit: z.coerce.number().int().min(1).max(50).default(20),
  cursor: id.optional(),
});
const idParams = z.object({ id });

const adminRouter: Router = Router();

// Every route below is admin only
adminRouter.use(authenticate, requireRole("admin"));

adminRouter.get(
  "/users",
  asyncHandler(async (req, res) => {
    const { limit, cursor } = validate(listQuery, req.query);
    const page = await adminService.listUsers(limit, cursor);
    res.status(200).json(new ApiResponse(200, page, "Users fetched"));
  }),
);

adminRouter.get(
  "/users/:id",
  asyncHandler(async (req, res) => {
    const params = validate(idParams, req.params);
    const user = await adminService.getUser(params.id);
    res.status(200).json(new ApiResponse(200, user, "User fetched"));
  }),
);

export default adminRouter;
