import React, { useState, useMemo } from "react";
import { Calculator, RotateCcw } from "lucide-react";
import { accountCurrencies, calculateLotSize, currencyPairs } from "@shared/utils/lot-size";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import { CALCULATOR_COPY, offering } from "@/components/landing/content";
import { AnimatedBar, AnimatedNumber } from "@/components/dashboard/motion";
import PageHeader from "@/components/common/PageHeader";
import EmptyState from "@/components/common/EmptyState";
import RiskNote from "@/components/common/RiskNote";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

const { hero } = offering("tools");

const fieldClass = "h-11 tabular-nums [appearance:textfield] md:text-base [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none";
const twoDp = (value: number) => value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const whole = (value: number) => Math.round(value).toLocaleString("en-US");

const Affix = ({ suffix, children }: { suffix: string; children: React.ReactNode }) => (
  <div className="relative">
    {children}
    <span aria-hidden="true" className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
      {suffix}
    </span>
  </div>
);

const LotSize: React.FC = () => {
  const [accountBalance, setAccountBalance] = useState<string>("10000");
  const [riskPercentage, setRiskPercentage] = useState<string>("2");
  const [stopLossPips, setStopLossPips] = useState<string>("50");
  const [currencyPair, setCurrencyPair] = useState<string>("EUR/USD");
  const [accountCurrency, setAccountCurrency] = useState<string>("USD");

  const calculation = useMemo(
    () => calculateLotSize({ accountBalance, riskPercentage, stopLossPips, currencyPair }),
    [accountBalance, riskPercentage, stopLossPips, currencyPair],
  );

  const handleReset = () => {
    setAccountBalance("10000");
    setRiskPercentage("2");
    setStopLossPips("50");
    setCurrencyPair("EUR/USD");
    setAccountCurrency("USD");
  };

  const risk = parseFloat(riskPercentage) || 0;
  // The fixed $10 pip value is exact only for USD accounts on USD-quoted currency pairs.
  const isExact = accountCurrency === "USD" && currencyPair.endsWith("/USD") && currencyPair !== "XAU/USD";

  return (
    <DashboardLayout>
      <PageHeader
        eyebrow="Lot size calculator"
        title={hero.title}
        description={hero.text}
        actions={
          <Button type="button" onClick={handleReset} variant="outline" size="sm" className="border-border bg-card">
            <RotateCcw aria-hidden="true" />
            Reset
          </Button>
        }
      />

      <div className="grid items-start gap-5 lg:grid-cols-2">
        <section className="space-y-6 rounded-xl border border-border bg-card p-5 sm:p-7">
          <h2 className="type-h4">Your trade</h2>

          <div className="grid grid-cols-[minmax(0,1fr)_104px] gap-3">
            <div className="space-y-2">
              <Label htmlFor="balance" className="type-label">Account balance</Label>
              <Input id="balance" type="number" inputMode="decimal" value={accountBalance} onChange={(e) => setAccountBalance(e.target.value)} placeholder="10000" className={fieldClass} min="0" step="0.01" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="accountCurrency" className="type-label">Currency</Label>
              <Select value={accountCurrency} onValueChange={setAccountCurrency}>
                <SelectTrigger id="accountCurrency" className="h-11"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {accountCurrencies.map((currency) => (
                    <SelectItem key={currency} value={currency}>{currency}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="pair" className="type-label">Trading instrument</Label>
            <Select value={currencyPair} onValueChange={setCurrencyPair}>
              <SelectTrigger id="pair" className="h-11"><SelectValue placeholder="Select instrument" /></SelectTrigger>
              <SelectContent>
                {currencyPairs.map((pair) => (
                  <SelectItem key={pair.value} value={pair.value}>{pair.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="risk" className="type-label">Planned risk</Label>
            <Affix suffix="%">
              <Input id="risk" type="number" inputMode="decimal" value={riskPercentage} onChange={(e) => setRiskPercentage(e.target.value)} placeholder="2" className={cn(fieldClass, "pr-10")} min="0" max="100" step="0.1" />
            </Affix>
            <div className="flex flex-wrap gap-2 pt-1" role="group" aria-label="Example risk levels">
              {["0.5", "1", "1.5", "2"].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  aria-pressed={risk === Number(preset)}
                  onClick={() => setRiskPercentage(preset)}
                  className={cn(
                    "h-9 rounded-md border px-3.5 text-sm tabular-nums transition-colors",
                    risk === Number(preset) ? "border-primary bg-primary-muted text-primary" : "border-border text-foreground-secondary hover:border-border-strong",
                  )}
                >
                  {preset}%
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="stopLoss" className="type-label">Stop-loss distance</Label>
            <Affix suffix="pips">
              <Input id="stopLoss" type="number" inputMode="decimal" value={stopLossPips} onChange={(e) => setStopLossPips(e.target.value)} placeholder="50" className={cn(fieldClass, "pr-14")} min="0" step="0.1" />
            </Affix>
          </div>

          <p className="type-body-small border-l-2 border-primary pl-4 text-foreground-secondary">{CALCULATOR_COPY.helper}</p>
        </section>

        <div className="space-y-5 lg:sticky lg:top-24">
          <section aria-label="Result" className="overflow-hidden rounded-xl border border-border bg-card">
            {calculation ? (
              <>
                <div className="p-5 sm:p-7">
                  <h2 className="type-overline text-primary">Estimated position size</h2>
                  <p className="mt-3 flex items-baseline gap-3">
                    <AnimatedNumber value={calculation.standardLots} format={twoDp} className="text-5xl font-extrabold leading-none tracking-tight sm:text-6xl" />
                    <span className="text-foreground-secondary">Lots</span>
                  </p>
                  <p className="type-body-small mt-3 text-muted-foreground">on {currencyPair} with a {stopLossPips}-pip stop</p>
                </div>

                <div className="border-t border-border p-5 sm:px-7">
                  <div className="flex items-baseline justify-between gap-4">
                    <span className="type-body-small text-muted-foreground">Estimated amount at risk</span>
                    <span className="text-xl font-bold">
                      <span className="mr-1.5 text-sm font-normal text-muted-foreground">{accountCurrency}</span>
                      <AnimatedNumber value={calculation.riskAmount} format={twoDp} />
                    </span>
                  </div>
                  <AnimatedBar className="mt-3" segments={[{ key: "risk", value: risk, className: "bg-primary" }]} />
                  <p className="type-caption mt-2 text-muted-foreground">{risk}% of your account balance</p>
                  <div className="mt-4 flex items-baseline justify-between gap-4">
                    <span className="type-body-small text-muted-foreground">Value per pip</span>
                    <span className="font-bold">
                      <span className="mr-1.5 text-sm font-normal text-muted-foreground">{accountCurrency}</span>
                      <AnimatedNumber value={calculation.standardLots * calculation.pipValuePerStandardLot} format={twoDp} />
                    </span>
                  </div>
                </div>

                <dl className="grid grid-cols-3 divide-x divide-border border-t border-border bg-background/40">
                  {[
                    { label: "Mini lots", value: calculation.miniLots, format: twoDp },
                    { label: "Micro lots", value: calculation.microLots, format: twoDp },
                    { label: "Units", value: calculation.positionValue, format: whole },
                  ].map((item) => (
                    <div key={item.label} className="min-w-0 p-4 sm:px-5">
                      <dt className="type-caption text-muted-foreground">{item.label}</dt>
                      <dd className="mt-1 break-words font-bold sm:text-lg">
                        <AnimatedNumber value={item.value} format={item.format} />
                      </dd>
                    </div>
                  ))}
                </dl>
              </>
            ) : (
              <EmptyState
                plain
                icon={Calculator}
                className="py-20"
                title="Enter your trade details"
                description="Account balance, planned risk and stop-loss distance each need a value above zero."
              />
            )}
          </section>

          {calculation && (
            <RiskNote variant="inline" title={null} className="text-sm [&_div]:text-foreground-secondary">
              {CALCULATOR_COPY.note}
            </RiskNote>
          )}
          {calculation && !isExact && (
            <RiskNote tone="warning" title="This is an approximation">
              The calculator assumes a fixed $10 per pip for every pair and currency. For {currencyPair} in a {accountCurrency} account,
              confirm the pip value and contract size with your broker.
            </RiskNote>
          )}
        </div>
      </div>

      <section className="mt-10 grid gap-8 border-t border-border pt-8 md:grid-cols-2">
        <div>
          <h2 className="type-h4">How it is calculated</h2>
          <p className="mt-3 rounded-lg bg-card px-4 py-3 text-sm text-foreground-secondary">
            Lots = (Balance × Risk %) ÷ (Stop-loss distance in pips × Pip value)
          </p>
          <p className="type-body-small mt-3 text-muted-foreground">
            Pip value is taken as ${(calculation?.pipValuePerStandardLot ?? 10).toFixed(2)} per standard lot.
          </p>
        </div>
        <div>
          <h2 className="type-h4">Lot sizes for currency pairs</h2>
          <dl className="mt-3 divide-y divide-border text-sm">
            {[["Standard lot", "100,000 units"], ["Mini lot", "10,000 units"], ["Micro lot", "1,000 units"]].map(([name, size]) => (
              <div key={name} className="flex justify-between py-2.5">
                <dt className="text-muted-foreground">{name}</dt>
                <dd className="tabular-nums">{size}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <RiskNote variant="inline" className="mt-8" />
    </DashboardLayout>
  );
};

export default LotSize;
