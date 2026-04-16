import dotenv from "dotenv";

dotenv.config();

const config = {
  port: process.env.PORT ? Number(process.env.PORT) : 8000,
  databaseName: process.env.MONGODB_DB_NAME || "focusportal",
  databaseURI: process.env.MONGODB_URI,
};

export default config;