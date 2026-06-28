export interface Entitlements {
  canExportCSV: boolean;
  canExportPDF: boolean;
  maxHistoricalMonths: number;
  canSeeForecast: boolean;
  analyticsGranularity: "none" | "monthly" | "weekly" | "daily";
  features: Record<string, boolean>;
  limits: Record<string, number | null>;
  plan: string;
}
