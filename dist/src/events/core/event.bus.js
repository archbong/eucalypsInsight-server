"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.eventBus = void 0;
const crypto_1 = require("crypto");
const prisma_1 = require("@lib/prisma");
const logger_1 = __importDefault(require("@lib/logger"));
class EventBus {
    constructor() {
        this.handlers = new Map();
        this.initialized = false;
        this.deferredQueue = [];
    }
    /**
     * Register a handler for an event type
     */
    on(event, handler) {
        if (!this.handlers.has(event)) {
            this.handlers.set(event, []);
        }
        this.handlers.get(event).push(handler);
    }
    /**
     * Emit an event - persist to DB then notify subscribers
     */
    async emit(event) {
        const fullEvent = {
            id: (0, crypto_1.randomUUID)(),
            timestamp: Date.now(),
            ...event,
        };
        logger_1.default.info({
            type: "event_emitted",
            eventType: event.type,
            eventId: fullEvent.id,
            organizationId: event.organizationId,
        }, "Event emitted");
        // Persist to EventLog
        try {
            await prisma_1.prisma.eventLog.create({
                data: {
                    id: fullEvent.id,
                    type: fullEvent.type,
                    payload: fullEvent.data,
                    organizationId: fullEvent.organizationId,
                    status: "pending",
                },
            });
        }
        catch (error) {
            logger_1.default.error({ err: error, eventType: event.type, eventId: fullEvent.id }, "Failed to persist event to EventLog");
            // Continue even if persistence fails - don't block the event
        }
        const handlers = this.handlers.get(event.type) || [];
        if (handlers.length === 0)
            return;
        // Process handlers asynchronously - do NOT await
        // This ensures events never block the request-response cycle
        // and are never executed inside a database transaction
        setImmediate(() => {
            Promise.allSettled(handlers.map((handler) => this.processWithTracking(fullEvent, handler))).catch((err) => {
                logger_1.default.error({ err, eventId: fullEvent.id }, "Event processing failed");
            });
        });
    }
    /**
     * Defer an event to be emitted after the current transaction commits.
     * This prevents nested transactions when events are emitted inside a Prisma transaction.
     */
    deferEmit(event) {
        this.deferredQueue.push(() => this.emit(event));
        logger_1.default.info({
            type: "event_deferred",
            eventType: event.type,
            organizationId: event.organizationId,
        }, "Event deferred for post-transaction emission");
    }
    /**
     * Flush the deferred queue - process all deferred events.
     * Call this after the current transaction commits.
     */
    async flushDeferred() {
        const queue = this.deferredQueue.splice(0);
        if (queue.length === 0)
            return;
        logger_1.default.info({ type: "deferred_queue_flush", count: queue.length }, `Flushing ${queue.length} deferred events`);
        await Promise.allSettled(queue.map((fn) => fn()));
    }
    /**
     * Process a single handler with EventLog status tracking
     */
    async processWithTracking(event, handler) {
        const subscriberName = handler.name || "anonymous";
        try {
            // Mark as processing
            await prisma_1.prisma.eventLog
                .update({
                where: { id: event.id },
                data: { status: "processing" },
            })
                .catch(() => { }); // Ignore if event log entry doesn't exist
            await handler(event);
            // Mark as completed
            await prisma_1.prisma.eventLog
                .update({
                where: { id: event.id },
                data: {
                    status: "completed",
                    processedAt: new Date(),
                },
            })
                .catch(() => { });
            logger_1.default.info({
                type: "event_processed",
                eventType: event.type,
                eventId: event.id,
                subscriber: subscriberName,
                organizationId: event.organizationId,
            }, "Event processed successfully");
        }
        catch (error) {
            // Mark as failed
            await prisma_1.prisma.eventLog
                .update({
                where: { id: event.id },
                data: {
                    status: "failed",
                    processedAt: new Date(),
                },
            })
                .catch(() => { });
            logger_1.default.error({
                err: error,
                eventType: event.type,
                eventId: event.id,
                subscriber: subscriberName,
                organizationId: event.organizationId,
            }, `Event processing failed for subscriber: ${subscriberName}`);
        }
    }
    /**
     * Recover pending/failed events on startup
     */
    async recover() {
        if (this.initialized)
            return;
        this.initialized = true;
        logger_1.default.info({ type: "event_recovery_start" }, "Starting event recovery...");
        try {
            const MAX_RECOVERY_BATCH = 1000;
            const failedOrPending = await prisma_1.prisma.eventLog.findMany({
                where: {
                    status: { in: ["pending", "failed"] },
                },
                orderBy: { createdAt: "asc" },
                take: MAX_RECOVERY_BATCH,
            });
            logger_1.default.info({ count: failedOrPending.length }, `Found ${failedOrPending.length} events to recover`);
            for (const eventLog of failedOrPending) {
                const handlers = this.handlers.get(eventLog.type) || [];
                if (handlers.length === 0)
                    continue;
                const baseEvent = {
                    id: eventLog.id,
                    type: eventLog.type,
                    organizationId: eventLog.organizationId,
                    timestamp: eventLog.createdAt.getTime(),
                    data: eventLog.payload,
                };
                // Use setImmediate to ensure isolation per event
                await new Promise((resolve) => {
                    setImmediate(async () => {
                        await Promise.allSettled(handlers.map((handler) => this.processWithTracking(baseEvent, handler)));
                        resolve();
                    });
                });
            }
            logger_1.default.info({ type: "event_recovery_complete" }, "Event recovery completed");
        }
        catch (error) {
            logger_1.default.error({ err: error }, "Event recovery failed");
        }
    }
    /**
     * Remove all handlers (useful for testing)
     */
    clear() {
        this.handlers.clear();
    }
}
exports.eventBus = new EventBus();
