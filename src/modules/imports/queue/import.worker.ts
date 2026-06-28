// src/modules/imports/queue/import.worker.ts
import { Worker } from "bullmq";
import { getRedisConnection } from "@lib/redis";
import { prisma } from "@lib/prisma";
import { notificationService } from "@v1/system/notification/core/notification.service";
import logger from "@lib/logger";

const connection = getRedisConnection();

export const importWorker = connection
  ? new Worker(
      "process-import",
      async (job) => {
        const { importJobId, type } = job.data as {
          importJobId: string;
          type: string;
        };
        logger.info(
          { type: "import_job_start", jobId: importJobId },
          "Import job started",
        );

        // Mark as processing
        await prisma.importJob.update({
          where: { id: importJobId },
          data: { status: "processing" },
        });

        try {
          const importJob = await prisma.importJob.findUnique({
            where: { id: importJobId },
          });
          if (!importJob)
            throw new Error(`Import job ${importJobId} not found`);

          const items = (importJob.items as any[]) || [];
          let imported = 0;
          const errors: any[] = [];

          for (const item of items) {
            try {
              const { variants, media, category, supplier, ...productData } =
                item;
              if (!productData.unit) productData.unit = "piece";
              if (
                productData.costPrice !== undefined &&
                productData.costPrice !== ""
              )
                productData.costPrice = Number(
                  String(productData.costPrice).replace(/[$,]/g, ""),
                );
              else productData.costPrice = 0;
              if (
                productData.sellingPrice !== undefined &&
                productData.sellingPrice !== ""
              )
                productData.sellingPrice = Number(
                  String(productData.sellingPrice).replace(/[$,]/g, ""),
                );
              else productData.sellingPrice = 0;

              // Resolve category by name
              let categoryId: string | undefined;
              if (category || item.categoryId) {
                const catName = (category || item.categoryId) as string;
                const cat = await prisma.category.findFirst({
                  where: {
                    organizationId: importJob.organizationId,
                    name: { equals: catName, mode: "insensitive" },
                  },
                });
                if (!cat) {
                  const newCat = await prisma.category.create({
                    data: {
                      name: catName,
                      organizationId: importJob.organizationId,
                    },
                  });
                  categoryId = newCat.id;
                } else {
                  categoryId = cat.id;
                }
              }

              // Resolve supplier by name
              let supplierId: string | undefined;
              if (supplier || item.supplierId) {
                const supName = (supplier || item.supplierId) as string;
                const sup = await prisma.supplier.findFirst({
                  where: {
                    organizationId: importJob.organizationId,
                    name: { equals: supName, mode: "insensitive" },
                  },
                });
                if (!sup) {
                  const newSup = await prisma.supplier.create({
                    data: {
                      name: supName,
                      organizationId: importJob.organizationId,
                    },
                  });
                  supplierId = newSup.id;
                } else {
                  supplierId = sup.id;
                }
              }

              await prisma.product.create({
                data: {
                  ...productData,
                  organizationId: importJob.organizationId,
                  ...(categoryId && { categoryId }),
                  ...(supplierId && { supplierId }),
                  variants: variants
                    ? {
                        create: variants.map((v: any) => ({
                          name: v.name || v.sku || "Default",
                          sku: v.sku,
                          costPrice:
                            Number(v.costPrice) || productData.costPrice || 0,
                          sellingPrice:
                            Number(v.sellingPrice) ||
                            productData.sellingPrice ||
                            0,
                          attributes: v.attributes || {},
                        })),
                      }
                    : undefined,
                },
              });
              imported++;
            } catch (err: any) {
              errors.push({ name: item.name || "unknown", error: err.message });
            }
          }

          // Mark as completed
          await prisma.importJob.update({
            where: { id: importJobId },
            data: {
              status: "completed",
              result: { imported, errors: errors.length, errorDetails: errors },
              completedAt: new Date(),
            },
          });

          // Notify user
          if (importJob.createdById) {
            try {
              await notificationService.createNotification(
                {
                  type: "IMPORT_COMPLETE",
                  title: `Import Complete: ${type}`,
                  message:
                    imported > 0
                      ? `Successfully imported ${imported} ${type}.${errors.length > 0 ? ` ${errors.length} failed.` : ""}`
                      : `Import failed: all ${items.length} ${type} could not be imported.`,
                  data: { importJobId, type, imported, errors: errors.length },
                  priority: "MEDIUM",
                },
                importJob.organizationId,
                importJob.createdById,
              );
            } catch (notifErr: any) {
              logger.warn(
                { err: notifErr },
                "Failed to send import notification",
              );
            }
          }

          logger.info(
            {
              type: "import_job_complete",
              jobId: importJobId,
              imported,
              errors: errors.length,
            },
            "Import job completed",
          );
        } catch (error: any) {
          logger.error(
            { type: "import_job_failed", jobId: importJobId, err: error },
            "Import job failed",
          );
          await prisma.importJob.update({
            where: { id: importJobId },
            data: { status: "failed", error: error.message },
          });
          throw error;
        }
      },
      { connection },
    )
  : null;

if (importWorker) {
  importWorker.on("completed", (job) => {
    logger.info(
      { type: "import_worker_completed", jobId: job?.id },
      "Import worker completed",
    );
  });
  importWorker.on("failed", (job, err) => {
    logger.error(
      { type: "import_worker_failed", jobId: job?.id, err },
      "Import worker failed",
    );
  });
  logger.info(
    { type: "worker_initialized", queue: "process-import" },
    "Import worker initialized",
  );
} else {
  logger.warn("Redis unavailable — import worker disabled");
}
