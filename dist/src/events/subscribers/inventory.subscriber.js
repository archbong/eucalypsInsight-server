"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerInventorySubscribers = void 0;
const event_bus_1 = require("../core/event.bus");
const prisma_1 = require("@lib/prisma");
const client_1 = require("@prisma/client");
const logger_1 = __importDefault(require("@lib/logger"));
const registerInventorySubscribers = () => {
    event_bus_1.eventBus.on("SALE.CREATED", async (event) => {
        const { id: eventId, organizationId, data } = event;
        const { saleId, items, userId, reference } = data;
        try {
            await prisma_1.prisma.$transaction(async (tx) => {
                // 1. Idempotency Check
                const existing = await tx.processedEvent.findUnique({
                    where: {
                        eventId_subscriber: { eventId, subscriber: "inventory.subscriber" },
                    },
                });
                if (existing)
                    return;
                // 2. Process
                const sale = await tx.sale.findUnique({
                    where: { id: saleId },
                    select: { warehouseId: true },
                });
                if (!sale)
                    throw new Error("Sale not found for inventory deduction");
                for (const item of items) {
                    const inventory = await tx.inventory.update({
                        where: {
                            warehouseId_productId_variantId: {
                                warehouseId: sale.warehouseId,
                                productId: item.productId,
                                variantId: item.variantId || "", // Assuming variantId can be empty string for unique constraint
                            },
                        },
                        data: { quantity: { decrement: item.quantity } },
                    });
                    await tx.inventoryMovement.create({
                        data: {
                            inventoryId: inventory.id,
                            type: client_1.InventoryMovementType.STOCK_OUT,
                            quantity: item.quantity,
                            costPrice: item.unitPrice,
                            reference: reference || saleId,
                            note: `Sale: ${reference || saleId}`,
                            createdById: userId,
                        },
                    });
                }
                // 3. Mark processed
                await tx.processedEvent.create({
                    data: {
                        eventId,
                        organizationId,
                        subscriber: "inventory.subscriber",
                    },
                });
            });
        }
        catch (error) {
            logger_1.default.error({ err: error, eventId, subscriber: "inventory.subscriber" }, `Error processing SALE.CREATED event ${eventId}`);
        }
    });
};
exports.registerInventorySubscribers = registerInventorySubscribers;
