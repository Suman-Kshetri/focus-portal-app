import { ApiError, useApi } from '@/api/client';
import { ENDPOINTS } from '@/api/endpoints';
import { useDashboardQuery } from '@/hooks/useDashboardQuery';
import type { QuestionSummary } from '@/hooks/useDashboard';
import { toList } from '@/lib/toList';

export type AdminUser = {
  _id: string;
  username?: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  profilePicture?: string;
  role?: 'user' | 'admin';
};

export type AdminDashboardData = {
  users: AdminUser[];
  questions: QuestionSummary[];
};

const USER_PAGE_SIZE = 50;

export function useAdminDashboard() {
  const api = useApi();

  return useDashboardQuery<AdminDashboardData>(['dashboard', 'admin'], async () => {
    const [usersRes, questionsRes] = await Promise.all([
      api<unknown>(`${ENDPOINTS.admin.users}?limit=${USER_PAGE_SIZE}`),
      api<unknown>(ENDPOINTS.questions.root),
    ]);
    const users = toList<AdminUser>(usersRes);
    const questions = toList<QuestionSummary>(questionsRes);
    if (!users || !questions) throw new ApiError(200, 'Unexpected response from the server');

    return { users, questions };
  });
}
