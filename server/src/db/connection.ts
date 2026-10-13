import mongoose from "mongoose";
import config from "../config/env.js";

let pending: Promise<typeof mongoose> | null = null;

const connectDB = (): Promise<typeof mongoose> => {
  pending ??= mongoose
    .connect(config.databaseURI, { dbName: config.databaseName })
    .catch((error) => {
      pending = null; // allow the next request to retry
      throw error;
    });
  return pending;
};

export default connectDB;
