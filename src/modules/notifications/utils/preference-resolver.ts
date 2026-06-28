// src/modules/notifications/utils/preference-resolver.ts

export const resolveChannels = (params: {
  templateChannels: string[];
  preferences: any[];
  event: string;
}) => {
  const { templateChannels, preferences, event } = params;

  // Find event-specific preference first
  const eventPref = preferences.find((p) => p.event === event);

  // Fallback to global
  const globalPref = preferences.find((p) => p.event === null);

  const pref = eventPref || globalPref;

  // No preference → allow all template channels
  if (!pref) return templateChannels;

  const allowed: string[] = [];

  if (pref.inAppEnabled && templateChannels.includes("in_app")) {
    allowed.push("in_app");
  }

  if (pref.emailEnabled && templateChannels.includes("email")) {
    allowed.push("email");
  }

  return allowed;
};