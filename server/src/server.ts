import express from "express";
import connectToDB from "./app/db/data-source.js";
import config from "./app/config/index.js";

const app: express.Application = express();

connectToDB()
  .then(async () => {
    app.listen(config.port, () => {
      console.log(`Server is running on port ${config.port}`);
    });
  })
  .catch((err) => {
    console.log('Failed to connect to the database', err);
    process.exit(1);
  });