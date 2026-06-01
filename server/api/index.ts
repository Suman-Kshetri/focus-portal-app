
import type { VercelRequest, VercelResponse } from "@vercel/node";
import app from "../src/app.js";
import connectToDB from "../src/db/connection.js";

let dbPromise: Promise<void> | null = null;

export default async function handler(
  req: VercelRequest,
  res: VercelResponse,
) {
  try {
    if (!dbPromise) {
      dbPromise = connectToDB();
    }

    await dbPromise;

    return app(req, res);
  } catch (error) {
    dbPromise = null;

    console.error("Database connection failed:", error);

    return res.status(500).json({
      message: "Internal Server Error",
    });
  }
}
