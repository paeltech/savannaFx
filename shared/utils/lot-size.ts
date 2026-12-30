/**
 * Position-size calculation shared by the dashboard calculator and the
 * landing page. Moved unchanged from src/pages/LotSize.tsx.
 */

// Currency pair configurations
export const currencyPairs = [
  { value: "EUR/USD", label: "EUR/USD", pipValue: 0.0001, lotSize: 100000 },
  { value: "GBP/USD", label: "GBP/USD", pipValue: 0.0001, lotSize: 100000 },
  { value: "USD/JPY", label: "USD/JPY", pipValue: 0.01, lotSize: 100000 },
  { value: "AUD/USD", label: "AUD/USD", pipValue: 0.0001, lotSize: 100000 },
  { value: "USD/CAD", label: "USD/CAD", pipValue: 0.0001, lotSize: 100000 },
  { value: "USD/CHF", label: "USD/CHF", pipValue: 0.0001, lotSize: 100000 },
  { value: "NZD/USD", label: "NZD/USD", pipValue: 0.0001, lotSize: 100000 },
  { value: "EUR/GBP", label: "EUR/GBP", pipValue: 0.0001, lotSize: 100000 },
  { value: "EUR/JPY", label: "EUR/JPY", pipValue: 0.01, lotSize: 100000 },
  { value: "GBP/JPY", label: "GBP/JPY", pipValue: 0.01, lotSize: 100000 },
  { value: "XAU/USD", label: "XAU/USD (Gold)", pipValue: 0.01, lotSize: 100 },
];

export const accountCurrencies = ["USD", "EUR", "GBP", "JPY", "AUD", "CAD", "CHF", "NZD"];

export interface LotSizeInput {
  accountBalance: string;
  riskPercentage: string;
  stopLossPips: string;
  currencyPair: string;
}

export interface LotSizeResult {
  riskAmount: number;
  lotSize: number;
  standardLots: number;
  miniLots: number;
  microLots: number;
  positionValue: number;
  pipValuePerStandardLot: number;
}

/** Returns null when an input is missing, not positive, or the pair is unknown. */
export function calculateLotSize({
  accountBalance,
  riskPercentage,
  stopLossPips,
  currencyPair,
}: LotSizeInput): LotSizeResult | null {
  const balance = parseFloat(accountBalance) || 0;
  const risk = parseFloat(riskPercentage) || 0;
  const stopLoss = parseFloat(stopLossPips) || 0;

  if (balance <= 0 || risk <= 0 || stopLoss <= 0) {
    return null;
  }

  const selectedPair = currencyPairs.find((pair) => pair.value === currencyPair);
  if (!selectedPair) return null;

  // Calculate risk amount in account currency
  const riskAmount = (balance * risk) / 100;

  // Calculate pip value per standard lot
  // For most pairs: 1 pip = $10 per standard lot (100,000 units)
  // For JPY pairs: 1 pip ≈ $10 per standard lot (depends on exchange rate, simplified)
  // For gold (XAU/USD): 1 pip = $10 per standard lot (100 oz)
  let pipValuePerStandardLot = 10; // Default $10 per standard lot

  if (currencyPair === "XAU/USD") {
    // Gold: 1 standard lot = 100 oz, 1 pip = 0.01, so 1 pip = $10
    pipValuePerStandardLot = 10;
  } else if (currencyPair.includes("JPY")) {
    // For JPY pairs, pip value depends on current rate, but typically ~$10 per standard lot
    pipValuePerStandardLot = 10;
  } else {
    // For most pairs (EUR/USD, GBP/USD, etc.): 1 pip = $10 per standard lot
    pipValuePerStandardLot = 10;
  }

  // Calculate lot size
  // Formula: Lot Size = Risk Amount / (Stop Loss in Pips × Pip Value per Standard Lot)
  const standardLots = riskAmount / (stopLoss * pipValuePerStandardLot);

  // Ensure lot size is not negative
  if (standardLots < 0) return null;

  // Convert to different lot sizes
  const lotSize = standardLots * 100000; // Total units
  const miniLots = standardLots * 10; // 1 standard lot = 10 mini lots
  const microLots = standardLots * 100; // 1 standard lot = 100 micro lots

  // Position value (contract size)
  const positionValue = lotSize;

  return {
    riskAmount,
    lotSize,
    standardLots,
    miniLots,
    microLots,
    positionValue,
    pipValuePerStandardLot,
  };
}
