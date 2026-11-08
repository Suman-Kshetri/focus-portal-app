import { randomBytes } from "node:crypto";

const MAX_USERNAME_LENGTH = 40;

export const buildUsername = (email: string) => {
  const suffix = `_${randomBytes(3).toString("hex")}`;
  const localPart = (email.split("@")[0] ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9._+-]/g, "")
    .slice(0, MAX_USERNAME_LENGTH - suffix.length);
  return `${localPart || "user"}${suffix}`;
};
