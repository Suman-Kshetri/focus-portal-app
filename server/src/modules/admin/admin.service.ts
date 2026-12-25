import { ApiError } from "../../common/errors/api-error.js";
import { adminRepository } from "./admin.repository.js";

export const adminService = {
  async listUsers(limit: number, cursor?: string) {
    const rows = await adminRepository.findUsers(limit, cursor);
    const items = rows.slice(0, limit);
    const last = items[items.length - 1];
    return { items, nextCursor: rows.length > limit && last ? String(last._id) : null };
  },

  async getUser(id: string) {
    const user = await adminRepository.findUser(id);
    if (!user) throw new ApiError(404, "User not found");
    const [questionsCount, answersCount] = await adminRepository.countContent(id);
    return { ...user, questionsCount, answersCount };
  },
};
