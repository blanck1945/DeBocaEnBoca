import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";

/**
 * Cloudflare R2 (API S3-compatible). Bucket privado: las URLs no son públicas;
 * el admin puede generar presigned GET en otro paso si hace falta.
 *
 * Requiere: R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME
 * Opcional: R2_ENDPOINT (default https://<accountId>.r2.cloudflarestorage.com)
 */

export function isR2DniConfigured(): boolean {
  return Boolean(
    process.env.R2_ACCOUNT_ID &&
      process.env.R2_ACCESS_KEY_ID &&
      process.env.R2_SECRET_ACCESS_KEY &&
      process.env.R2_BUCKET_NAME,
  );
}

function getEndpoint(): string {
  const custom = process.env.R2_ENDPOINT?.trim();
  if (custom) return custom.replace(/\/$/, "");
  const id = process.env.R2_ACCOUNT_ID!;
  return `https://${id}.r2.cloudflarestorage.com`;
}

let client: S3Client | null | undefined;

function getS3(): S3Client | null {
  if (client !== undefined) return client;
  if (!isR2DniConfigured()) {
    client = null;
    return null;
  }
  client = new S3Client({
    region: "auto",
    endpoint: getEndpoint(),
    credentials: {
      accessKeyId: process.env.R2_ACCESS_KEY_ID!,
      secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
    },
  });
  return client;
}

const ALLOWED_TYPES = new Map<string, string>([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
]);

export function extensionForMime(mime: string): string | null {
  const m = mime.toLowerCase().split(";")[0]!.trim();
  return ALLOWED_TYPES.get(m) ?? null;
}

export async function uploadDniToR2(key: string, body: Uint8Array, contentType: string): Promise<void> {
  const s3 = getS3();
  if (!s3) throw new Error("R2 no configurado");
  await s3.send(
    new PutObjectCommand({
      Bucket: process.env.R2_BUCKET_NAME!,
      Key: key,
      Body: body,
      ContentType: contentType,
    }),
  );
}
