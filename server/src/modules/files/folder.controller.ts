import type { Request, Response } from "express";
import { getParamId, getUserId, ok } from "./files.http.js";
import * as schema from "./files.validation.js";
import { folderService } from "./folder.service.js";

export async function createFolder(req: Request, res: Response) {
  const { folderName, parentFolder } = schema.createFolderBody.parse(req.body);
  ok(res, await folderService.create(getUserId(req), folderName, parentFolder), 201);
}

export async function getRootFolders(req: Request, res: Response) {
  ok(res, await folderService.contents(getUserId(req), null));
}

export async function getFolderContents(req: Request, res: Response) {
  const folderId = getParamId(req, "folderId");
  ok(res, await folderService.contents(getUserId(req), folderId));
}

export async function getAllFoldersWithPaths(req: Request, res: Response) {
  ok(res, await folderService.allWithPaths(getUserId(req)));
}

export async function getFolderPath(req: Request, res: Response) {
  ok(res, await folderService.path(getUserId(req), getParamId(req, "folderId")));
}

export async function renameFolder(req: Request, res: Response) {
  const { folderName } = schema.renameFolderBody.parse(req.body);
  ok(res, await folderService.rename(getUserId(req), getParamId(req, "folderId"), folderName));
}

export async function moveFolder(req: Request, res: Response) {
  const { newParentId } = schema.moveFolderBody.parse(req.body);
  ok(res, await folderService.move(getUserId(req), getParamId(req, "folderId"), newParentId));
}

export async function deleteFolder(req: Request, res: Response) {
  await folderService.remove(getUserId(req), getParamId(req, "folderId"));
  ok(res, null);
}
