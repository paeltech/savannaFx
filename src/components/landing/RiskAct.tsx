import { useId, useState } from "react";
import { AlertTriangle } from "lucide-react";
import { calculateLotSize } from "@shared/utils/lot-size";
import RiskNote from "@/components/common/RiskNote";

const PAIR = "EUR/USD";
const PRESETS = ["0.5", "1", "1.5", "2"];

const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2, minimumFractionDigits: 0 });
const lots = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const units = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

const clean = (v: string) => v.replace(/[,\s]/g, "");
const parse = (v: string) => (/^\d*\.?\d+$|^\d+\.$/.test(clean(v)) ? Number(clean(v)) : NaN);

const Field = ({
  label,
  unit,
  prefix,
  value,
  onChange,
}: {
  label: string;
  unit?: string;
  prefix?: string;
  value: string;
  onChange: (v: string) => void;
}) => {
  const id = useId();
  return (
    <div className="lp-field">
      <label htmlFor={id}>{label}</label>
      <div className="lp-field__box">
        {prefix && <span aria-hidden="true">{prefix}</span>}
        <input id={id} inputMode="decimal" autoComplete="off" value={value} onChange={(e) => onChange(e.target.value)} />
        {unit && <span aria-hidden="true">{unit}</span>}
      </div>
    </div>
  );
};

const RiskAct = ({ value, onChange }: { value: number | null; onChange: (risk: number) => void }) => {
  const [form, setForm] = useState({ balance: "10,000", risk: String(value ?? 1), pips: "50" });
  const [touched, setTouched] = useState(value != null);

  const evaluate = (f: typeof form) => {
    const balance = parse(f.balance);
    const risk = parse(f.risk);
    const pips = parse(f.pips);
    if (!(balance > 0) || !(risk > 0) || !(pips > 0)) return { error: "Enter a number above zero in each field." };
    if (risk > 100) return { error: "Risk per trade cannot be more than 100%." };
    if (balance > 1e10 || pips > 1e5) return { error: "Enter a smaller value to see a result." };
    const result = calculateLotSize({
      accountBalance: String(balance),
      riskPercentage: String(risk),
      stopLossPips: String(pips),
      currencyPair: PAIR,
    });
    return result ? { result, risk } : { error: "Enter a number above zero in each field." };
  };

  const set = (key: keyof typeof form) => (v: string) => {
    const next = { ...form, [key]: v };
    setForm(next);
    setTouched(true);
    const { risk } = evaluate(next);
    if (risk) onChange(risk);
  };

  const { result, risk, error } = evaluate(form);

  return (
    <section id="risk" className="lp-risk" data-sc-act="flow">
      <div className="lp-wrap lp-risk__grid">
        <div>
          <h2 className="lp-h2">Decide your risk before you enter.</h2>
          <p className="lp-body mt-6">Set what you are willing to lose on one trade. The position size follows from that.</p>
          <p className="lp-small mt-6 max-w-[46ch]">
            Example for a USD account trading a pair quoted in USD, such as EUR/USD, where one pip is worth $10 per
            standard lot.
          </p>
        </div>

        <form className="lp-calc" onSubmit={(e) => e.preventDefault()} aria-label="Position size calculator">
          <div className="lp-calc__inputs">
            <p className="lp-small">{touched ? "Your values" : "Example values. Change any of them."}</p>
            <Field label="Account balance (USD)" prefix="$" value={form.balance} onChange={set("balance")} />
            <div>
              <Field label="Risk per trade (%)" unit="%" value={form.risk} onChange={set("risk")} />
              <div className="lp-presets" role="group" aria-label="Common risk levels">
                {PRESETS.map((p) => (
                  <button key={p} type="button" aria-pressed={parse(form.risk) === Number(p)} onClick={() => set("risk")(p)}>
                    {p}%
                  </button>
                ))}
              </div>
            </div>
            <Field label="Stop loss (pips)" unit="pips" value={form.pips} onChange={set("pips")} />
          </div>

          <div className="lp-calc__out">
            <div aria-live="polite" aria-atomic="true">
              {result ? (
                <>
                  <dl>
                    <div className="lp-calc__main">
                      <dt>Position size</dt>
                      <dd>
                        {lots.format(result.standardLots)} <span>standard lots</span>
                      </dd>
                    </div>
                    <div>
                      <dt>Amount at risk</dt>
                      <dd>{money.format(result.riskAmount)}</dd>
                    </div>
                    <div>
                      <dt>Units</dt>
                      <dd>{units.format(result.lotSize)}</dd>
                    </div>
                  </dl>
                  {result.standardLots < 0.01 && (
                    <p className="lp-calc__hint">This is below 0.01 lots, the smallest size many brokers accept.</p>
                  )}
                  {risk > 2 && (
                    <p className="lp-calc__hint lp-calc__hint--warn">
                      <AlertTriangle aria-hidden="true" size={16} />A common guideline is 1 to 2% per trade.
                    </p>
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
              A stop loss does not guarantee your exit price. Gaps and slippage can make a loss larger.
            </RiskNote>
          </div>
        </form>
      </div>
    </section>
  );
};

export default RiskAct;
