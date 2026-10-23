import express from "express";
import { authenticate } from "../../common/middlewares/authenticate.js";
import { filesErrorHandler } from "./files.http.js";
import {
  createFolder,
  deleteFolder,
  getAllFoldersWithPaths,
  getFolderContents,
  getFolderPath,
  getRootFolders,
  moveFolder,
  renameFolder,
} from "./folder.controller.js";

const folderRoute: express.Router = express.Router();

folderRoute.use(authenticate);

folderRoute.post("/create", createFolder);
// Fixed paths come before "/:folderId" so they are not read as an id.
folderRoute.get("/root", getRootFolders);
folderRoute.get("/all/with-paths", getAllFoldersWithPaths);
folderRoute.get("/:folderId", getFolderContents);
folderRoute.get("/:folderId/path", getFolderPath);
folderRoute.patch("/:folderId/edit", renameFolder);
folderRoute.put("/:folderId/move", moveFolder);
folderRoute.delete("/:folderId/delete", deleteFolder);

folderRoute.use(filesErrorHandler);

export default folderRoute;
