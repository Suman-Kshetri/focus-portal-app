import { z } from "zod";

// "" means "remove this image"
const imageUrl = z.union([z.literal(""), z.string().url()]).optional();

export const updateProfileBody = z
  .object({
    firstName: z.string().trim().min(1).max(50).optional(),
    lastName: z.string().trim().max(50).optional(),
    username: z
      .string()
      .trim()
      .toLowerCase()
      .regex(/^[a-z0-9._+-]{3,40}$/, "Username must be 3-40 letters, numbers, . _ + or -")
      .optional(),
    bio: z.string().trim().max(150).optional(),
    location: z.string().trim().max(100).optional(),
    profilePicture: imageUrl,
    bannerImage: imageUrl,
  })
  .strict();

export type UpdateProfileData = z.infer<typeof updateProfileBody>;

export const deleteImageBody = z.object({ url: z.string().url() }).strict();
