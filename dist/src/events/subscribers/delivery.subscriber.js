"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerDeliverySubscribers = void 0;
const event_bus_1 = require("../core/event.bus");
const prisma_1 = require("@lib/prisma");
const logger_1 = __importDefault(require("@lib/logger"));
const registerDeliverySubscribers = () => {
    event_bus_1.eventBus.on("SALE.CREATED", async (event) => {
        const { id: eventId, organizationId, data } = event;
        const { saleId, customerId, delivery } = data;
        if (!delivery)
            return; // No delivery provided
        try {
            await prisma_1.prisma.$transaction(async (tx) => {
                // 1. Idempotency Check
                const existing = await tx.processedEvent.findUnique({
                    where: {
                        eventId_subscriber: { eventId, subscriber: "delivery.subscriber" },
                    },
                });
                if (existing)
                    return;
                // 2. Process
                await tx.delivery.create({
                    data: {
                        saleId,
                        customerId,
                        deliveryAddress: delivery.deliveryAddress,
                        city: delivery.city,
                        state: delivery.state,
                        deliveryFee: delivery.deliveryFee,
                        estimatedAt: delivery.estimatedAt,
                        notes: delivery.notes,
                        assignedToId: delivery.assignedToId,
                    },
                });
                // 3. Mark processed
                await tx.processedEvent.create({
                    data: {
                        eventId,
                        organizationId,
                        subscriber: "delivery.subscriber",
                    },
                });
            });
        }
        catch (error) {
            logger_1.default.error({ err: error, eventId, subscriber: "delivery.subscriber" }, `Error processing SALE.CREATED event ${eventId}`);
        }
    });
};
exports.registerDeliverySubscribers = registerDeliverySubscribers;
