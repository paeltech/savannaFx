import type { ReactNode } from "react";
import { ArrowRight, History } from "lucide-react";
import type { Signal, SignalUpdate } from "@shared/types/signal";
import { orderTypeDescription, orderTypeLabel, pipConvention, revisionDirections } from "@shared/utils/signal-setup";
import { DetailCard, DetailLayout, FactList } from "@/components/dashboard/detail";
import { DirectionTag, ListSkeleton, LoadError, Tag } from "@/components/dashboard/ui";
import { SignalLevels, SignalStatusTag } from "@/components/signals/SignalCard";
import { useSignalUpdates } from "@/hooks/use-member-data";
import { cn } from "@/lib/utils";
import { humanize } from "@/utils/admin";
import { formatDate, formatPair, formatPrice } from "@/utils/dashboard";

const fields: Record<string, string> = {
  trading_pair: "Instrument",
  signal_type: "Direction",
  order_type: "Order type",
  entry_price: "Entry",
  stop_loss: "Stop loss",
  take_profit_1: "Target 1",
  take_profit_2: "Target 2",
  take_profit_3: "Target 3",
  confidence_level: "Confidence",
  status: "Status",
  title: "Title",
  analysis: "Analysis",
};

const isPrice = (field: string) => field === "entry_price" || field === "stop_loss" || field.startsWith("take_profit");
const isText = (field: string) => field === "title" || field === "analysis";
const labelOf = (field: string) => fields[field] ?? humanize(field);

function showValue(field: string, value: unknown, direction?: string) {
  if (value === null || value === undefined || value === "") return "—";
  if (isPrice(field)) return formatPrice(Number(value));
  if (field === "trading_pair") return formatPair(String(value));
  if (field === "order_type") return orderTypeLabel(value, direction) ?? humanize(String(value));
  return isText(field) ? String(value) : humanize(String(value));
}

const rank = (field: string) => {
  const index = Object.keys(fields).indexOf(field);
  return index === -1 ? 99 : index;
};
const ordered = <T,>(record: Record<string, T>) => Object.entries(record).sort(([a], [b]) => rank(a) - rank(b));

const SignalHistory = ({ updates, directions }: { updates: SignalUpdate[]; directions: ReturnType<typeof revisionDirections> }) => (
  <ol className="ml-1.5 space-y-6 border-l border-border pl-6">
    {updates.map((revision) => {
      const initial = revision.revision_type === "initial";
      const snapshot = initial && revision.snapshot && typeof revision.snapshot === "object" ? revision.snapshot : null;
      const changes = !initial && revision.changes && typeof revision.changes === "object" ? revision.changes : null;
      return (
        <li key={revision.id} className="relative">
          <span aria-hidden="true" className={cn("absolute -left-[29px] top-1.5 h-2.5 w-2.5 rounded-full ring-4 ring-card", initial ? "bg-border-strong" : "bg-primary")} />
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <Tag tone={initial ? "neutral" : "brand"}>{initial ? "Original setup" : "Update"}</Tag>
            <span className="type-caption text-muted-foreground">{formatDate(revision.created_at, "d MMM yyyy, HH:mm")}</span>
          </div>
          {snapshot && (
            <dl className="grid grid-cols-2 gap-x-6 gap-y-3 rounded-lg bg-background p-4 sm:grid-cols-3">
              {ordered(snapshot)
                .filter(([field, value]) => field !== "created_at" && value !== null && value !== "")
                .map(([field, value]) => (
                  <div key={field} className={cn("min-w-0", isText(field) && "col-span-full")}>
                    <dt className="type-caption text-foreground-subtle">{labelOf(field)}</dt>
                    <dd className="type-body-small whitespace-pre-line break-words tabular-nums">{showValue(field, value, directions[revision.id]?.new)}</dd>
                  </div>
                ))}
            </dl>
          )}
          {changes && (
            <dl className="divide-y divide-border rounded-lg bg-background px-4">
              {ordered(changes).map(([field, change]) => (
                <div key={field} className={cn("type-body-small flex flex-col gap-1 py-2.5", !isText(field) && "sm:flex-row sm:justify-between sm:gap-6")}>
                  <dt className="shrink-0 text-muted-foreground">{labelOf(field)}</dt>
                  <dd className={cn("min-w-0 whitespace-pre-line break-words tabular-nums", !isText(field) && "sm:text-right")}>
                    <span className="text-foreground-subtle line-through">{showValue(field, change?.old, directions[revision.id]?.old)}</span>
                    <ArrowRight aria-label="changed to" className="mx-2 inline h-3.5 w-3.5 text-foreground-subtle" />
                    <span className="text-foreground">{showValue(field, change?.new, directions[revision.id]?.new)}</span>
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </li>
      );
    })}
  </ol>
);

export const SignalTags = ({ signal }: { signal: Signal }) => (
  <div className="flex flex-wrap items-center gap-2">
    <DirectionTag direction={signal.signal_type} orderType={signal.order_type} />
    {signal.order_type === "market" && <Tag>Market order</Tag>}
    <SignalStatusTag status={signal.status} />
  </div>
);

/** Full view of one signal with its update history. */
const SignalDetail = ({ signal, aside }: { signal: Signal; aside?: ReactNode }) => {
  const updates = useSignalUpdates(signal.id, signal.updated_at);
  const history = updates.data ?? [];
  const updateCount = history.filter((revision) => revision.revision_type === "update").length;

  return (
    <DetailLayout
      aside={
        <>
          <DetailCard title="About this signal">
            <FactList
              items={[
                ["Instrument", formatPair(signal.trading_pair)],
                ["Direction", humanize(signal.signal_type)],
                ["Order type", orderTypeDescription(signal.order_type, signal.signal_type)],
                ["Status", humanize(signal.status)],
                ["Confidence", humanize(signal.confidence_level)],
                ["Published", formatDate(signal.created_at, "d MMM yyyy, HH:mm")],
                ["Last updated", updateCount > 0 && formatDate(signal.updated_at, "d MMM yyyy, HH:mm")],
              ]}
            />
          </DetailCard>
          {aside}
        </>
      }
    >
      <DetailCard title="Levels">
        <SignalLevels signal={signal} large />
        {pipConvention(signal.trading_pair) && (
          <p className="type-caption mt-3 text-muted-foreground">Distances are measured from the entry. On {formatPair(signal.trading_pair)}, {pipConvention(signal.trading_pair)}.</p>
        )}
      </DetailCard>
      <DetailCard title="Analysis">
        {signal.analysis ? (
          <p className="max-w-prose whitespace-pre-line break-words leading-7 text-foreground-secondary">{signal.analysis}</p>
        ) : (
          <p className="type-body-small text-muted-foreground">No analysis was added to this signal.</p>
        )}
      </DetailCard>
      <DetailCard title="Update history">
        {updates.isLoading ? (
          <ListSkeleton rows={2} />
        ) : updates.isError ? (
          <LoadError nested what="the update history" onRetry={() => updates.refetch()} />
        ) : history.length === 0 ? (
          <p className="type-body-small flex items-center gap-2.5 text-muted-foreground">
            <History aria-hidden="true" className="h-4 w-4 shrink-0" />
            This signal hasn't changed since it was published.
          </p>
        ) : (
          <SignalHistory updates={history} directions={revisionDirections(history, signal.signal_type)} />
        )}
      </DetailCard>
    </DetailLayout>
  );
};

export default SignalDetail;
