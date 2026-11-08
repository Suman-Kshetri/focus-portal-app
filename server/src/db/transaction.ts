import mongoose, { type ClientSession } from "mongoose";

const MAX_ATTEMPTS = 5;

const isDuplicateKey = (error: unknown): boolean =>
  typeof error === "object" && error !== null && (error as { code?: number }).code === 11000;

const isTransactionsUnsupported = (error: unknown): boolean => {
  if (typeof error !== "object" || error === null) return false;
  const candidate = error as { code?: number; message?: string };
  return (
    candidate.code === 20 ||
    /Transaction numbers are only allowed on a replica set member or mongos/i.test(
      candidate.message ?? "",
    )
  );
};

const isRetryable = (error: unknown): boolean => {
  if (isDuplicateKey(error)) return true;
  if (typeof error !== "object" || error === null) return false;
  const candidate = error as {
    code?: number;
    hasErrorLabel?: (label: string) => boolean;
    errorLabels?: string[];
  };
  if (candidate.code === 112 || candidate.code === 251) return true;
  const labels = candidate.errorLabels ?? [];
  return (
    candidate.hasErrorLabel?.("TransientTransactionError") === true ||
    candidate.hasErrorLabel?.("UnknownTransactionCommitResult") === true ||
    labels.includes("TransientTransactionError") ||
    labels.includes("UnknownTransactionCommitResult")
  );
};

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

let transactionMode: "unknown" | "supported" | "unsupported" = "unknown";

/**
 * Runs `operation` in a MongoDB transaction when the deployment supports one.
 * Standalone MongoDB installations fall back to running the operation directly.
 * Duplicate-key and transient failures are retried from a fresh transaction.
 */
export async function withTransaction<T>(
  operation: (session: ClientSession | null) => Promise<T>,
): Promise<T> {
  if (transactionMode === "unsupported") return operation(null);

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    const session = await mongoose.startSession();
    try {
      let result!: T;
      await session.withTransaction(async () => {
        result = await operation(session);
      });
      transactionMode = "supported";
      return result;
    } catch (error) {
      if (isTransactionsUnsupported(error)) {
        transactionMode = "unsupported";
        return operation(null);
      }
      if (isRetryable(error) && attempt < MAX_ATTEMPTS - 1) {
        await wait(10 * 2 ** attempt + Math.random() * 20);
        continue;
      }
      throw error;
    } finally {
      await session.endSession();
    }
  }

  throw new Error("Transaction failed after retries");
}
