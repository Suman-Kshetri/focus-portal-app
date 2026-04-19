import dotenv from "dotenv";

dotenv.config();

const config = {
  port: process.env.PORT ? Number(process.env.PORT) : 8000,
  databaseName: process.env.MONGODB_DB_NAME || "focusportal",
  databaseURI: process.env.MONGODB_URI,
  clerk: {
    publishableKey: process.env.CLERK_PUBLISHABLE_KEY,
    secretKey: process.env.CLERK_SECRET_KEY,
  },
  arcjet: {
    env: process.env.ARCJET_ENV || "development",
    key: process.env.ARCJET_KEY,
  },
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME,
    apiKey: process.env.CLOUDINARY_API_KEY,
    apiSecret: process.env.CLOUDINARY_API_SECRET,
  },
};

export default config;