"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.cleanupOldExports = void 0;
// src/modules/analytics/export-cleanup.job.ts
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const logger_1 = __importDefault(require("@lib/logger"));
const EXPORTS_ROOT = path_1.default.resolve(process.cwd(), "exports");
const EXPORT_RETENTION_HOURS = Number(process.env.EXPORT_RETENTION_HOURS) || 24;
/**
 * Clean up export files older than the configured retention period.
 * This runs as a scheduled job and should be called periodically.
 */
const cleanupOldExports = async () => {
    const cutoff = Date.now() - EXPORT_RETENTION_HOURS * 60 * 60 * 1000;
    let deletedCount = 0;
    logger_1.default.info({
        type: "export_cleanup_start",
        retentionHours: EXPORT_RETENTION_HOURS,
        cutoff: new Date(cutoff).toISOString(),
    }, "Starting export cleanup");
    try {
        if (!fs_1.default.existsSync(EXPORTS_ROOT)) {
            logger_1.default.info({ type: "export_cleanup_no_dir" }, "Exports directory does not exist");
            return 0;
        }
        const orgDirs = fs_1.default.readdirSync(EXPORTS_ROOT);
        for (const orgId of orgDirs) {
            const orgPath = path_1.default.join(EXPORTS_ROOT, orgId);
            if (!fs_1.default.statSync(orgPath).isDirectory())
                continue;
            const jobDirs = fs_1.default.readdirSync(orgPath);
            for (const jobId of jobDirs) {
                const jobPath = path_1.default.join(orgPath, jobId);
                if (!fs_1.default.statSync(jobPath).isDirectory())
                    continue;
                // Check if any file in the directory is old
                const files = fs_1.default.readdirSync(jobPath);
                let shouldDelete = false;
                for (const file of files) {
                    const filePath = path_1.default.join(jobPath, file);
                    const stats = fs_1.default.statSync(filePath);
                    if (stats.mtimeMs < cutoff) {
                        shouldDelete = true;
                        break;
                    }
                }
                if (shouldDelete) {
                    // Delete all files in the directory
                    for (const file of files) {
                        const filePath = path_1.default.join(jobPath, file);
                        fs_1.default.unlinkSync(filePath);
                    }
                    // Remove the empty directory
                    fs_1.default.rmdirSync(jobPath);
                    deletedCount++;
                    logger_1.default.info({
                        type: "export_cleanup_deleted",
                        organizationId: orgId,
                        jobId,
                    }, `Deleted expired export: ${orgId}/${jobId}`);
                }
            }
            // Remove org directory if empty
            const remaining = fs_1.default.readdirSync(orgPath);
            if (remaining.length === 0) {
                fs_1.default.rmdirSync(orgPath);
            }
        }
        logger_1.default.info({
            type: "export_cleanup_complete",
            deletedCount,
        }, `Export cleanup completed: ${deletedCount} files deleted`);
        return deletedCount;
    }
    catch (error) {
        logger_1.default.error({
            type: "export_cleanup_error",
            err: error,
        }, "Export cleanup failed");
        return deletedCount;
    }
};
exports.cleanupOldExports = cleanupOldExports;
