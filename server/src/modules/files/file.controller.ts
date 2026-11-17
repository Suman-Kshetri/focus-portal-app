import type { Request, Response } from "express";
import { fileService } from "./file.service.js";
import { getParamId, getUserId, ok } from "./files.http.js";
import * as schema from "./files.validation.js";

export async function createUploadUrl(req: Request, res: Response) {
  const input = schema.uploadUrlBody.parse(req.body);
  ok(res, await fileService.createUpload(getUserId(req), input), 201);
}

export async function completeUpload(req: Request, res: Response) {
  ok(res, await fileService.completeUpload(getUserId(req), getParamId(req)));
}

export async function cancelUpload(req: Request, res: Response) {
  await fileService.cancelUpload(getUserId(req), getParamId(req));
  ok(res, null);
}

export async function createFile(req: Request, res: Response) {
  const input = schema.createFileBody.parse(req.body);
  ok(res, await fileService.create(getUserId(req), input), 201);
}

export async function listFiles(req: Request, res: Response) {
  const folderId = schema.folderIdParam.parse(req.params.folderId);
  ok(res, await fileService.list(getUserId(req), folderId));
}

export async function fileCount(req: Request, res: Response) {
  ok(res, await fileService.count(getUserId(req)));
}

export async function getFile(req: Request, res: Response) {
  ok(res, await fileService.get(getUserId(req), getParamId(req)));
}

export async function readFileContent(req: Request, res: Response) {
  ok(res, await fileService.readContent(getUserId(req), getParamId(req)));
}

export async function editFile(req: Request, res: Response) {
  const { content } = schema.editFileBody.parse(req.body);
  ok(res, await fileService.edit(getUserId(req), getParamId(req), content));
}

export async function moveFile(req: Request, res: Response) {
  const { folderId } = schema.moveFileBody.parse(req.body);
  ok(res, await fileService.move(getUserId(req), getParamId(req), folderId));
}

export async function renameFile(req: Request, res: Response) {
  const { fileName } = schema.renameFileBody.parse(req.body);
  ok(res, await fileService.rename(getUserId(req), getParamId(req), fileName));
}

export async function deleteFile(req: Request, res: Response) {
  await fileService.remove(getUserId(req), getParamId(req));
  ok(res, null);
}

export async function downloadFile(req: Request, res: Response) {
  ok(res, await fileService.url(getUserId(req), getParamId(req), "download"));
}

export async function viewFile(req: Request, res: Response) {
  ok(res, await fileService.url(getUserId(req), getParamId(req), "view"));
}
