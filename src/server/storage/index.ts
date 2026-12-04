import "server-only";
import { mkdir, readFile, unlink, writeFile } from "fs/promises";
import path from "path";
import { randomUUID } from "crypto";
import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import type { DocumentKind, User } from "@/generated/prisma/client";

export const MAX_PDF_BYTES = 5 * 1024 * 1024; // 5 MB
const PDF_MAGIC = "%PDF";

export class FileValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "FileValidationError";
  }
}

export function isPdfFile(file: File): boolean {
  return (
    file.type === "application/pdf" ||
    file.name.toLowerCase().endsWith(".pdf")
  );
}

export async function readFileBytes(file: File): Promise<Uint8Array> {
  const buffer = new Uint8Array(await file.arrayBuffer());
  return buffer;
}

export function assertPdf(bytes: Uint8Array, originalName: string, mimeType: string): void {
  if (bytes.byteLength === 0) throw new FileValidationError("Empty file.");
  if (bytes.byteLength > MAX_PDF_BYTES) throw new FileValidationError("File exceeds 5 MB.");
  const mimeOk = mimeType === "application/pdf" || originalName.toLowerCase().endsWith(".pdf");
  if (!mimeOk) throw new FileValidationError("Only PDF files are accepted.");
  const header = new TextDecoder().decode(bytes.slice(0, 4));
  if (!header.startsWith(PDF_MAGIC)) throw new FileValidationError("Invalid PDF file.");
}

export async function savePdfDocument(opts: {
  user: User;
  kind: DocumentKind;
  file: File;
}): Promise<{ id: string; storageKey: string }> {
  const originalName = sanitizeFilename(opts.file.name || "document.pdf");
  const mimeType = opts.file.type || "application/pdf";
  const bytes = await readFileBytes(opts.file);
  assertPdf(bytes, originalName, mimeType);

  const storageKey = `${opts.user.id}/${randomUUID()}.pdf`;
  await persistBytes(storageKey, bytes);

  const doc = await db.document.create({
    data: {
      userId: opts.user.id,
      kind: opts.kind,
      storageKey,
      originalName,
      mimeType: "application/pdf",
      sizeBytes: bytes.byteLength,
    },
  });

  return { id: doc.id, storageKey: doc.storageKey };
}

async function persistBytes(storageKey: string, bytes: Uint8Array): Promise<void> {
  if (env.storageProvider === "s3") {
    await persistS3(storageKey, bytes);
    return;
  }
  const dir = path.resolve(env.storageLocalDir);
  const dest = path.join(dir, storageKey);
  await mkdir(path.dirname(dest), { recursive: true });
  await writeFile(dest, bytes);
}

let s3: S3Client | null = null;

function getS3(): S3Client {
  if (!s3) {
    s3 = new S3Client({
      region: env.s3.region || "auto",
      endpoint: env.s3.endpoint || undefined,
      forcePathStyle: env.s3.forcePathStyle,
      credentials: {
        accessKeyId: env.s3.accessKeyId,
        secretAccessKey: env.s3.secretAccessKey,
      },
    });
  }
  return s3;
}

async function persistS3(storageKey: string, bytes: Uint8Array): Promise<void> {
  if (!env.s3.bucket) throw new FileValidationError("S3 bucket is not configured.");
  await getS3().send(
    new PutObjectCommand({
      Bucket: env.s3.bucket,
      Key: storageKey,
      Body: bytes,
      ContentType: "application/pdf",
    }),
  );
}

export async function readDocumentBytes(storageKey: string): Promise<Buffer> {
  if (env.storageProvider === "s3") {
    if (!env.s3.bucket) throw new FileValidationError("S3 bucket is not configured.");
    const response = await getS3().send(
      new GetObjectCommand({ Bucket: env.s3.bucket, Key: storageKey }),
    );
    if (!response.Body) throw new FileValidationError("Document not found.");
    const bytes = await response.Body.transformToByteArray();
    return Buffer.from(bytes);
  }

  const dir = path.resolve(env.storageLocalDir);
  const file = path.resolve(dir, storageKey);
  if (!file.startsWith(`${dir}${path.sep}`)) {
    throw new FileValidationError("Invalid storage key.");
  }
  return readFile(file);
}

export async function deleteStoredDocument(storageKey: string): Promise<void> {
  if (env.storageProvider === "s3") {
    if (!env.s3.bucket) return;
    await getS3().send(
      new DeleteObjectCommand({ Bucket: env.s3.bucket, Key: storageKey }),
    );
    return;
  }

  const dir = path.resolve(env.storageLocalDir);
  const file = path.resolve(dir, storageKey);
  if (!file.startsWith(`${dir}${path.sep}`)) return;
  await unlink(file).catch((error: NodeJS.ErrnoException) => {
    if (error.code !== "ENOENT") throw error;
  });
}

export function sanitizeFilename(name: string): string {
  const base = name.replace(/[\\/:*?"<>|]/g, "").replace(/\s+/g, " ").trim();
  const safe = base.replace(/[^\w.\- ]/g, "_");
  return safe.slice(0, 200) || "document.pdf";
}
