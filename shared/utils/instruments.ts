/** Instruments offered for signals, with the pip size used to measure each one. */

export type AssetClass = "major" | "minor" | "exotic" | "metal" | "energy" | "index" | "crypto";

export const assetClasses: { id: AssetClass; label: string }[] = [
  { id: "major", label: "Forex majors" },
  { id: "minor", label: "Forex minors" },
  { id: "exotic", label: "Forex exotics" },
  { id: "metal", label: "Metals" },
  { id: "energy", label: "Energy" },
  { id: "index", label: "Indices" },
  { id: "crypto", label: "Crypto" },
];

export interface Instrument {
  /** Stored in signals.trading_pair. */
  symbol: string;
  name: string;
  assetClass: AssetClass;
  /** Price movement counted as one pip (or point). */
  pipSize: number;
  unit: "pip" | "point";
  /** Other spellings found in older, hand-typed signals. */
  aliases?: string[];
}

const currencyNames: Record<string, string> = {
  USD: "US dollar",
  EUR: "Euro",
  GBP: "British pound",
  JPY: "Japanese yen",
  AUD: "Australian dollar",
  CAD: "Canadian dollar",
  CHF: "Swiss franc",
  NZD: "New Zealand dollar",
  SGD: "Singapore dollar",
  ZAR: "South African rand",
  MXN: "Mexican peso",
  NOK: "Norwegian krone",
  SEK: "Swedish krona",
  TRY: "Turkish lira",
};

const fx = (assetClass: AssetClass, pairs: string): Instrument[] =>
  pairs.split(" ").map((symbol) => {
    const [base, quote] = symbol.split("/");
    return {
      symbol,
      name: `${currencyNames[base]} / ${currencyNames[quote]}`,
      assetClass,
      pipSize: quote === "JPY" ? 0.01 : 0.0001,
      unit: "pip",
    };
  });

const cfd = (assetClass: AssetClass, symbol: string, name: string, pipSize: number, aliases: string[] = []): Instrument => ({
  symbol,
  name,
  assetClass,
  pipSize,
  unit: assetClass === "index" || assetClass === "crypto" ? "point" : "pip",
  aliases,
});

export const instruments: Instrument[] = [
  ...fx("major", "EUR/USD GBP/USD USD/JPY USD/CHF AUD/USD USD/CAD NZD/USD"),
  ...fx(
    "minor",
    "EUR/GBP EUR/JPY EUR/CHF EUR/AUD EUR/CAD EUR/NZD GBP/JPY GBP/CHF GBP/AUD GBP/CAD GBP/NZD AUD/JPY AUD/CAD AUD/CHF AUD/NZD NZD/JPY NZD/CAD NZD/CHF CAD/JPY CAD/CHF CHF/JPY",
  ),
  ...fx("exotic", "USD/ZAR USD/MXN USD/SGD USD/TRY USD/NOK USD/SEK"),
  // Gold: 0.10 is the usual pip in signals, so a $1 move is 10 pips.
  cfd("metal", "XAU/USD", "Gold", 0.1, ["GOLD"]),
  cfd("metal", "XAG/USD", "Silver", 0.01, ["SILVER"]),
  cfd("metal", "XPT/USD", "Platinum", 0.1, ["PLATINUM"]),
  cfd("energy", "USOIL", "WTI crude oil", 0.01, ["WTI", "XTIUSD", "USOUSD", "CRUDEOIL"]),
  cfd("energy", "UKOIL", "Brent crude oil", 0.01, ["BRENT", "XBRUSD", "UKOUSD"]),
  cfd("index", "US30", "Dow Jones 30", 1, ["DJ30", "DJI30", "WS30", "DOW30", "US30CASH"]),
  cfd("index", "NAS100", "Nasdaq 100", 1, ["US100", "USTEC", "NDX100", "NASDAQ", "NASDAQ100", "USTECH100"]),
  cfd("index", "US500", "S&P 500", 1, ["SPX500", "SP500", "SPX"]),
  cfd("index", "GER40", "DAX 40", 1, ["GER30", "DE40", "DE30", "DAX", "DAX40"]),
  cfd("index", "UK100", "FTSE 100", 1, ["FTSE", "FTSE100"]),
  cfd("index", "JP225", "Nikkei 225", 1, ["JPN225", "NIKKEI", "NIKKEI225"]),
  cfd("index", "FRA40", "CAC 40", 1, ["F40", "CAC40"]),
  cfd("index", "AUS200", "ASX 200", 1, ["AU200", "ASX200"]),
  cfd("index", "HK50", "Hang Seng 50", 1, ["HK33", "HSI"]),
  cfd("crypto", "BTC/USD", "Bitcoin", 1, ["BITCOIN", "BTCUSDT"]),
  cfd("crypto", "ETH/USD", "Ethereum", 1, ["ETHEREUM", "ETHUSDT"]),
  cfd("crypto", "SOL/USD", "Solana", 0.1, ["SOLANA"]),
  cfd("crypto", "BNB/USD", "BNB", 0.1),
  cfd("crypto", "LTC/USD", "Litecoin", 0.1, ["LITECOIN"]),
  cfd("crypto", "XRP/USD", "XRP", 0.001, ["RIPPLE"]),
  cfd("crypto", "ADA/USD", "Cardano", 0.001, ["CARDANO"]),
  cfd("crypto", "DOGE/USD", "Dogecoin", 0.0001, ["DOGECOIN"]),
];

const normalizeSymbol = (value: string) => value.toUpperCase().replace(/[^A-Z0-9]/g, "");

const bySymbol = new Map<string, Instrument>();
for (const instrument of instruments) {
  for (const key of [instrument.symbol, ...(instrument.aliases ?? [])]) bySymbol.set(normalizeSymbol(key), instrument);
}

/** Finds an instrument however it was typed ("xauusd", "EUR/USD", "Gold"). Null when unknown. */
export function findInstrument(symbol: string | null | undefined): Instrument | null {
  return (symbol && bySymbol.get(normalizeSymbol(symbol))) || null;
}

export function searchInstruments(query: string): Instrument[] {
  const text = query.trim().toLowerCase();
  if (!text) return instruments;
  const key = normalizeSymbol(text);
  const classLabel = (id: AssetClass) => assetClasses.find((group) => group.id === id)?.label.toLowerCase() ?? "";
  return instruments.filter(
    (instrument) =>
      (key && [instrument.symbol, ...(instrument.aliases ?? [])].some((symbol) => normalizeSymbol(symbol).includes(key))) ||
      instrument.name.toLowerCase().includes(text) ||
      classLabel(instrument.assetClass).includes(text),
  );
}

const positive = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value) && value > 0;

export interface LevelMove {
  /** Distance from the entry, always positive, rounded to a tenth. */
  pips: number;
  /** True when the level sits on the losing side of the entry. */
  losing: boolean;
}

/** Pips between the entry and `level`. Null until the inputs are usable. */
export function levelMove(
  instrument: Instrument | null,
  direction: "buy" | "sell",
  entry: number | null | undefined,
  level: number | null | undefined,
): LevelMove | null {
  if (!instrument || !positive(entry) || !positive(level)) return null;
  const change = direction === "buy" ? level - entry : entry - level;
  return { pips: Math.round((Math.abs(change) / instrument.pipSize) * 10) / 10, losing: change < 0 };
}

/** "25 pips", "12.5 pips", "1,250 pts". */
export function formatPips(pips: number, unit: Instrument["unit"] = "pip") {
  const rounded = Math.round(pips * 10) / 10;
  const [whole, fraction] = rounded.toFixed(Number.isInteger(rounded) ? 0 : 1).split(".");
  const number = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",") + (fraction ? `.${fraction}` : "");
  const word = unit === "point" ? (rounded === 1 ? "pt" : "pts") : rounded === 1 ? "pip" : "pips";
  return `${number} ${word}`;
}
