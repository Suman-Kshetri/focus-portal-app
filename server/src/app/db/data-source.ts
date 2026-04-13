import mongoose from "mongoose";
import config from "../config/index.js";

const connectDB = async () => {
   try {
      const connectionInstance = await mongoose.connect(
         `${config.databaseURI}/${config.databaseName}`
      );
      console.log(`MongoDB connected: ${connectionInstance.connection.host}`);
   } catch (error) {
      console.log(`Error connecting to MongoDB: ${error}`);
      process.exit(1);
   }
};

export default connectDB;