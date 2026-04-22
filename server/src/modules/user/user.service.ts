import { ApiError } from '../../common/errors/api-error.js';
import { userRepository } from './user.repository.js';
import { toPublicProfile } from './dto/user-response.dto.js';

export const userService = {
  // ...existing methods (handleClerkEvent)

  async getPublicProfile(username: string) {
    const user = await userRepository.findByUsername(username);
    if (!user) throw new ApiError(404, 'User not found');
    return toPublicProfile(user);
  },
};