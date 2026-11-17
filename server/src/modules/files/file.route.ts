import express from "express";
import { authenticate } from "../../common/middlewares/authenticate.js";
import {
  cancelUpload,
  completeUpload,
  createFile,
  createUploadUrl,
  deleteFile,
  downloadFile,
  editFile,
  fileCount,
  getFile,
  listFiles,
  moveFile,
  readFileContent,
  renameFile,
  viewFile,
} from "./file.controller.js";
import { filesErrorHandler } from "./files.http.js";

const filesRoute: express.Router = express.Router();

filesRoute.use(authenticate);

filesRoute.post("/upload-url", createUploadUrl);
filesRoute.delete("/upload/:id", cancelUpload);
filesRoute.post("/create", createFile);

filesRoute.get("/count", fileCount);
filesRoute.get("/folders/:folderId/files", listFiles);
filesRoute.get("/:id", getFile);
filesRoute.get("/:id/content", readFileContent);
filesRoute.get("/:id/download", downloadFile);
filesRoute.get("/:id/view", viewFile);
filesRoute.post("/:id/complete", completeUpload);
filesRoute.patch("/:id/edit", editFile);
filesRoute.patch("/:id/move", moveFile);
filesRoute.patch("/:id/rename", renameFile);
filesRoute.delete("/delete/:id", deleteFile);

filesRoute.use(filesErrorHandler);

export default filesRoute;
