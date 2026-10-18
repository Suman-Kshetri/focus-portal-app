import { v2 as cloudinary } from "cloudinary";
import { ApiError } from "../common/errors/api-error.js";
import "./cloudinary.js";

const DEFAULT_FOLDER = "questions";

const uploadOne = (buffer: Buffer, folder: string): Promise<string> =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder, resource_type: "image" },
      (error, result) => {
        if (error || !result) return reject(error ?? new Error("Empty Cloudinary response"));
        resolve(result.secure_url);
      },
    );
    stream.end(buffer);
  });

export const publicIdFromUrl = (url: string): string | null => {
  const match = /\/upload\/(?:[^/]+\/)*?(?:v\d+\/)?([^/]+(?:\/[^/]+)*)\.[a-z0-9]+(?:\?.*)?$/i.exec(
    url,
  );
  return match?.[1] ?? null;
};

export const deleteImagesByUrl = async (urls: string[]): Promise<void> => {
  await Promise.allSettled(
    urls.map(async (url) => {
      const publicId = publicIdFromUrl(url);
      if (publicId) await cloudinary.uploader.destroy(publicId, { resource_type: "image" });
    }),
  );
};

export const uploadImageBuffers = async (
  files: Express.Multer.File[],
  folder: string = DEFAULT_FOLDER,
): Promise<string[]> => {
  if (files.length === 0) return [];

  const results = await Promise.allSettled(files.map((file) => uploadOne(file.buffer, folder)));
  const uploaded = results.flatMap((r) => (r.status === "fulfilled" ? [r.value] : []));

  if (uploaded.length !== files.length) {
    await deleteImagesByUrl(uploaded);
    throw new ApiError(502, "Image upload failed, please try again");
  }
  return uploaded;
};
