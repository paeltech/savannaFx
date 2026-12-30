import type { Signal, SignalOrderType } from "../types/signal";
import { findInstrument, formatPips, levelMove } from "./instruments";

type Direction = Signal["signal_type"];
type Setup = Pick<Signal, "trading_pair" | "signal_type" | "entry_price">;

const orderTypes: SignalOrderType[] = ["market", "limit", "stop"];

export const isOrderType = (value: unknown): value is SignalOrderType => orderTypes.includes(value as SignalOrderType);
export const isPendingOrder = (value: unknown): value is "limit" | "stop" => value === "limit" || value === "stop";

/**
 * A buy below the market or a sell above it is a limit order; the opposite is a stop order.
 * Null when either price is missing or they are equal.
 */
export function inferPendingOrder(direction: Direction, entry?: number | null, market?: number | null): "limit" | "stop" | null {
  if (!(Number(entry) > 0) || !(Number(market) > 0) || Number(entry) === Number(market)) return null;
  const below = Number(entry) < Number(market);
  return below === (direction === "buy") ? "limit" : "stop";
}

/** "Market", "Buy limit", "Sell stop". Null for signals saved without an order type. */
export function orderTypeLabel(orderType: unknown, direction?: string | null): string | null {
  if (!isOrderType(orderType)) return null;
  if (orderType === "market") return "Market";
  if (direction === "buy" || direction === "sell") return `${direction === "buy" ? "Buy" : "Sell"} ${orderType}`;
  return `${orderType === "limit" ? "Limit" : "Stop"} order`;
}

/** Longer wording for detail pages. */
export function orderTypeDescription(orderType: unknown, direction: Direction): string | null {
  if (!isOrderType(orderType)) return null;
  return orderType === "market" ? "Direct execution (market)" : `${orderTypeLabel(orderType, direction)} (pending order)`;
}

/** "25 pips" between the entry and a level. Null when the instrument or a price is unknown. */
export function signalPips(signal: Setup, level: number | string | null | undefined): string | null {
  const instrument = findInstrument(signal.trading_pair);
  const move = levelMove(instrument, signal.signal_type, Number(signal.entry_price), Number(level));
  return instrument && move ? formatPips(move.pips, instrument.unit) : null;
}

/** "1 pip = 0.1" so readers know which convention the figures use. */
export function pipConvention(symbol: string): string | null {
  const instrument = findInstrument(symbol);
  return instrument ? `1 ${instrument.unit} = ${instrument.pipSize}` : null;
}
