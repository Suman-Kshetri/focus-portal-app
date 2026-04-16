import app from "../server.js";
import connectToDB from "./db/data-source.js";
import config from "./config/index.js";

connectToDB()
  .then(async () => {
    app.listen(config.port, () => {
      console.log(`Server is running on port ${config.port}`);
    });
  })
  .catch((err) => {
    console.log('Failed to connect to the database', err);
    console.log('Exiting the application...');
    process.exit(1);
  });