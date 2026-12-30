import { useId, useLayoutEffect, useRef, useState } from "react";
import { AlertTriangle } from "lucide-react";
import { calculateLotSize } from "@shared/utils/lot-size";
import RiskNote from "@/components/common/RiskNote";
import { CALCULATOR_COPY } from "./content";
import { easeOut, useScene } from "./motion";

const PAIR = "EUR/USD";

const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2, minimumFractionDigits: 0 });
const lots = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const cents = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

const clean = (v: string) => v.replace(/[,\s]/g, "");
const parse = (v: string) => (/^\d*\.?\d+$|^\d+\.$/.test(clean(v)) ? Number(clean(v)) : NaN);

const Field = ({
  label,
  spoken,
  unit,
  prefix,
  value,
  onChange,
}: {
  label: string;
  /** Unit read out by screen readers. */
  spoken: string;
  unit?: string;
  prefix?: string;
  value: string;
  onChange: (v: string) => void;
}) => {
  const id = useId();
  return (
    <div className="lp-field">
      <label htmlFor={id}>
        {label}
        <span className="sr-only"> ({spoken})</span>
      </label>
      <div className="lp-field__box">
        {prefix && <span aria-hidden="true">{prefix}</span>}
        <input id={id} inputMode="decimal" autoComplete="off" value={value} onChange={(e) => onChange(e.target.value)} />
        {unit && <span aria-hidden="true">{unit}</span>}
      </div>
    </div>
  );
};

type Form = { balance: string; risk: string; pips: string };

const evaluate = (f: Form) => {
  const balance = parse(f.balance);
  const risk = parse(f.risk);
  const pips = parse(f.pips);
  if (!(balance > 0) || !(risk > 0) || !(pips > 0)) return { error: "Enter a number above zero in each field." };
  if (risk > 100) return { error: "Planned risk cannot be more than 100%." };
  if (balance > 1e10 || pips > 1e5) return { error: "Enter a smaller value to see a result." };
  const result = calculateLotSize({
    accountBalance: String(balance),
    riskPercentage: String(risk),
    stopLossPips: String(pips),
    currencyPair: PAIR,
  });
  return result ? { result } : { error: "Enter a number above zero in each field." };
};

/** Glides between results. Assistive technology and the text layer get the settled value. */
const Glide = ({ value, format }: { value: number; format: (v: number) => string }) => {
  const { motion } = useScene();
  const ref = useRef<HTMLElement>(null);
  const shown = useRef(value);

  useLayoutEffect(() => {
    const el = ref.current;
    const from = shown.current;
    if (!motion || from === value) {
      shown.current = value;
      el.dataset.value = format(value);
      return;
    }
    let frame = 0;
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(Math.max((now - start) / 450, 0), 1);
      shown.current = t === 1 ? value : from + (value - from) * easeOut(t);
      el.dataset.value = format(shown.current);
      if (t < 1) frame = requestAnimationFrame(step);
    };
    el.dataset.value = format(from);
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value, format, motion]);

  return (
    <b ref={ref} className="lp-glide">
      <em>{format(value)}</em>
    </b>
  );
};

/** Public position-size calculator, limited to the case where the fixed pip value is exact. */
export const RiskCalculator = () => {
  const [form, setForm] = useState<Form>({ balance: "10,000", risk: "1", pips: "50" });

  const set = (key: keyof Form) => (v: string) => {
    setForm((f) => ({ ...f, [key]: v }));
  };

  const { result, error } = evaluate(form);

  return (
    <div className="lp-calcwrap theme-dark">
      <form className="lp-calc" onSubmit={(e) => e.preventDefault()} aria-label="Position-size calculator">
        <div className="lp-calc__inputs">
          <Field label="Account balance" spoken="US dollars" prefix="$" unit="USD" value={form.balance} onChange={set("balance")} />
          <Field label="Planned risk" spoken="percent of balance" unit="%" value={form.risk} onChange={set("risk")} />
          <Field label="Stop-loss distance" spoken="pips" unit="pips" value={form.pips} onChange={set("pips")} />
        </div>

        <div className="lp-calc__out">
          <div aria-live="polite" aria-atomic="true">
            {result ? (
              <>
                <dl>
                  <div className="lp-calc__main">
                    <dt>Estimated position size</dt>
                    <dd>
                      <Glide value={result.standardLots} format={lots.format} /> <span>Lots</span>
                    </dd>
                  </div>
                  <div>
                    <dt>Estimated amount at risk</dt>
                    <dd>
                      <Glide value={result.riskAmount} format={money.format} />
                    </dd>
                  </div>
                  <div>
                    <dt>Value per pip</dt>
                    <dd>
                      <Glide value={result.standardLots * result.pipValuePerStandardLot} format={cents.format} />
                    </dd>
                  </div>
                </dl>
                {result.standardLots < 0.01 && (
                  <p className="lp-calc__hint">This is below 0.01 lots, the smallest size many brokers accept.</p>
                )}
              </>
            ) : (
              <p className="lp-calc__hint lp-calc__error">
                <AlertTriangle aria-hidden="true" size={16} />
                {error}
              </p>
            )}
          </div>
          <RiskNote variant="inline" title={null} className="lp-calc__note">
            {CALCULATOR_COPY.note}
          </RiskNote>
        </div>
      </form>
      <p className="lp-small lp-calc__basis">
        Based on a USD account trading a pair quoted in USD, such as EUR/USD, where one pip is worth $10 per standard lot.
      </p>
    </div>
  );
};
