import { prisma } from "@lib/prisma";
import { auditService } from "@v1/system/audit/audit.service";
import { Prisma } from "@prisma/client";
import type {
  UpdateInvoiceInput,
  InvoiceQueryInput,
} from "./invoice.validator";
// eslint-disable-next-line @typescript-eslint/no-var-requires
const PDFDocument = require("pdfkit");

const formatAmount = (amountInCents: number): string => {
  const naira = amountInCents / 100;
  return `₦${naira.toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

export const invoiceService = {
  async getInvoices(organizationId: string, query: InvoiceQueryInput) {
    const { status, from, to, page, limit } = query;
    const skip = (page - 1) * limit;

    const where: Prisma.SaleInvoiceWhereInput = {
      organizationId,
      ...(status && { status }),
      ...(from || to
        ? {
            createdAt: {
              ...(from && { gte: from }),
              ...(to && { lte: to }),
            },
          }
        : {}),
    };

    const [invoices, total] = await prisma.$transaction([
      prisma.saleInvoice.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
        include: {
          sale: {
            include: {
              customer: true,
              items: { include: { product: true, variant: true } },
            },
          },
        },
      }),
      prisma.saleInvoice.count({ where }),
    ]);

    return {
      invoices,
      pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  },

  async getInvoice(invoiceId: string, organizationId: string) {
    const invoice = await prisma.saleInvoice.findFirst({
      where: { id: invoiceId, organizationId },
      include: {
        sale: {
          include: {
            customer: true,
            items: { include: { product: true, variant: true } },
            delivery: true,
            createdBy: {
              select: { id: true, firstName: true, lastName: true },
            },
          },
        },
        organization: {
          select: { id: true, name: true, slug: true, logoUrl: true },
        },
      },
    });

    if (!invoice) throw new Error("Invoice not found");
    return invoice;
  },

  async updateInvoice(
    invoiceId: string,
    input: UpdateInvoiceInput,
    organizationId: string,
    userId: string,
  ) {
    const invoice = await prisma.saleInvoice.findFirst({
      where: { id: invoiceId, organizationId },
    });

    if (!invoice) throw new Error("Invoice not found");

    const updated = await prisma.saleInvoice.update({
      where: { id: invoiceId },
      data: input,
    });

    await auditService.log({
      action: "UPDATED",
      entity: "SaleInvoice",
      entityId: invoiceId,
      organizationId,
      userId,
      metadata: input,
    });

    return updated;
  },

  async getInvoiceStats(organizationId: string) {
    const [total, paid, unpaid, overdue] = await Promise.all([
      prisma.saleInvoice.count({ where: { organizationId } }),
      prisma.saleInvoice.count({ where: { organizationId, status: "PAID" } }),
      prisma.saleInvoice.count({ where: { organizationId, status: "ISSUED" } }),
      prisma.saleInvoice.count({
        where: {
          organizationId,
          status: "ISSUED",
          dueDate: { lt: new Date() },
        },
      }),
    ]);

    return { total, paid, unpaid, overdue };
  },

  async downloadInvoice(
    invoiceId: string,
    organizationId: string,
  ): Promise<{ pdf: Buffer; number: string }> {
    const invoice = await prisma.saleInvoice.findFirst({
      where: { id: invoiceId, organizationId },
      include: {
        sale: {
          include: {
            customer: true,
            items: { include: { product: true, variant: true } },
          },
        },
        organization: {
          select: { id: true, name: true, slug: true, logoUrl: true },
        },
      },
    });

    if (!invoice) throw new Error("Invoice not found");

    const chunks: Buffer[] = [];
    const doc = new PDFDocument({ margin: 50 });

    return new Promise((resolve, reject) => {
      doc.on("data", (chunk: Buffer) => chunks.push(chunk));
      doc.on("end", () =>
        resolve({ pdf: Buffer.concat(chunks), number: invoice.number }),
      );
      doc.on("error", reject);

      // Header
      doc
        .fontSize(20)
        .font("Helvetica-Bold")
        .text(invoice.organization?.name || "Organization", { align: "right" });
      doc
        .fontSize(10)
        .font("Helvetica")
        .text(`Invoice #${invoice.number}`, { align: "right" });
      doc.moveDown();

      // Divider
      doc.moveTo(50, doc.y).lineTo(545, doc.y).stroke();
      doc.moveDown();

      // Bill To
      doc.fontSize(12).font("Helvetica-Bold").text("Bill To:");
      doc.fontSize(10).font("Helvetica");
      if (invoice.sale?.customer) {
        const c = invoice.sale.customer;
        doc.text(`${c.firstName} ${c.lastName || ""}`);
        if (c.email) doc.text(c.email);
        if (c.phone) doc.text(c.phone);
      } else {
        doc.text("Walk-in Customer");
      }
      doc.moveDown();

      // Invoice details
      doc.fontSize(10);
      doc.text(`Date: ${invoice.createdAt.toLocaleDateString()}`);
      doc.text(`Status: ${invoice.status}`);
      if (invoice.dueDate)
        doc.text(`Due: ${invoice.dueDate.toLocaleDateString()}`);
      doc.moveDown();

      // Items table
      doc.fontSize(12).font("Helvetica-Bold").text("Items", {
        underline: true,
      });
      doc.moveDown(0.5);

      const tableTop = doc.y;
      const col1 = 50;
      const col2 = 220;
      const col3 = 310;
      const col4 = 400;
      const col5 = 490;

      doc.fontSize(9).font("Helvetica-Bold");
      doc.text("Item", col1, tableTop);
      doc.text("Qty", col2, tableTop);
      doc.text("Unit Price", col3, tableTop);
      doc.text("Discount", col4, tableTop);
      doc.text("Total", col5, tableTop);
      doc.moveDown();

      let y = doc.y;
      doc.font("Helvetica");
      const items = invoice.sale?.items || [];
      for (const item of items) {
        const productName = item.product?.name || "Product";
        const variantName = item.variant ? ` (${item.variant.name})` : "";
        doc.text(`${productName}${variantName}`.substring(0, 30), col1, y);
        doc.text(item.quantity.toString(), col2, y);
        doc.text(formatAmount(item.unitPrice), col3, y);
        doc.text(formatAmount(item.discountAmount || 0), col4, y);
        doc.text(formatAmount(item.totalAmount), col5, y);
        y = doc.y + 2;
      }

      // Totals
      doc.moveDown();
      const sale = invoice.sale;
      if (sale) {
        doc.moveTo(350, doc.y).lineTo(545, doc.y).stroke();
        doc.moveDown(0.5);
        doc.font("Helvetica");
        doc.text(`Subtotal: ${formatAmount(sale.subTotal)}`, {
          align: "right",
        });
        if (sale.discountAmount > 0)
          doc.text(`Discount: -${formatAmount(sale.discountAmount)}`, {
            align: "right",
          });
        if (sale.taxAmount > 0)
          doc.text(`Tax: ${formatAmount(sale.taxAmount)}`, { align: "right" });
        doc.font("Helvetica-Bold");
        doc.text(`Total: ${formatAmount(sale.totalAmount)}`, {
          align: "right",
        });
        doc.font("Helvetica");
        doc.text(`Paid: ${formatAmount(sale.amountPaid)}`, { align: "right" });
        doc.text(`Balance: ${formatAmount(sale.balanceDue)}`, {
          align: "right",
        });
      }

      // Footer
      doc.moveDown(2);
      doc
        .fontSize(8)
        .font("Helvetica")
        .text("Thank you for your business!", { align: "center" });

      doc.end();
    });
  },
};
