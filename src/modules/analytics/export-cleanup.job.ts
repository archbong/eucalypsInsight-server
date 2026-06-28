// src/modules/analytics/export-cleanup.job.ts
import fs from "fs";
import path from "path";
import logger from "@lib/logger";

const EXPORTS_ROOT = path.resolve(process.cwd(), "exports");

const EXPORT_RETENTION_HOURS = Number(process.env.EXPORT_RETENTION_HOURS) || 24;

/**
 * Clean up export files older than the configured retention period.
 * This runs as a scheduled job and should be called periodically.
 */
export const cleanupOldExports = async (): Promise<number> => {
  const cutoff = Date.now() - EXPORT_RETENTION_HOURS * 60 * 60 * 1000;
  let deletedCount = 0;

  logger.info({
    type: "export_cleanup_start",
    retentionHours: EXPORT_RETENTION_HOURS,
    cutoff: new Date(cutoff).toISOString(),
  }, "Starting export cleanup");

  try {
    if (!fs.existsSync(EXPORTS_ROOT)) {
      logger.info({ type: "export_cleanup_no_dir" }, "Exports directory does not exist");
      return 0;
    }

    const orgDirs = fs.readdirSync(EXPORTS_ROOT);

    for (const orgId of orgDirs) {
      const orgPath = path.join(EXPORTS_ROOT, orgId);
      if (!fs.statSync(orgPath).isDirectory()) continue;

      const jobDirs = fs.readdirSync(orgPath);

      for (const jobId of jobDirs) {
        const jobPath = path.join(orgPath, jobId);
        if (!fs.statSync(jobPath).isDirectory()) continue;

        // Check if any file in the directory is old
        const files = fs.readdirSync(jobPath);
        let shouldDelete = false;

        for (const file of files) {
          const filePath = path.join(jobPath, file);
          const stats = fs.statSync(filePath);
          if (stats.mtimeMs < cutoff) {
            shouldDelete = true;
            break;
          }
        }

        if (shouldDelete) {
          // Delete all files in the directory
          for (const file of files) {
            const filePath = path.join(jobPath, file);
            fs.unlinkSync(filePath);
          }
          // Remove the empty directory
          fs.rmdirSync(jobPath);
          deletedCount++;

          logger.info({
            type: "export_cleanup_deleted",
            organizationId: orgId,
            jobId,
          }, `Deleted expired export: ${orgId}/${jobId}`);
        }
      }

      // Remove org directory if empty
      const remaining = fs.readdirSync(orgPath);
      if (remaining.length === 0) {
        fs.rmdirSync(orgPath);
      }
    }

    logger.info({
      type: "export_cleanup_complete",
      deletedCount,
    }, `Export cleanup completed: ${deletedCount} files deleted`);

    return deletedCount;
  } catch (error: any) {
    logger.error({
      type: "export_cleanup_error",
      err: error,
    }, "Export cleanup failed");
    return deletedCount;
  }
};
