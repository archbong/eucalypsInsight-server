import { prisma } from "@lib/prisma";

export interface IdempotencyOptions {
  eventId: string;
  organizationId: string;
  subscriber: string;
}

/**
 * Check if an event has already been processed by a subscriber.
 * Returns true if already processed (should skip).
 */
export const hasBeenProcessed = async (
  options: IdempotencyOptions
): Promise<boolean> => {
  const existing = await prisma.processedEvent.findUnique({
    where: {
      eventId_subscriber: {
        eventId: options.eventId,
        subscriber: options.subscriber,
      },
    },
  });
  return existing !== null;
};

/**
 * Mark an event as processed by a subscriber.
 */
export const markAsProcessed = async (
  options: IdempotencyOptions
): Promise<void> => {
  await prisma.processedEvent.create({
    data: {
      eventId: options.eventId,
      organizationId: options.organizationId,
      subscriber: options.subscriber,
    },
  });
};

/**
 * Idempotent event processing wrapper.
 * Checks if already processed, runs handler if not, then marks as processed.
 * Uses a transaction for atomicity.
 */
export const processIfNotProcessed = async <T>(
  options: IdempotencyOptions,
  handler: () => Promise<T>
): Promise<T | undefined> => {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.processedEvent.findUnique({
      where: {
        eventId_subscriber: {
          eventId: options.eventId,
          subscriber: options.subscriber,
        },
      },
    });

    if (existing) return undefined;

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
