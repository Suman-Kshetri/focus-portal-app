import {
  DeleteObjectsCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

const URL_TTL_SECONDS = 300;

let client: S3Client | undefined;

function env(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable: ${name}`);
  return value;
}

function s3(): S3Client {
  client ??= new S3Client({
    region: "auto",
    endpoint: env("TIGRIS_ENDPOINT"),
    credentials: {
      accessKeyId: env("TIGRIS_ACCESS_KEY_ID"),
      secretAccessKey: env("TIGRIS_SECRET_ACCESS_KEY"),
    },
    requestChecksumCalculation: "WHEN_REQUIRED",
    responseChecksumValidation: "WHEN_REQUIRED",
  });
  return client;
}

const bucket = () => env("TIGRIS_BUCKET");

export function presignUpload(key: string, mimeType: string, size: number) {
  const command = new PutObjectCommand({
    Bucket: bucket(),
    Key: key,
    ContentType: mimeType,
    ContentLength: size,
  });
  return getSignedUrl(s3(), command, {
    expiresIn: URL_TTL_SECONDS,
    signableHeaders: new Set(["content-type", "content-length"]),
  });
}

export function presignGet(key: string, fileName: string, inline: boolean) {
  const disposition = inline ? "inline" : "attachment";
  const command = new GetObjectCommand({
    Bucket: bucket(),
    Key: key,
    ResponseContentDisposition: `${disposition}; filename*=UTF-8''${encodeURIComponent(fileName)}`,
  });
  return getSignedUrl(s3(), command, { expiresIn: URL_TTL_SECONDS });
}

export async function putObject(key: string, body: Buffer, mimeType: string) {
  await s3().send(
    new PutObjectCommand({ Bucket: bucket(), Key: key, Body: body, ContentType: mimeType }),
  );
}

export async function getObject(key: string): Promise<Buffer> {
  const result = await s3().send(new GetObjectCommand({ Bucket: bucket(), Key: key }));
  return Buffer.from(await result.Body!.transformToByteArray());
}

/** Returns null when the object does not exist. */
export async function headObject(key: string) {
  try {
    const head = await s3().send(new HeadObjectCommand({ Bucket: bucket(), Key: key }));
    return { size: head.ContentLength ?? 0, mimeType: head.ContentType ?? "" };
  } catch (error) {
    const status = (error as { $metadata?: { httpStatusCode?: number } }).$metadata?.httpStatusCode;
    if (status === 404) return null;
    throw error;
  }
}

export async function deleteObjects(keys: string[]): Promise<void> {
  for (let i = 0; i < keys.length; i += 1000) {
    const result = await s3().send(
      new DeleteObjectsCommand({
        Bucket: bucket(),
        Delete: {
          Objects: keys.slice(i, i + 1000).map((Key) => ({ Key })),
          Quiet: true,
        },
      }),
    );
    if (result.Errors?.length) {
      throw new Error(`Failed to delete ${result.Errors.length} object(s) from storage`);
    }
  }
}
