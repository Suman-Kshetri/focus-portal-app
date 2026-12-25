import { randomBytes } from "node:crypto";

export const buildUsername = (email: string) =>
  `${email.split("@")[0]}_${randomBytes(3).toString("hex")}`.toLowerCase();
