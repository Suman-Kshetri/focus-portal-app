import { z } from "zod";

export const googleSignInBody = z.object({ idToken: z.string().min(1).max(4096) }).strict();
export const refreshBody = z.object({ refreshToken: z.string().min(1).max(200) }).strict();
