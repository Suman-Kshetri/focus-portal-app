import { z } from "zod";

const objectId = z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid id");

export const listQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(50).default(20),
  cursor: objectId.optional(),
});

export const idParamSchema = z.object({ id: objectId });

export type ListQuery = z.infer<typeof listQuerySchema>;
