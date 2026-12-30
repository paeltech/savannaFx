import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ChevronRight, SearchX, type LucideIcon } from "lucide-react";
import EmptyState from "@/components/common/EmptyState";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { LoadError } from "./ui";

/** Picks between loading, failure, not found and the content of one record. */
export function DetailState<T>({
  what,
  loading,
  failed,
  onRetry,
  record,
  back,
  icon = SearchX,
  children,
}: {
  what: string;
  loading: boolean;
  failed: boolean;
  onRetry: () => void;
  record: T | null | undefined;
  back: { to: string; label: string };
  icon?: LucideIcon;
  children: (record: T) => ReactNode;
}) {
  if (record) return <>{children(record)}</>;
  if (loading) {
    return (
      <div role="status" aria-label={`Loading ${what}`} className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <Skeleton className="h-80 w-full rounded-xl bg-card" />
        <Skeleton className="h-56 w-full rounded-xl bg-card" />
      </div>
    );
  }
  if (failed) return <LoadError what={`this ${what}`} onRetry={onRetry} />;
  return (
    <EmptyState
      icon={icon}
      title={`${what.charAt(0).toUpperCase()}${what.slice(1)} not found`}
      description={`This ${what} doesn't exist or is no longer available.`}
      action={
        <Button asChild>
          <Link to={back.to}>{back.label}</Link>
        </Button>
      }
    />
  );
}

/** Main column with a side column that drops below it on smaller screens. */
export const DetailLayout = ({ aside, children }: { aside: ReactNode; children: ReactNode }) => (
  <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-6">
    <div className="min-w-0 space-y-5">{children}</div>
    <aside className="min-w-0 space-y-5">{aside}</aside>
  </div>
);

export const DetailCard = ({ title, children, className }: { title?: string; children: ReactNode; className?: string }) => (
  <section className={cn("rounded-xl border border-border bg-card p-5 sm:p-6", className)}>
    {title && <h2 className="type-h4 mb-4">{title}</h2>}
    {children}
  </section>
);

/** Label and value rows. Rows without a value are left out. */
export const FactList = ({ items }: { items: [string, ReactNode][] }) => (
  <dl className="divide-y divide-border">
    {items
      .filter(([, value]) => value !== null && value !== undefined && value !== "" && value !== false)
      .map(([label, value]) => (
        <div key={label} className="type-body-small flex items-start justify-between gap-4 py-2.5 first:pt-0 last:pb-0">
          <dt className="shrink-0 text-muted-foreground">{label}</dt>
          <dd className="min-w-0 break-words text-right tabular-nums text-foreground">{value}</dd>
        </div>
      ))}
  </dl>
);

/** Compact list of links to related records. */
export const RelatedLinks = ({ items }: { items: { to: string; title: string; meta: string }[] }) => (
  <ul className="-mx-2 -my-1">
    {items.map((item) => (
      <li key={item.to}>
        <Link to={item.to} className="flex items-center gap-3 rounded-md px-2 py-2.5 transition-colors hover:bg-surface-raised">
          <span className="min-w-0 flex-1">
            <span className="type-label line-clamp-2 break-words">{item.title}</span>
            <span className="type-caption mt-0.5 block text-muted-foreground">{item.meta}</span>
          </span>
          <ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0 text-foreground-subtle" />
        </Link>
      </li>
    ))}
  </ul>
);
