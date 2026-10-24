import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

export const envSchema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  PORT: z.coerce.number().positive().default(8000),

  MONGODB_URI: z.string().url(),
  MONGODB_DB_NAME: z.string().default("focusportal"),

  GOOGLE_CLIENT_ID: z.string().endsWith(".apps.googleusercontent.com"),
  JWT_SECRET: z.string().min(32),

  ARCJET_ENV: z.enum(["development", "production"]).default("development"),
  ARCJET_KEY: z.string().min(1),

  CLOUDINARY_CLOUD_NAME: z.string().min(1),
  CLOUDINARY_API_KEY: z.string().min(1),
  CLOUDINARY_API_SECRET: z.string().min(1),

  TIGRIS_ENDPOINT: z.string().url(),
  TIGRIS_ACCESS_KEY_ID: z.string().min(1),
  TIGRIS_SECRET_ACCESS_KEY: z.string().min(1),
  TIGRIS_BUCKET: z.string().min(1),
});

const env = envSchema.parse(process.env);

const config = {
  port: env.PORT,
  nodeEnv: env.NODE_ENV,

  databaseName: env.MONGODB_DB_NAME,
  databaseURI: env.MONGODB_URI,

  auth: {
    googleClientId: env.GOOGLE_CLIENT_ID,
    jwtSecret: env.JWT_SECRET,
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

  tigris: {
    endpoint: env.TIGRIS_ENDPOINT,
    accessKeyId: env.TIGRIS_ACCESS_KEY_ID,
    secretAccessKey: env.TIGRIS_SECRET_ACCESS_KEY,
    bucket: env.TIGRIS_BUCKET,
  },
};

export default config;
