import fs from "fs/promises";
import path from "path";
import crypto from "crypto";
import logger from "./logger";

export interface StorageProvider {
  upload(key: string, buffer: Buffer, contentType: string): Promise<string>;
  download(key: string): Promise<Buffer>;
  delete(key: string): Promise<void>;
  getSignedUrl(key: string, expiresInSeconds: number): Promise<string>;
}

class LocalStorageProvider implements StorageProvider {
  private basePath: string;

  constructor(basePath: string = "./uploads") {
    this.basePath = basePath;
  }

  async upload(
    key: string,
    buffer: Buffer,
    _contentType: string,
  ): Promise<string> {
    const filePath = path.join(this.basePath, key);
    await fs.mkdir(path.dirname(filePath), { recursive: true });
    await fs.writeFile(filePath, buffer);
    logger.info(
      { type: "storage_upload", key, size: buffer.length },
      "File uploaded to local storage",
    );
    return `/storage/${key}`;
  }

  async download(key: string): Promise<Buffer> {
    const filePath = path.join(this.basePath, key);
    const buffer = await fs.readFile(filePath);
    logger.info(
      { type: "storage_download", key, size: buffer.length },
      "File downloaded from local storage",
    );
    return buffer;
  }

  async delete(key: string): Promise<void> {
    const filePath = path.join(this.basePath, key);
    await fs.unlink(filePath).catch(() => {
      logger.warn(
        { type: "storage_delete_missing", key },
        "Attempted to delete non-existent file",
      );
    });
    logger.info(
      { type: "storage_delete", key },
      "File deleted from local storage",
    );
  }

  async getSignedUrl(
    key: string,
    _expiresInSeconds: number,
  ): Promise<string> {
    // Local storage doesn't sign URLs; return direct path with a token
    const token = crypto.randomBytes(16).toString("hex");
    return `/storage/${key}?token=${token}`;
  }
}

let provider: StorageProvider;

export function getStorage(): StorageProvider {
  if (!provider) {
    const storageType = process.env.STORAGE_TYPE || "local";

    switch (storageType) {
      case "s3":
      case "r2":
        // When @aws-sdk/client-s3 is installed, initialize S3Provider here
        logger.warn(
          { storageType },
          "S3/R2 storage requested but SDK not installed - falling back to local",
        );
        provider = new LocalStorageProvider(
          process.env.STORAGE_LOCAL_PATH || "./uploads",
        );
        break;
      case "local":
      default:
        provider = new LocalStorageProvider(
          process.env.STORAGE_LOCAL_PATH || "./uploads",
        );
        break;
    }

    logger.info(
      { type: "storage_initialized", storageType },
      "Storage provider initialized",
    );
  }

  return provider;
}

// Maximum upload size (default 10MB)
const MAX_UPLOAD_SIZE = parseInt(
  process.env.MAX_UPLOAD_SIZE || "10485760",
);

export function validateUpload(
  buffer: Buffer,
  allowedTypes: string[],
): string | null {
  if (buffer.length > MAX_UPLOAD_SIZE) {
    return `File too large. Maximum size is ${MAX_UPLOAD_SIZE / 1_048_576}MB`;
  }
  // Basic magic number validation could be added here
  // For now, accept all allowed types
  return null;
}
