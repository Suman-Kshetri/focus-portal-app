import { randomUUID } from "node:crypto";
import { model, Schema } from "mongoose";
import { FilesError } from "./files.errors.js";

const LOCK_WAIT_MS = 5_000;
const LOCK_LEASE_MS = 60_000;

const lockSchema = new Schema(
  {
    _id: { type: String, required: true },
    token: { type: String, required: true },
    expiresAt: { type: Date, required: true },
  },
  { versionKey: false },
);
lockSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const DriveMutationLock = model("DriveMutationLock", lockSchema);

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function acquire(owner: string): Promise<{ key: string; token: string }> {
  const key = `drive:${owner}`;
  const token = randomUUID();
  const deadline = Date.now() + LOCK_WAIT_MS;

  while (Date.now() < deadline) {
    const now = new Date();
    try {
      const lock = await DriveMutationLock.findOneAndUpdate(
        { _id: key, expiresAt: { $lte: now } },
        { $set: { token, expiresAt: new Date(now.getTime() + LOCK_LEASE_MS) } },
        { upsert: true, new: true },
      )
        .lean()
        .exec();
      if (lock?.token === token) return { key, token };
    } catch (error) {
      if ((error as { code?: number }).code !== 11000) throw error;
    }
    await wait(30 + Math.random() * 40);
  }

  throw new FilesError(409, "Another file operation is in progress, please retry");
}

export async function withDriveLock<T>(owner: string, operation: () => Promise<T>): Promise<T> {
  const { key, token } = await acquire(owner);
  try {
    return await operation();
  } finally {
    await DriveMutationLock.deleteOne({ _id: key, token }).catch((error) => {
      console.error("[files] failed to release mutation lock", error);
    });
  }
}
