import { eventBus } from "../core/event.bus";
import { EventType, BaseEvent } from "../bus/event.types";
import logger from "@lib/logger";

interface PublishParams<T> {
  type: EventType;
  organizationId: string;
  data: T;
}

export const publishEvent = async <T>({
  type,
  organizationId,
  data,
}: PublishParams<T>) => {
  const event: Omit<BaseEvent<T>, "id" | "timestamp"> = {
    type,
    organizationId,
    data,
  };

  logger.info(
    { type: "publish_event", eventType: type, organizationId },
    "Publishing event",
  );

  return eventBus.emit(event);
};
