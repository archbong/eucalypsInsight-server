import { BaseEvent, EventType } from "../bus/event.types";
import { EventHandler } from "../handlers/handler.types";
import { randomUUID } from "crypto";
import { prisma } from "@lib/prisma";
import logger from "@lib/logger";

type HandlerMap = Map<EventType, EventHandler[]>;

class EventBus {
  private handlers: HandlerMap = new Map();
  private initialized = false;
  private deferredQueue: Array<() => Promise<void>> = [];

  /**
   * Register a handler for an event type
   */
  on<T = any>(event: EventType, handler: EventHandler<T>) {
    if (!this.handlers.has(event)) {
      this.handlers.set(event, []);
    }

    this.handlers.get(event)!.push(handler);
  }

  /**
   * Emit an event - persist to DB then notify subscribers
   */
  async emit<T = any>(
    event: Omit<BaseEvent<T>, "id" | "timestamp">,
  ): Promise<void> {
    const fullEvent: BaseEvent<T> = {
      id: randomUUID(),
      timestamp: Date.now(),
      ...event,
    };

    logger.info(
      {
        type: "event_emitted",
        eventType: event.type,
        eventId: fullEvent.id,
        organizationId: event.organizationId,
      },
      "Event emitted",
    );

    // Persist to EventLog
    try {
      await prisma.eventLog.create({
        data: {
          id: fullEvent.id,
          type: fullEvent.type,
          payload: fullEvent.data as any,
          organizationId: fullEvent.organizationId,
          status: "pending",
        },
      });
    } catch (error: any) {
      logger.error(
        { err: error, eventType: event.type, eventId: fullEvent.id },
        "Failed to persist event to EventLog",
      );
      // Continue even if persistence fails - don't block the event
    }

    const handlers = this.handlers.get(event.type) || [];
    if (handlers.length === 0) return;

    // Process handlers asynchronously - do NOT await
    // This ensures events never block the request-response cycle
    // and are never executed inside a database transaction
    setImmediate(() => {
      Promise.allSettled(
        handlers.map((handler) => this.processWithTracking(fullEvent, handler)),
      ).catch((err) => {
        logger.error({ err, eventId: fullEvent.id }, "Event processing failed");
      });
    });
  }

  /**
   * Defer an event to be emitted after the current transaction commits.
   * This prevents nested transactions when events are emitted inside a Prisma transaction.
   */
  deferEmit<T = any>(event: Omit<BaseEvent<T>, "id" | "timestamp">): void {
    this.deferredQueue.push(() => this.emit(event));
    logger.info(
      {
        type: "event_deferred",
        eventType: event.type,
        organizationId: event.organizationId,
      },
      "Event deferred for post-transaction emission",
    );
  }

  /**
   * Flush the deferred queue - process all deferred events.
   * Call this after the current transaction commits.
   */
  async flushDeferred(): Promise<void> {
    const queue = this.deferredQueue.splice(0);
    if (queue.length === 0) return;

    logger.info(
      { type: "deferred_queue_flush", count: queue.length },
      `Flushing ${queue.length} deferred events`,
    );

    await Promise.allSettled(queue.map((fn) => fn()));
  }

  /**
   * Process a single handler with EventLog status tracking
   */
  private async processWithTracking<T>(
    event: BaseEvent<T>,
    handler: EventHandler<T>,
  ): Promise<void> {
    const subscriberName = handler.name || "anonymous";

    try {
      // Mark as processing
      await prisma.eventLog
        .update({
          where: { id: event.id },
          data: { status: "processing" },
        })
        .catch(() => {}); // Ignore if event log entry doesn't exist

      await handler(event);

      // Mark as completed
      await prisma.eventLog
        .update({
          where: { id: event.id },
          data: {
            status: "completed",
            processedAt: new Date(),
          },
        })
        .catch(() => {});

      logger.info(
        {
          type: "event_processed",
          eventType: event.type,
          eventId: event.id,
          subscriber: subscriberName,
          organizationId: event.organizationId,
        },
        "Event processed successfully",
      );
    } catch (error: any) {
      // Mark as failed
      await prisma.eventLog
        .update({
          where: { id: event.id },
          data: {
            status: "failed",
            processedAt: new Date(),
          },
        })
        .catch(() => {});

      logger.error(
        {
          err: error,
          eventType: event.type,
          eventId: event.id,
          subscriber: subscriberName,
          organizationId: event.organizationId,
        },
        `Event processing failed for subscriber: ${subscriberName}`,
      );
    }
  }

  /**
   * Recover pending/failed events on startup
   */
  async recover(): Promise<void> {
    if (this.initialized) return;
    this.initialized = true;

    logger.info({ type: "event_recovery_start" }, "Starting event recovery...");

    try {
      const MAX_RECOVERY_BATCH = 1000;
      const failedOrPending = await prisma.eventLog.findMany({
        where: {
          status: { in: ["pending", "failed"] },
        },
        orderBy: { createdAt: "asc" },
        take: MAX_RECOVERY_BATCH,
      });

      logger.info(
        { count: failedOrPending.length },
        `Found ${failedOrPending.length} events to recover`,
      );

      for (const eventLog of failedOrPending) {
        const handlers = this.handlers.get(eventLog.type as EventType) || [];
        if (handlers.length === 0) continue;

        const baseEvent: BaseEvent = {
          id: eventLog.id,
          type: eventLog.type as EventType,
          organizationId: eventLog.organizationId,
          timestamp: eventLog.createdAt.getTime(),
          data: eventLog.payload,
        };

        // Use setImmediate to ensure isolation per event
        await new Promise<void>((resolve) => {
          setImmediate(async () => {
            await Promise.allSettled(
              handlers.map((handler) =>
                this.processWithTracking(baseEvent, handler),
              ),
            );
            resolve();
          });
        });
      }

      logger.info(
        { type: "event_recovery_complete" },
        "Event recovery completed",
      );
    } catch (error: any) {
      logger.error({ err: error }, "Event recovery failed");
    }
  }

  /**
   * Remove all handlers (useful for testing)
   */
  clear() {
    this.handlers.clear();
  }
}

export const eventBus = new EventBus();
