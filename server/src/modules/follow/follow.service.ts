import { ApiError } from "../../common/errors/api-error.js";
import { userService } from "../user/user.service.js"

export const followService = {
    async follow(clerkId: string, targetUsername: string) {
        const [ me, targetUser] = await Promise.all([
            userService.getUserProfile(clerkId),
            userService.getPublicProfile(targetUsername)
        ]);
        if(me._id.equals(targetUser._id)) {
            throw new ApiError(400, "You cannot follow yourself");
        }

        const created = await followRepository.createFollow(me.id, targetUser.id);
    }
}