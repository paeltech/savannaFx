import type { ComponentType, ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Search, TrendingDown, TrendingUp, type LucideIcon } from "lucide-react";
import { directionLabel } from "@shared/utils/signal-setup";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import EmptyState from "@/components/common/EmptyState";
import ShieldContour from "@/components/brand/ShieldContour";
import CrestRepeat from "@/components/brand/CrestRepeat";
import { cn } from "@/lib/utils";

type Icon = ComponentType<{ className?: string }>;

const tones = {
  neutral: "bg-surface-raised text-foreground-secondary",
  brand: "bg-primary-muted text-primary",
  gain: "bg-gain-muted text-gain",
  loss: "bg-loss-muted text-loss",
  warning: "bg-warning-muted text-warning",
  info: "bg-info-muted text-info",
};

export type Tone = keyof typeof tones;

/** Compact status label. The text always carries the meaning. */
export const Tag = ({
  tone = "neutral",
  icon: IconComponent,
  children,
  className,
}: {
  tone?: Tone;
  icon?: Icon;
  children: ReactNode;
  className?: string;
}) => (
  <span
    className={cn(
      "inline-flex h-6 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-sm px-2 text-xs font-bold",
      tones[tone],
      className,
    )}
  >
    {IconComponent && <IconComponent className="h-3.5 w-3.5" />}
    {children}
  </span>
);

/** "Buy" or "Sell", or the full order such as "Buy limit" for a pending order. */
export const DirectionTag = ({ direction, orderType }: { direction: string; orderType?: string | null }) =>
  direction === "buy" ? (
    <Tag tone="gain" icon={TrendingUp}>{directionLabel(direction, orderType)}</Tag>
  ) : (
    <Tag tone="loss" icon={TrendingDown}>{directionLabel(direction, orderType)}</Tag>
  );

const riskTones: Record<string, { tone: Tone; label: string }> = {
  low: { tone: "gain", label: "Low risk" },
  medium: { tone: "warning", label: "Medium risk" },
  high: { tone: "loss", label: "High risk" },
};

export const RiskTag = ({ level }: { level: string | null }) => {
  const risk = level ? riskTones[level] : undefined;
  return risk ? <Tag tone={risk.tone}>{risk.label}</Tag> : null;
};

export const IconTile = ({ icon: IconComponent, className }: { icon: Icon; className?: string }) => (
  <span
    aria-hidden="true"
    className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-primary-muted text-primary", className)}
  >
    <IconComponent className="h-5 w-5" />
  </span>
);

export const ArrowLink = ({ to, children, className }: { to: string; children: ReactNode; className?: string }) => (
  <Link
    to={to}
    className={cn("group type-label inline-flex shrink-0 items-center gap-1.5 rounded-sm text-primary hover:text-primary-hover", className)}
  >
    {children}
    <ArrowRight aria-hidden="true" className="h-4 w-4 transition-transform duration-fast group-hover:translate-x-0.5" />
  </Link>
);

/** Titled panel for overview sections. */
export const Panel = ({
  title,
  action,
  children,
  className,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) => (
  <section className={cn("flex flex-col rounded-xl border border-border bg-card", className)}>
    <div className="flex items-center justify-between gap-4 px-5 pb-3 pt-5">
      <h2 className="type-h4 text-foreground">{title}</h2>
      {action}
    </div>
    <div className="flex flex-1 flex-col">{children}</div>
  </section>
);

export const SearchField = ({
  value,
  onChange,
  placeholder,
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  className?: string;
}) => (
  <div className={cn("relative min-w-0", className)}>
    <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-foreground-subtle" />
    <Input
      type="search"
      aria-label={placeholder}
      placeholder={placeholder}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className="border-border bg-card pl-9"
    />
  </div>
);

export const ListSkeleton = ({ rows = 3, className }: { rows?: number; className?: string }) => (
  <div role="status" aria-label="Loading" className={cn("space-y-3", className)}>
    {Array.from({ length: rows }, (_, index) => (
      <Skeleton key={index} className="h-16 w-full rounded-lg bg-surface-raised" />
    ))}
  </div>
);

export const GridSkeleton = ({ count = 3, className }: { count?: number; className?: string }) => (
  <div role="status" aria-label="Loading" className={cn("grid gap-4 md:grid-cols-2 xl:grid-cols-3", className)}>
    {Array.from({ length: count }, (_, index) => (
      <Skeleton key={index} className="h-64 w-full rounded-xl bg-card" />
    ))}
  </div>
);

export const LoadError = ({
  what,
  onRetry,
  nested = false,
}: {
  what: string;
  onRetry: () => void;
  nested?: boolean;
}) => (
  <EmptyState
    tone="error"
    compact={nested}
    plain={nested}
    title={`We couldn't load ${what}`}
    description="Check your connection and try again."
    action={
      <Button variant="outline" size="sm" onClick={onRetry}>
        Try again
      </Button>
    }
  />
);

/** Brand pattern used where content has no cover image. */
export const PatternCover = ({
  variant = "contour",
  seed = 0,
  small = false,
  children,
  className,
}: {
  variant?: "contour" | "crest" | "copper";
  /** Shifts the contour centre so neighbouring covers differ. */
  seed?: number;
  small?: boolean;
  children?: ReactNode;
  className?: string;
}) => {
  const copper = variant === "copper";
  return (
    <div
      aria-hidden="true"
      className={cn("relative overflow-hidden", copper ? "theme-copper" : "bg-surface-raised", className)}
    >
      {variant === "crest" ? (
        <CrestRepeat className="absolute inset-0" scale={small ? 0.3 : 0.5} opacity={0.5} />
      ) : (
        <ShieldContour
          className="absolute inset-0"
          background={copper ? "copper" : "dark"}
          centerX={[0.72, 0.3, 0.55, 0.85][seed % 4]}
          centerY={[0.6, 0.45, 0.85, 0.35][seed % 4]}
          innerSize={small ? 28 : 70}
          spacing={small ? 16 : 34}
          strokeWidth={1.2}
          opacityRange={copper ? [0.5, 0.2] : [0.65, 0.18]}
        />
      )}
      {children}
    </div>
  );
};

export const FeatureList = ({
  items,
  className,
}: {
  items: { icon: LucideIcon; title: string; description: string }[];
  className?: string;
}) => (
  <ul className={cn("grid gap-x-8 gap-y-6 sm:grid-cols-2", className)}>
    {items.map((item) => (
      <li key={item.title} className="flex gap-4">
        <IconTile icon={item.icon} />
        <div className="min-w-0">
          <h3 className="type-label text-foreground">{item.title}</h3>
          <p className="type-body-small mt-1 text-muted-foreground">{item.description}</p>
        </div>
      </li>
    ))}
  </ul>
);
