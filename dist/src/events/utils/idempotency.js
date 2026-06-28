"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.processIfNotProcessed = exports.markAsProcessed = exports.hasBeenProcessed = void 0;
const prisma_1 = require("@lib/prisma");
/**
 * Check if an event has already been processed by a subscriber.
 * Returns true if already processed (should skip).
 */
const hasBeenProcessed = async (options) => {
    const existing = await prisma_1.prisma.processedEvent.findUnique({
        where: {
            eventId_subscriber: {
                eventId: options.eventId,
                subscriber: options.subscriber,
            },
        },
    });
    return existing !== null;
};
exports.hasBeenProcessed = hasBeenProcessed;
/**
 * Mark an event as processed by a subscriber.
 */
const markAsProcessed = async (options) => {
    await prisma_1.prisma.processedEvent.create({
        data: {
            eventId: options.eventId,
            organizationId: options.organizationId,
            subscriber: options.subscriber,
        },
    });
};
exports.markAsProcessed = markAsProcessed;
/**
 * Idempotent event processing wrapper.
 * Checks if already processed, runs handler if not, then marks as processed.
 * Uses a transaction for atomicity.
 */
const processIfNotProcessed = async (options, handler) => {
    return prisma_1.prisma.$transaction(async (tx) => {
        const existing = await tx.processedEvent.findUnique({
            where: {
                eventId_subscriber: {
                    eventId: options.eventId,
                    subscriber: options.subscriber,
                },
            },
        });
        if (existing)
            return undefined;
        const result = await handler();
        await tx.processedEvent.create({
            data: {
                eventId: options.eventId,
                organizationId: options.organizationId,
                subscriber: options.subscriber,
            },
        });
        return result;
    });
};
exports.processIfNotProcessed = processIfNotProcessed;
