import dotenv from "dotenv"

dotenv.config()

export default {
    port: process.env.PORT || 8000,
    databaseName: process.env.MONGODB_DB_NAME || "focusportal",
    databaseURI: process.env.MONGODB_URI
}