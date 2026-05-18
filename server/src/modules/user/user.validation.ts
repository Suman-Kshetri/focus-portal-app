import { z } from "zod";

export const updateProfileBody = z
  .object({
    firstName: z.string().trim().min(1).max(50).optional(),
    lastName: z.string().trim().min(1).max(50).optional(),
    bio: z.string().trim().max(150).optional(),
    location: z.string().trim().max(100).optional(),
    profilePicture: z.string().url().optional(),
    bannerImage: z.string().url().optional(),
  })
  .strict();
