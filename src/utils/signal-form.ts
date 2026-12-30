import { z } from "zod";
import type { Signal, SignalOrderType } from "@shared/types/signal";
import { inferPendingOrder, isOrderType, isPendingOrder } from "@shared/utils/signal-setup";
import supabase from "@/integrations/supabase/client";

const required = (what: string) => {
  const message = `Enter ${what} above 0`;
  return z.number({ required_error: message, invalid_type_error: message }).positive(message);
};

export const signalSchema = z
  .object({
    trading_pair: z.string().min(1, "Choose an instrument"),
    signal_type: z.enum(["buy", "sell"]),
    /** Null only for older signals saved before order types existed. */
    execution: z.enum(["market", "pending"]).nullable(),
    pending_type: z.enum(["limit", "stop"]).nullable(),
    /** Used to infer limit or stop. Never saved. */
    market_price: z.number().optional(),
    entry_price: required("an entry price"),
    stop_loss: required("a stop loss"),
    take_profit_1: z.number().min(0).optional(),
    take_profit_2: z.number().min(0).optional(),
    take_profit_3: z.number().min(0).optional(),
    title: z.string().min(1, "Title is required"),
    analysis: z.string().optional(),
    confidence_level: z.enum(["low", "medium", "high"]).optional(),
  })
  .superRefine((values, ctx) => {
    if (values.execution === "pending" && !resolveOrderType(values)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["pending_type"], message: pendingTypeError(values) });
    }
  });

export const pendingTypeError = (values: Partial<SignalFormValues>) =>
  values.market_price && values.market_price === values.entry_price
    ? "A pending order needs an entry away from the market price"
    : "Choose limit or stop, or enter the current market price";

export type SignalFormValues = z.infer<typeof signalSchema>;

/** A market price, when given, decides between limit and stop. */
export function resolveOrderType(values: Partial<SignalFormValues>): SignalOrderType | null {
  if (values.execution === "market") return "market";
  if (values.execution !== "pending") return null;
  if (values.market_price && values.market_price > 0) return inferPendingOrder(values.signal_type, values.entry_price, values.market_price);
  return values.pending_type ?? null;
}

export const emptySignal: SignalFormValues = {
  trading_pair: "",
  signal_type: "buy",
  execution: "market",
  pending_type: null,
  market_price: undefined,
  entry_price: undefined,
  stop_loss: undefined,
  take_profit_1: undefined,
  take_profit_2: undefined,
  take_profit_3: undefined,
  title: "",
  analysis: "",
  confidence_level: "medium",
};

export const signalToForm = (signal: Signal): SignalFormValues => ({
  trading_pair: signal.trading_pair,
  signal_type: signal.signal_type,
  execution: isPendingOrder(signal.order_type) ? "pending" : isOrderType(signal.order_type) ? "market" : null,
  pending_type: isPendingOrder(signal.order_type) ? signal.order_type : null,
  market_price: undefined,
  entry_price: Number(signal.entry_price),
  stop_loss: Number(signal.stop_loss),
  take_profit_1: Number(signal.take_profit_1) || undefined,
  take_profit_2: Number(signal.take_profit_2) || undefined,
  take_profit_3: Number(signal.take_profit_3) || undefined,
  title: signal.title,
  analysis: signal.analysis || "",
  confidence_level: signal.confidence_level || "medium",
});

type DbError = { code?: string; message?: string } | null;

/** PGRST204 on writes and 42703 on reads mean the order type migration has not run. */
const missingOrderType = (error: DbError) =>
  !!error && (error.code === "PGRST204" || error.code === "42703") && !!error.message?.includes("order_type");

export const ORDER_TYPE_UNAVAILABLE = "Pending orders need a database update before they can be saved. You can still publish direct execution signals.";

export const ORDER_TYPE_SUPPORT_KEY = ["signal-order-type-support"];

export async function fetchOrderTypeSupport() {
  const { error } = await supabase.from("signals").select("order_type").limit(1);
  if (missingOrderType(error)) return false;
  if (error) throw error;
  return true;
}

/**
 * Saves a signal with its order type. Before the migration, direct execution
 * signals are saved without it, and pending orders are refused so that members
 * never mistake one for a market entry.
 */
export async function writeSignal<T, P extends object>(
  payload: P,
  orderType: SignalOrderType | null,
  write: (row: P & { order_type?: SignalOrderType }) => PromiseLike<{ data: T; error: DbError }>,
): Promise<T> {
  let result = await write(orderType ? { ...payload, order_type: orderType } : payload);
  if (orderType && missingOrderType(result.error)) {
    if (isPendingOrder(orderType)) throw new Error(ORDER_TYPE_UNAVAILABLE);
    result = await write(payload);
  }
  if (result.error?.code === "22003") throw new Error("A price is too large to save. Prices of 100,000 or more need a database update.");
  if (result.error) throw result.error;
  return result.data;
}
