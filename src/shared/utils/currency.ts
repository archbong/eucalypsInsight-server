// Static exchange rates (base: NGN). Update these periodically or swap for a live API.

const RATES: Record<string, number> = {
  NGN: 1,
  USD: 0.00065,
  EUR: 0.00060,
  GBP: 0.00051,
  GHS: 0.0098,  // Ghana
  KES: 0.085,   // Kenya
  ZAR: 0.012,   // South Africa
  XOF: 0.39,    // CFA Franc
};

const COUNTRY_CURRENCY: Record<string, string> = {
  Nigeria: "NGN",
  Ghana: "GHS",
  Kenya: "KES",
  "South Africa": "ZAR",
  "United States": "USD",
  "United Kingdom": "GBP",
  default: "NGN",
};

export function getCurrencyForCountry(country: string): string {
  return COUNTRY_CURRENCY[country] || COUNTRY_CURRENCY.default;
}

export function convertCurrency(
  amount: number,
  from: string,
  to: string,
): { amount: number; rate: number; from: string; to: string } {
  const fromRate = RATES[from] || 1;
  const toRate = RATES[to] || 1;
  const rate = toRate / fromRate;
  return {
    amount: Math.round(amount * rate * 100) / 100,
    rate: Math.round(rate * 1000000) / 1000000,
    from,
    to,
  };
}

export function convertFromOrgCurrency(
  amount: number,
  orgCountry: string,
  targetCurrency: string,
) {
  const orgCurrency = getCurrencyForCountry(orgCountry);
  return convertCurrency(amount, orgCurrency, targetCurrency);
}
