"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerInvoiceSubscribers = void 0;
const event_bus_1 = require("../core/event.bus");
const prisma_1 = require("@lib/prisma");
const client_1 = require("@prisma/client");
const logger_1 = __importDefault(require("@lib/logger"));
const registerInvoiceSubscribers = () => {
    event_bus_1.eventBus.on("SALE.CREATED", async (event) => {
        const { id: eventId, organizationId, data } = event;
        const { saleId, invoiceNumber, paymentStatus } = data;
        try {
            await prisma_1.prisma.$transaction(async (tx) => {
                // 1. Idempotency Check
                const existing = await tx.processedEvent.findUnique({
                    where: {
                        eventId_subscriber: { eventId, subscriber: "invoice.subscriber" },
                    },
                });
                if (existing)
                    return;
                // 2. Process
                const dueDate = new Date();
                dueDate.setDate(dueDate.getDate() + 7); // 7 days due date by default
                await tx.saleInvoice.create({
                    data: {
                        number: invoiceNumber,
                        saleId,
                        organizationId,
                        status: paymentStatus === "PAID"
                            ? client_1.InvoiceStatus.PAID
                            : client_1.InvoiceStatus.ISSUED,
                        dueDate,
                    },
                });
                // 3. Mark processed
                await tx.processedEvent.create({
                    data: {
                        eventId,
                        organizationId,
                        subscriber: "invoice.subscriber",
                    },
                });
            });
        }
        catch (error) {
            logger_1.default.error({ err: error, eventId, subscriber: "invoice.subscriber" }, `Error processing SALE.CREATED event ${eventId}`);
        }
    });
};
exports.registerInvoiceSubscribers = registerInvoiceSubscribers;
