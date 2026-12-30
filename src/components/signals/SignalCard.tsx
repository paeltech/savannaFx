import { useId, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Activity, Ban, CheckCircle2, ChevronDown, PauseCircle, ShieldAlert, Target } from "lucide-react";
import type { Signal } from "@shared/types/signal";
import { DirectionTag, Tag, type Tone } from "@/components/dashboard/ui";
import { tween } from "@/lib/animations";
import { cn } from "@/lib/utils";
import { formatDate, formatPair, formatPrice } from "@/utils/dashboard";

const statuses: Record<string, { label: string; tone: Tone; icon: typeof Activity }> = {
  active: { label: "Active", tone: "brand", icon: Activity },
  closed: { label: "Closed", tone: "info", icon: CheckCircle2 },
  cancelled: { label: "Cancelled", tone: "neutral", icon: Ban },
  inactive: { label: "Inactive", tone: "neutral", icon: PauseCircle },
};

const confidence = { low: 1, medium: 2, high: 3 };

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

const Level = ({ label, value, icon }: { label: string; value: number; icon?: ReactNode }) => (
  <div className="min-w-0">
    <dt className="type-caption flex items-center gap-1 text-muted-foreground">
      {icon}
      {label}
    </dt>
    <dd className="mt-0.5 truncate text-[15px] font-bold tabular-nums text-foreground">{formatPrice(value)}</dd>
  </div>
);

const SignalCard = ({ signal }: { signal: Signal }) => {
  const [expanded, setExpanded] = useState(false);
  const detailsId = useId();
  const status = statuses[signal.status] ?? { label: signal.status, tone: "neutral" as Tone, icon: Activity };
  const targets = [signal.take_profit_1, signal.take_profit_2, signal.take_profit_3]
    .map((value, index) => ({ value, label: `Target ${index + 1}` }))
    .filter((target) => target.value);
  const updated =
    signal.updated_at && Math.abs(new Date(signal.updated_at).getTime() - new Date(signal.created_at).getTime()) > 60_000;

  return (
    <article className="flex h-full flex-col rounded-xl border border-border bg-card">
      <div className="p-5 pb-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <h2 className="type-h3 truncate">{formatPair(signal.trading_pair)}</h2>
            <DirectionTag direction={signal.signal_type} />
          </div>
          <Tag tone={status.tone} icon={status.icon}>{status.label}</Tag>
        </div>
        <p className="type-body-small mt-2 text-foreground-secondary">{signal.title}</p>
      </div>

      <div className="mx-5 space-y-4 rounded-lg bg-background p-4">
        <dl className="grid grid-cols-2 gap-4">
          <Level label="Entry" value={signal.entry_price} />
          <Level label="Stop loss" value={signal.stop_loss} icon={<ShieldAlert aria-hidden="true" className="h-3.5 w-3.5 text-loss" />} />
        </dl>
        {targets.length > 0 && (
          <dl className="grid grid-cols-3 gap-3 border-t border-border pt-3">
            {targets.map((target) => (
              <Level key={target.label} label={target.label} value={target.value} icon={<Target aria-hidden="true" className="hidden h-3.5 w-3.5 text-gain min-[400px]:block" />} />
            ))}
          </dl>
        )}
      </div>

      <AnimatePresence initial={false}>
        {expanded && signal.analysis && (
          <motion.div
            id={detailsId}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={tween("base")}
            className="overflow-hidden"
          >
            <div className="px-5 pt-4">
              <h3 className="type-label">Analysis</h3>
              <p className="type-body-small mt-1.5 whitespace-pre-line text-foreground-secondary">{signal.analysis}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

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
        {signal.analysis && (
          <button
            type="button"
            aria-expanded={expanded}
            aria-controls={detailsId}
            onClick={() => setExpanded((open) => !open)}
            className="type-label -mr-2 inline-flex h-9 items-center gap-1 rounded-md px-2 text-primary hover:bg-surface-raised"
          >
            {expanded ? "Hide analysis" : "Read analysis"}
            <ChevronDown aria-hidden="true" className={cn("h-4 w-4 transition-transform duration-base", expanded && "rotate-180")} />
          </button>
        )}
      </div>
    </article>
  );
};

export default SignalCard;
