import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { Activity, ArrowRight, Ban, CheckCircle2, PauseCircle, ShieldAlert, Target } from "lucide-react";
import type { Signal } from "@shared/types/signal";
import { directionLabel, executionLabel, signalPips } from "@shared/utils/signal-setup";
import { DirectionTag, Tag, type Tone } from "@/components/dashboard/ui";
import { cn } from "@/lib/utils";
import { formatDate, formatPair, formatPrice, signalHref, stretchedLink } from "@/utils/dashboard";

const statuses: Record<string, { label: string; tone: Tone; icon: typeof Activity }> = {
  active: { label: "Active", tone: "brand", icon: Activity },
  closed: { label: "Closed", tone: "info", icon: CheckCircle2 },
  cancelled: { label: "Cancelled", tone: "neutral", icon: Ban },
  inactive: { label: "Inactive", tone: "neutral", icon: PauseCircle },
};

const confidence = { low: 1, medium: 2, high: 3 };

export const SignalStatusTag = ({ status }: { status: string }) => {
  const meta = statuses[status] ?? { label: status, tone: "neutral" as Tone, icon: Activity };
  return <Tag tone={meta.tone} icon={meta.icon}>{meta.label}</Tag>;
};

const Confidence = ({ level }: { level: Signal["confidence_level"] }) => {
  const filled = level ? confidence[level] : undefined;
  if (!filled) return null;
  return (
    <span className="type-caption inline-flex items-center gap-1.5 text-muted-foreground">
      <span aria-hidden="true" className="flex items-end gap-0.5">
        {[1, 2, 3].map((bar) => (
          <span key={bar} style={{ height: 4 + bar * 3 }} className={cn("w-1 rounded-[1px]", bar <= filled ? "bg-foreground-secondary" : "bg-muted")} />
        ))}
      </span>
      <span className="capitalize">{level}</span> confidence
    </span>
  );
};

const Level = ({ label, value, icon, large, note, noteClass }: { label: string; value: number; icon?: ReactNode; large?: boolean; note?: string | null; noteClass?: string }) => (
  <div className="min-w-0">
    <dt className="type-caption flex items-center gap-1 text-muted-foreground">
      {icon}
      {label}
    </dt>
    <dd className={cn("mt-0.5 truncate font-bold tabular-nums text-foreground", large ? "text-lg sm:text-2xl" : "text-[15px]")}>{formatPrice(value)}</dd>
    {note && <dd className={cn("truncate tabular-nums", large ? "type-body-small mt-0.5" : "type-caption", noteClass ?? "text-muted-foreground")}>{note}</dd>}
  </div>
);

export const SignalLevels = ({ signal, large = false, className }: { signal: Signal; large?: boolean; className?: string }) => {
  const targets = [signal.take_profit_1, signal.take_profit_2, signal.take_profit_3]
    .map((value, index) => ({ value, label: `Target ${index + 1}` }))
    .filter((target) => target.value);
  return (
    <div className={cn("space-y-4 rounded-lg bg-background", large ? "p-4 sm:p-6" : "p-4", className)}>
      <dl className="grid grid-cols-2 gap-4">
        <Level label="Entry" value={signal.entry_price} large={large} note={executionLabel(signal.order_type)} noteClass="font-medium text-primary" />
        <Level label="Stop loss" value={signal.stop_loss} large={large} note={signalPips(signal, signal.stop_loss)} noteClass="text-loss" icon={<ShieldAlert aria-hidden="true" className="h-3.5 w-3.5 text-loss" />} />
      </dl>
      {targets.length > 0 && (
        <dl className={cn("grid gap-3 border-t border-border", large ? "grid-cols-2 pt-4 sm:grid-cols-3" : "grid-cols-3 pt-3")}>
          {targets.map((target) => (
            <Level key={target.label} label={target.label} value={target.value} large={large} note={signalPips(signal, target.value)} noteClass="text-gain" icon={<Target aria-hidden="true" className="hidden h-3.5 w-3.5 text-gain min-[400px]:block" />} />
          ))}
        </dl>
      )}
    </div>
  );
};

const SignalCard = ({ signal }: { signal: Signal }) => {
  const href = signalHref(signal.id);
  const updated =
    signal.updated_at && Math.abs(new Date(signal.updated_at).getTime() - new Date(signal.created_at).getTime()) > 60_000;

  return (
    <article className="group relative flex h-full flex-col rounded-xl border border-border bg-card transition-colors hover:border-border-strong">
      <div className="p-5 pb-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <h2 className="type-h3 truncate transition-colors group-hover:text-primary">
              <Link to={href} className={stretchedLink} aria-label={`View ${formatPair(signal.trading_pair)} ${directionLabel(signal.signal_type, signal.order_type)} signal: ${signal.title}`}>
                {formatPair(signal.trading_pair)}
              </Link>
            </h2>
            <DirectionTag direction={signal.signal_type} orderType={signal.order_type} />
          </div>
          <SignalStatusTag status={signal.status} />
        </div>
        <p className="type-body-small mt-2 text-foreground-secondary">{signal.title}</p>
        {signal.analysis && <p className="type-body-small mt-1.5 line-clamp-2 text-muted-foreground">{signal.analysis}</p>}
      </div>

      <SignalLevels signal={signal} className="mx-5" />

      <div className="mt-auto flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 py-4">
        <div className="space-y-1">
          <Confidence level={signal.confidence_level} />
          <p className="type-caption text-foreground-subtle">
            <time dateTime={signal.created_at} title={formatDate(signal.created_at, "PPpp")}>
              {formatDate(signal.created_at, "d MMM, HH:mm")}
            </time>
            {updated && (
              <>
                {" · Updated "}
                <time dateTime={signal.updated_at} title={formatDate(signal.updated_at, "PPpp")}>
                  {formatDate(signal.updated_at, "d MMM, HH:mm")}
                </time>
              </>
            )}
          </p>
        </div>
        <span aria-hidden="true" className="type-label inline-flex items-center gap-1.5 text-primary">
          View signal
          <ArrowRight className="h-4 w-4 transition-transform duration-fast group-hover:translate-x-0.5" />
        </span>
      </div>
    </article>
  );
};

export default SignalCard;
