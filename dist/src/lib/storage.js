"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getStorage = getStorage;
exports.validateUpload = validateUpload;
const promises_1 = __importDefault(require("fs/promises"));
const path_1 = __importDefault(require("path"));
const crypto_1 = __importDefault(require("crypto"));
const logger_1 = __importDefault(require("./logger"));
class LocalStorageProvider {
    constructor(basePath = "./uploads") {
        this.basePath = basePath;
    }
    async upload(key, buffer, _contentType) {
        const filePath = path_1.default.join(this.basePath, key);
        await promises_1.default.mkdir(path_1.default.dirname(filePath), { recursive: true });
        await promises_1.default.writeFile(filePath, buffer);
        logger_1.default.info({ type: "storage_upload", key, size: buffer.length }, "File uploaded to local storage");
        return `/storage/${key}`;
    }
    async download(key) {
        const filePath = path_1.default.join(this.basePath, key);
        const buffer = await promises_1.default.readFile(filePath);
        logger_1.default.info({ type: "storage_download", key, size: buffer.length }, "File downloaded from local storage");
        return buffer;
    }
    async delete(key) {
        const filePath = path_1.default.join(this.basePath, key);
        await promises_1.default.unlink(filePath).catch(() => {
            logger_1.default.warn({ type: "storage_delete_missing", key }, "Attempted to delete non-existent file");
        });
        logger_1.default.info({ type: "storage_delete", key }, "File deleted from local storage");
    }
    async getSignedUrl(key, _expiresInSeconds) {
        // Local storage doesn't sign URLs; return direct path with a token
        const token = crypto_1.default.randomBytes(16).toString("hex");
        return `/storage/${key}?token=${token}`;
    }
}
let provider;
function getStorage() {
    if (!provider) {
        const storageType = process.env.STORAGE_TYPE || "local";
        switch (storageType) {
            case "s3":
            case "r2":
                // When @aws-sdk/client-s3 is installed, initialize S3Provider here
                logger_1.default.warn({ storageType }, "S3/R2 storage requested but SDK not installed - falling back to local");
                provider = new LocalStorageProvider(process.env.STORAGE_LOCAL_PATH || "./uploads");
                break;
            case "local":
            default:
                provider = new LocalStorageProvider(process.env.STORAGE_LOCAL_PATH || "./uploads");
                break;
        }
        logger_1.default.info({ type: "storage_initialized", storageType }, "Storage provider initialized");
    }
    return provider;
}
// Maximum upload size (default 10MB)
const MAX_UPLOAD_SIZE = parseInt(process.env.MAX_UPLOAD_SIZE || "10485760");
function validateUpload(buffer, allowedTypes) {
    if (buffer.length > MAX_UPLOAD_SIZE) {
        return `File too large. Maximum size is ${MAX_UPLOAD_SIZE / 1048576}MB`;
    }
    // Basic magic number validation could be added here
    // For now, accept all allowed types
    return null;
}
