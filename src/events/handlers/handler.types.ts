import { BaseEvent } from "../bus/event.types";

export type EventHandler<T = any> = (event: BaseEvent<T>) => Promise<void> | void;