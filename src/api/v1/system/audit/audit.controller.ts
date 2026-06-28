import { Request, Response, NextFunction } from "express";
import { auditService } from "./audit.service";
import { getLogsSchema } from "./audit.validator";
import { HttpResponse } from "@shared/http/response";
import { zodFieldError } from "@shared/utils/zodFieldError.util";

export const auditController = {
  async getOrgLogs(req: Request, res: Response, next: NextFunction) {
    const result = getLogsSchema.safeParse(req.query);
    if (!result.success) {
      return HttpResponse.badRequest(
        res,
        "Invalid query parameters",
        zodFieldError(result),
      );
    }

    try {
      const data = await auditService.getOrgLogs(req.org!.id, result.data);
      return HttpResponse.success(res, data);
    } catch (err) {
      next(err);
    }
  },

  async getLog(req: Request, res: Response, next: NextFunction) {
    try {
      const log = await auditService.getLog(
        req.params.id as string,
        req.org!.id,
      );
      return HttpResponse.success(res, log);
    } catch (err) {
      next(err);
    }
  },

  async exportLogs(req: Request, res: Response, next: NextFunction) {
    try {
      const { action, entity, from, to, format } = req.query;
      const data = await auditService.exportLogs(req.org!.id, {
        action: action as any,
        entity: entity as string,
        from: from ? new Date(from as string) : undefined,
        to: to ? new Date(to as string) : undefined,
        format: format as "csv" | "pdf" | "excel",
      });

      // Generate the export file
      const formatType = (format as string) || "csv";
      const header = "Action,Entity,EntityID,User,IP Address,Timestamp\n";
      const rows = data.logs
        .map((l: any) =>
          [
            l.action,
            l.entity,
            l.entityId || "",
            l.user ? `${l.user.firstName} ${l.user.lastName}` : "System",
            l.ipAddress || "",
            l.createdAt.toISOString(),
          ].join(","),
        )
        .join("\n");
      const csv = header + rows;
      const dateStr = new Date().toISOString().slice(0, 10);

      if (formatType === "csv") {
        res.setHeader("Content-Type", "text/csv");
        res.setHeader(
          "Content-Disposition",
          `attachment; filename="audit-logs-${dateStr}.csv"`,
        );
        return res.status(200).send(csv);
      }

      if (formatType === "excel") {
        // Generate a simple Excel-compatible TSV that opens in Excel
        const tsv = csv.replace(/,/g, "\t");
        res.setHeader("Content-Type", "application/vnd.ms-excel");
        res.setHeader(
          "Content-Disposition",
          `attachment; filename="audit-logs-${dateStr}.xls"`,
        );
        return res.status(200).send(tsv);
      }

      if (formatType === "pdf") {
        const PDFDocument = require("pdfkit");
        const doc = new PDFDocument({ margin: 50, size: "A4" });
        const chunks: Buffer[] = [];
        doc.on("data", (chunk: Buffer) => chunks.push(chunk));

        const streamEnd = new Promise<Buffer>((resolve) => {
          doc.on("end", () => resolve(Buffer.concat(chunks)));
        });

        doc.fontSize(18).text("Audit Logs Export", { align: "left" });
        doc.fontSize(10).text(`Generated: ${new Date().toISOString()}`);
        doc.text(`Total Records: ${data.logs.length}`);
        doc.moveDown();

        // Table
        doc.fontSize(9);
        const tableTop = doc.y;
        const colX = [50, 130, 220, 350];
        doc.text("Action", colX[0], tableTop);
        doc.text("Entity", colX[1], tableTop);
        doc.text("User", colX[2], tableTop);
        doc.text("Timestamp", colX[3], tableTop);
        doc.moveDown(0.5);

        for (const l of data.logs.slice(0, 100) as any[]) {
          if (doc.y > 780) doc.addPage();
          const rowY = doc.y;
          doc.fontSize(8);
          doc.text(l.action, colX[0], rowY, { width: 70 });
          doc.text(l.entity, colX[1], rowY, { width: 80 });
          doc.text(
            l.user ? `${l.user.firstName} ${l.user.lastName}` : "System",
            colX[2],
            rowY,
            { width: 100 },
          );
          doc.text(
            l.createdAt.toISOString().replace("T", " ").substring(0, 19),
            colX[3],
            rowY,
            { width: 140 },
          );
          doc.moveDown(0.3);
        }

        doc.end();
        const pdfBuffer = await streamEnd;

        res.setHeader("Content-Type", "application/pdf");
        res.setHeader(
          "Content-Disposition",
          `attachment; filename="audit-logs-${dateStr}.pdf"`,
        );
        return res.status(200).send(pdfBuffer);
      }

      return HttpResponse.success(res, {
        format: formatType,
        count: data.logs.length,
      });
    } catch (err) {
      next(err);
    }
  },
};
