import { useMemo, useState, type KeyboardEvent, type ReactNode } from "react";
import { useFormContext, useWatch, type ControllerRenderProps, type PathValue } from "react-hook-form";
import { useQuery } from "@tanstack/react-query";
import { Check, ChevronsUpDown, Clock, ShieldAlert, Target, TrendingDown, TrendingUp, Zap, type LucideIcon } from "lucide-react";
import { assetClasses, findInstrument, formatPips, levelMove, searchInstruments, type Instrument, type LevelMove } from "@shared/utils/instruments";
import { orderTypeLabel } from "@shared/utils/signal-setup";
import { AreaField, ChoiceField, Columns, FormSection, InputField } from "@/components/admin/fields";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { toOptions } from "@/utils/admin";
import { formatPair } from "@/utils/dashboard";
import { fetchOrderTypeSupport, ORDER_TYPE_SUPPORT_KEY, ORDER_TYPE_UNAVAILABLE, pendingTypeError, resolveOrderType, type SignalFormValues } from "@/utils/signal-form";

const numberInput = "h-11 tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none";
const parse = (raw: string) => (raw === "" || Number.isNaN(parseFloat(raw)) ? undefined : parseFloat(raw));
const shown = (value: number | undefined) => (value === undefined || Number.isNaN(value) ? "" : value);

const useSignalForm = () => useFormContext<SignalFormValues>();

const InstrumentPicker = ({ original }: { original?: string }) => {
  const { control } = useSignalForm();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const groups = useMemo(() => {
    const matches = searchInstruments(search);
    return assetClasses
      .map((group) => ({ ...group, items: matches.filter((item) => item.assetClass === group.id) }))
      .filter((group) => group.items.length);
  }, [search]);
  const unlisted = original && !findInstrument(original) ? original : null;

  return (
    <FormField
      control={control}
      name="trading_pair"
      render={({ field }) => {
        const current = findInstrument(field.value);
        const choose = (symbol: string) => {
          // Re-picking the same instrument keeps its stored spelling.
          field.onChange(original && findInstrument(original)?.symbol === symbol ? original : symbol);
          setOpen(false);
          setSearch("");
        };
        return (
          <FormItem className="min-w-0 space-y-1.5">
            <FormLabel className="type-label">Instrument</FormLabel>
            {/* Modal, so the list scrolls inside the dialog. */}
            <Popover modal open={open} onOpenChange={(next) => { setOpen(next); if (!next) setSearch(""); }}>
              <PopoverTrigger asChild>
                <FormControl>
                  <button
                    ref={field.ref}
                    type="button"
                    role="combobox"
                    aria-expanded={open}
                    className="flex h-11 w-full items-center gap-2 rounded-md border border-input bg-background px-3 text-left text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {field.value ? (
                      <span className="min-w-0 flex-1 truncate">
                        <span className="font-bold">{formatPair(field.value)}</span>
                        <span className="ml-2 text-muted-foreground">{current ? current.name : "Not in the list"}</span>
                      </span>
                    ) : (
                      <span className="flex-1 text-muted-foreground">Choose an instrument</span>
                    )}
                    <ChevronsUpDown aria-hidden="true" className="h-4 w-4 shrink-0 opacity-50" />
                  </button>
                </FormControl>
              </PopoverTrigger>
              <PopoverContent align="start" collisionPadding={12} className="w-[var(--radix-popover-trigger-width)] min-w-[min(20rem,calc(100vw-1.5rem))] p-0">
                <Command shouldFilter={false} label="Search instruments">
                  <CommandInput value={search} onValueChange={setSearch} placeholder="Search pairs, gold, indices…" />
                  <CommandList className="max-h-[min(20rem,45vh)]">
                    <CommandEmpty>No instrument matches.</CommandEmpty>
                    {unlisted && !search && (
                      <CommandGroup heading="Current">
                        <CommandItem value={unlisted} onSelect={() => choose(unlisted)} className="cursor-pointer gap-3 py-2">
                          <span className="flex-1 font-bold">{unlisted}</span>
                          {field.value === unlisted && <Check aria-hidden="true" className="h-4 w-4 text-primary" />}
                        </CommandItem>
                      </CommandGroup>
                    )}
                    {groups.map((group) => (
                      <CommandGroup key={group.id} heading={group.label}>
                        {group.items.map((item) => (
                          <CommandItem key={item.symbol} value={item.symbol} onSelect={() => choose(item.symbol)} className="cursor-pointer gap-3 py-2">
                            <span className="w-[76px] shrink-0 font-bold">{item.symbol}</span>
                            <span className="min-w-0 flex-1 truncate text-muted-foreground">{item.name}</span>
                            {current?.symbol === item.symbol && <Check aria-hidden="true" className="h-4 w-4 shrink-0 text-primary" />}
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    ))}
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
            <FormMessage />
          </FormItem>
        );
      }}
    />
  );
};

interface Choice<T extends string> {
  value: T;
  label: string;
  hint?: string;
  icon?: LucideIcon;
  active?: string;
  disabled?: boolean;
}

/** Two-way choice shown as side-by-side buttons. */
function Choices<T extends string>({ label, value, onChange, choices }: { label: string; value: T | null; onChange: (value: T) => void; choices: Choice<T>[] }) {
  const enabled = choices.filter((choice) => !choice.disabled);
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key) || !enabled.length) return;
    event.preventDefault();
    const step = event.key === "ArrowLeft" || event.key === "ArrowUp" ? -1 : 1;
    const next = enabled[(enabled.findIndex((choice) => choice.value === value) + step + enabled.length) % enabled.length];
    onChange(next.value);
    event.currentTarget.querySelector<HTMLButtonElement>(`[data-value="${next.value}"]`)?.focus();
  };
  return (
    <div role="radiogroup" aria-label={label} onKeyDown={onKeyDown} className="grid grid-cols-2 gap-2">
      {choices.map((choice) => {
        const active = choice.value === value;
        const Icon = choice.icon;
        return (
          <button
            key={choice.value}
            type="button"
            role="radio"
            data-value={choice.value}
            aria-checked={active}
            disabled={choice.disabled}
            tabIndex={active || (!enabled.some((c) => c.value === value) && choice === enabled[0]) ? 0 : -1}
            onClick={() => onChange(choice.value)}
            className={cn(
              "flex min-h-11 min-w-0 items-center gap-2.5 rounded-md border px-3 py-2 text-left text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-50",
              active ? choice.active ?? "border-primary bg-primary-muted text-primary" : "border-input bg-background text-foreground-secondary enabled:hover:border-border-strong",
              !choice.hint && "justify-center",
            )}
          >
            {Icon && <Icon aria-hidden="true" className="h-4 w-4 shrink-0" />}
            <span className="min-w-0">
              <span className="block font-bold">{choice.label}</span>
              {choice.hint && <span className="type-caption block text-muted-foreground">{choice.hint}</span>}
            </span>
          </button>
        );
      })}
    </div>
  );
}

type PriceName = "entry_price" | "stop_loss" | "take_profit_1" | "take_profit_2" | "take_profit_3" | "market_price";

const PriceInput = ({ field }: { field: ControllerRenderProps<SignalFormValues, PriceName> }) => {
  return (
    <FormControl>
      <Input
        {...field}
        type="number"
        inputMode="decimal"
        step="any"
        min="0"
        placeholder="0.00"
        value={shown(field.value)}
        onChange={(event) => field.onChange(parse(event.target.value))}
        onWheel={(event) => event.currentTarget.blur()}
        className={numberInput}
      />
    </FormControl>
  );
};

const OrderType = ({ values }: { values: Partial<SignalFormValues> }) => {
  const form = useSignalForm();
  const support = useQuery({ queryKey: ORDER_TYPE_SUPPORT_KEY, queryFn: fetchOrderTypeSupport, retry: false });
  const unavailable = support.data === false;
  const direction = values.signal_type ?? "buy";
  const resolved = resolveOrderType(values);
  const inferring = (values.market_price ?? 0) > 0;
  // Worded from the live values, which may have moved on since the failed submit.
  const error = form.formState.errors.pending_type && !resolved ? pendingTypeError(values) : null;
  const set = <K extends keyof SignalFormValues>(name: K, value: SignalFormValues[K]) => {
    form.setValue(name, value as PathValue<SignalFormValues, K>, { shouldDirty: true });
    form.clearErrors("pending_type");
  };
  const buy = direction === "buy";

  return (
    <div className="space-y-3">
      <Choices
        label="Order type"
        value={values.execution ?? null}
        onChange={(value) => set("execution", value)}
        choices={[
          { value: "market", label: "Direct execution", hint: "Enter now at market", icon: Zap },
          { value: "pending", label: "Pending order", hint: "Wait for the entry price", icon: Clock, disabled: unavailable },
        ]}
      />
      {unavailable && <p className="type-caption text-warning">{ORDER_TYPE_UNAVAILABLE}</p>}
      {!unavailable && !values.execution && (
        <p className="type-caption text-muted-foreground">This signal was saved before order types existed. Leave this unset to keep it that way.</p>
      )}

      {values.execution === "pending" && (
        <div className="space-y-3 rounded-lg border border-border bg-background p-3 sm:p-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="market_price"
              render={({ field }) => (
                <FormItem className="min-w-0 space-y-1.5">
                  <FormLabel className="type-label">
                    Current market price<span className="ml-1.5 font-normal text-muted-foreground">(optional)</span>
                  </FormLabel>
                  <PriceInput field={field} />
                </FormItem>
              )}
            />
            <div className="min-w-0 space-y-1.5">
              <Label aria-hidden="true" className="type-label">Pending type</Label>
              <Choices
                label="Pending type"
                value={resolved === "limit" || resolved === "stop" ? resolved : null}
                onChange={(value) => {
                  // A manual choice replaces the inferred one.
                  if (inferring && value !== resolved) set("market_price", undefined);
                  set("pending_type", value);
                }}
                choices={[
                  { value: "limit", label: orderTypeLabel("limit", direction) },
                  { value: "stop", label: orderTypeLabel("stop", direction) },
                ]}
              />
            </div>
          </div>
          <p aria-live="polite" className={cn("type-caption", error ? "text-destructive" : "text-muted-foreground")}>
            {error
              ? error
              : resolved
                ? `${inferring ? "Set from the market price. " : ""}${orderTypeLabel(resolved, direction)} triggers when price ${(resolved === "limit") === buy ? "falls" : "rises"} to the entry.`
                : inferring
                  ? values.market_price === values.entry_price
                    ? "The entry equals the market price. Move the entry or use direct execution."
                    : "Enter the entry price below to set limit or stop."
                  : "Enter the market price to set limit or stop automatically, or choose one."}
          </p>
        </div>
      )}
    </div>
  );
};

const levelGrid = "grid grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] items-center gap-x-3 sm:grid-cols-[112px_minmax(0,1fr)_120px]";

const LevelRow = ({
  name,
  label,
  icon,
  optional,
  children,
  warning,
}: {
  name: PriceName;
  label: string;
  icon?: ReactNode;
  optional?: boolean;
  children?: ReactNode;
  warning?: string | null;
}) => {
  const { control } = useSignalForm();
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem data-level={name} className="space-y-1.5">
          <div className={levelGrid}>
            {/* On phones the pips sit under the label; wider screens give them their own column. */}
            <div className="min-w-0 sm:contents">
              <FormLabel className="type-label flex items-center gap-1.5">
                {icon}
                {label}
                {optional && <span className="sr-only">(optional)</span>}
              </FormLabel>
              {children}
            </div>
            <PriceInput field={field} />
          </div>
          {warning && <p className="type-caption text-warning sm:pl-[124px]">{warning}</p>}
          <FormMessage className="sm:pl-[124px]" />
        </FormItem>
      )}
    />
  );
};

const Move = ({ move, instrument }: { move: LevelMove | null; instrument: Instrument | null }) => {
  if (!move || !instrument) return <span className="hidden text-right text-foreground-subtle sm:block">—</span>;
  const tone = move.pips === 0 ? "text-muted-foreground" : move.losing ? "text-loss" : "text-gain";
  return (
    <span aria-live="polite" className={cn("mt-1 block text-sm font-bold tabular-nums sm:order-last sm:mt-0 sm:text-right", tone)}>
      {formatPips(move.pips, instrument.unit)}
    </span>
  );
};

const targets: PriceName[] = ["take_profit_1", "take_profit_2", "take_profit_3"];

const Levels = ({ values }: { values: Partial<SignalFormValues> }) => {
  const instrument = findInstrument(values.trading_pair);
  const direction = values.signal_type ?? "buy";
  const entry = values.entry_price;
  const move = (level?: number) => levelMove(instrument, direction, entry, level);
  const stop = move(values.stop_loss);
  const first = move(values.take_profit_1);
  const below = direction === "buy" ? "below" : "above";
  const above = direction === "buy" ? "above" : "below";
  const unit = instrument?.unit ?? "pip";

  return (
    <FormSection title="Levels">
      {!instrument && (
        <p className="type-body-small text-muted-foreground">
          {values.trading_pair
            ? `Pips aren't available for ${values.trading_pair}. You can still edit its prices.`
            : "Choose an instrument to see pips as you type."}
        </p>
      )}

      <div className="space-y-3">
        <div aria-hidden="true" className={cn(levelGrid, "type-caption hidden text-muted-foreground sm:grid")}>
          <span />
          <span>Price</span>
          <span className="text-right">{unit === "point" ? "Points" : "Pips"}</span>
        </div>
        <LevelRow name="entry_price" label="Entry price" />
        <LevelRow
          name="stop_loss"
          label="Stop loss"
          icon={<ShieldAlert aria-hidden="true" className="h-3.5 w-3.5 text-loss" />}
          warning={stop && !stop.losing ? `For a ${direction}, the stop loss is usually ${below} the entry.` : null}
        >
          <Move move={stop} instrument={instrument} />
        </LevelRow>
        {targets.map((name, index) => {
          const target = move(values[name]);
          return (
            <LevelRow
              key={name}
              name={name}
              label={`TP${index + 1}`}
              optional
              icon={<Target aria-hidden="true" className="h-3.5 w-3.5 text-gain" />}
              warning={target && (target.losing || target.pips === 0) ? `For a ${direction}, a target is usually ${above} the entry.` : null}
            >
              <Move move={target} instrument={instrument} />
            </LevelRow>
          );
        })}
      </div>

      <p className="type-caption text-foreground-subtle">
        Take profit levels are optional.
        {stop && first && stop.losing && !first.losing && stop.pips > 0 && first.pips > 0 && (
          <> Risk to reward at TP1 is <span className="font-bold text-foreground-secondary">1 : {(Math.abs(values.take_profit_1 - entry) / Math.abs(values.stop_loss - entry)).toFixed(2)}</span>.</>
        )}
        {instrument && ` On ${instrument.symbol}, 1 ${unit} = ${instrument.pipSize}.`}
      </p>
    </FormSection>
  );
};

/** Fields of the create and edit signal form. `original` is the pair of the signal being edited. */
export const SignalFormFields = ({ original }: { original?: string }) => {
  const form = useSignalForm();
  const values = useWatch({ control: form.control }) as Partial<SignalFormValues>;

  return (
    <>
      <FormSection title="Setup">
        <Columns>
          <InstrumentPicker original={original} />
          <div className="min-w-0 space-y-1.5">
            <Label aria-hidden="true" className="type-label">Direction</Label>
            <Choices
              label="Direction"
              value={values.signal_type ?? "buy"}
              onChange={(value) => form.setValue("signal_type", value, { shouldDirty: true })}
              choices={[
                { value: "buy", label: "Buy", icon: TrendingUp, active: "border-gain bg-gain-muted text-gain" },
                { value: "sell", label: "Sell", icon: TrendingDown, active: "border-loss bg-loss-muted text-loss" },
              ]}
            />
          </div>
        </Columns>
        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_160px]">
          <InputField name="title" label="Title" placeholder={`${values.trading_pair ? formatPair(values.trading_pair) : "EUR/USD"} rejection at resistance`} />
          <ChoiceField name="confidence_level" label="Confidence" options={toOptions(["low", "medium", "high"])} />
        </div>
      </FormSection>
      <FormSection title="Order type">
        <OrderType values={values} />
      </FormSection>
      <Levels values={values} />
      <FormSection title="Reasoning">
        <AreaField name="analysis" label="Analysis" optional placeholder="The context behind this setup and what would invalidate it" />
      </FormSection>
    </>
  );
};
