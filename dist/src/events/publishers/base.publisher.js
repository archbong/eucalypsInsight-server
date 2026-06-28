"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.publishEvent = void 0;
const event_bus_1 = require("../core/event.bus");
const logger_1 = __importDefault(require("@lib/logger"));
const publishEvent = async ({ type, organizationId, data, }) => {
    const event = {
        type,
        organizationId,
        data,
    };
    logger_1.default.info({ type: "publish_event", eventType: type, organizationId }, "Publishing event");
    return event_bus_1.eventBus.emit(event);
};
exports.publishEvent = publishEvent;
