import type { ComponentType, ReactNode } from "react";
import { AlertCircle, Inbox } from "lucide-react";
import { cn } from "@/lib/utils";

export interface EmptyStateProps {
  title: ReactNode;
  description?: ReactNode;
  icon?: ComponentType<{ className?: string }>;
  /** Recovery or next-step control, usually a Button. */
  action?: ReactNode;
  /** Use "error" when content failed to load. */
  tone?: "neutral" | "error";
  /** Tighter spacing for use inside cards and dropdowns. */
  compact?: boolean;
  /** Drops the border and surface when nested inside a card. */
  plain?: boolean;
  className?: string;
}

const EmptyState = ({
  title,
  description,
  icon,
  action,
  tone = "neutral",
  compact = false,
  plain = false,
  className,
}: EmptyStateProps) => {
  const isError = tone === "error";
  const Icon = icon ?? (isError ? AlertCircle : Inbox);

  return (
    <div
      role={isError ? "alert" : "status"}
      className={cn(
        "flex flex-col items-center justify-center text-center",
        compact ? "gap-2 px-4 py-6" : "gap-3 px-6 py-12",
        !plain && "rounded-lg border border-dashed border-border bg-card",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "flex items-center justify-center rounded-full",
          compact ? "h-10 w-10" : "h-12 w-12",
          isError ? "bg-loss-muted text-loss" : "bg-surface-raised text-muted-foreground",
        )}
      >
        <Icon className={compact ? "h-5 w-5" : "h-6 w-6"} />
      </span>
      <div className="max-w-md space-y-1">
        <p className={cn("text-foreground", compact ? "type-label" : "type-h4")}>{title}</p>
        {description && <p className="type-body-small text-muted-foreground">{description}</p>}
      </div>
      {action && <div className="mt-2 flex flex-wrap justify-center gap-2">{action}</div>}
    </div>
  );
};

export default EmptyState;
