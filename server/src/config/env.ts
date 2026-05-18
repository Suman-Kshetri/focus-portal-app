import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

export const envSchema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  PORT: z.coerce.number().positive().default(8000),

  MONGODB_URI: z.string().url(),
  MONGODB_DB_NAME: z.string().default("focusportal"),

  CLERK_PUBLISHABLE_KEY: z.string().min(1),
  CLERK_SECRET_KEY: z.string().min(1),

  ARCJET_ENV: z.enum(["development", "production"]).default("development"),
  ARCJET_KEY: z.string().min(1),

  CLOUDINARY_CLOUD_NAME: z.string().min(1),
  CLOUDINARY_API_KEY: z.string().min(1),
  CLOUDINARY_API_SECRET: z.string().min(1),
});

const env = envSchema.parse(process.env);

const config = {
  port: env.PORT,
  nodeEnv: env.NODE_ENV,

  databaseName: env.MONGODB_DB_NAME,
  databaseURI: env.MONGODB_URI,

  clerk: {
    publishableKey: env.CLERK_PUBLISHABLE_KEY,
    secretKey: env.CLERK_SECRET_KEY,
  },

  arcjet: {
    env: env.ARCJET_ENV,
    key: env.ARCJET_KEY,
  },

  cloudinary: {
    cloudName: env.CLOUDINARY_CLOUD_NAME,
    apiKey: env.CLOUDINARY_API_KEY,
    apiSecret: env.CLOUDINARY_API_SECRET,
  },
};

export default config;
