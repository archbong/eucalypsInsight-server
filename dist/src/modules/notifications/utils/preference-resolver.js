"use strict";
// src/modules/notifications/utils/preference-resolver.ts
Object.defineProperty(exports, "__esModule", { value: true });
exports.resolveChannels = void 0;
const resolveChannels = (params) => {
    const { templateChannels, preferences, event } = params;
    // Find event-specific preference first
    const eventPref = preferences.find((p) => p.event === event);
    // Fallback to global
    const globalPref = preferences.find((p) => p.event === null);
    const pref = eventPref || globalPref;
    // No preference → allow all template channels
    if (!pref)
        return templateChannels;
    const allowed = [];
    if (pref.inAppEnabled && templateChannels.includes("in_app")) {
        allowed.push("in_app");
    }
    if (pref.emailEnabled && templateChannels.includes("email")) {
        allowed.push("email");
    }
    return allowed;
};
exports.resolveChannels = resolveChannels;
