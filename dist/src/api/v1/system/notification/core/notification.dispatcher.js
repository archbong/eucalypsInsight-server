"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.NotificationDispatcher = void 0;
const provider_registry_1 = require("./provider.registry");
class NotificationDispatcher {
    async dispatch(payload, channels = []) {
        if (channels.length === 0)
            return;
        const tasks = channels
            .filter((channel) => {
            const provider = provider_registry_1.providerRegistry[channel];
            if (!provider) {
                console.warn(`No provider registered for channel: ${channel}`);
                return false;
            }
            return true;
        })
            .map((channel) => provider_registry_1.providerRegistry[channel].send(payload));
        await Promise.allSettled(tasks);
    }
}
exports.NotificationDispatcher = NotificationDispatcher;
