import { useSyncExternalStore, type ComponentProps, type MouseEvent, type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { CheckCircle2, ExternalLink, Eye, Pencil, SearchX, Trash2, type LucideIcon } from "lucide-react";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import { AnimatedNumber, Reveal } from "@/components/dashboard/motion";
import { adminNav, findNavLocation } from "@/components/dashboard/navigation";
import SlidingTabs from "@/components/dashboard/SlidingTabs";
import { ListSkeleton, LoadError, Tag, type Tone } from "@/components/dashboard/ui";
import ShieldContour from "@/components/brand/ShieldContour";
import EmptyState from "@/components/common/EmptyState";
import PageHeader, { type PageHeaderProps } from "@/components/common/PageHeader";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { statusMeta, type Option } from "@/utils/admin";

/** Shell and header shared by every admin page. */
export const AdminPage = ({
  title,
  description,
  actions,
  back,
  tags,
  children,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  /** Set on detail pages. */
  back?: PageHeaderProps["back"];
  tags?: ReactNode;
  children: ReactNode;
}) => {
  const { pathname } = useLocation();
  return (
    <DashboardLayout>
      <PageHeader
        eyebrow={back ? undefined : findNavLocation(adminNav, pathname)?.group ?? "Admin"}
        back={back}
        title={title}
        description={description}
        actions={actions}
        className="break-words md:mb-6"
      >
        {tags}
      </PageHeader>
      <div className="space-y-5">{children}</div>
    </DashboardLayout>
  );
};

export const StatusTag = ({ status, tone }: { status: string; tone?: Tone }) => {
  const meta = statusMeta(status);
  return (
    <Tag tone={tone ?? meta.tone}>
      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-current" />
      {meta.label}
    </Tag>
  );
};

export const Initials = ({ name, className }: { name: string; className?: string }) => (
  <span
    aria-hidden="true"
    className={cn(
      "flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface-raised text-xs font-bold text-foreground-secondary",
      className,
    )}
  >
    {(name || "?")
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join("")}
  </span>
);

export interface Stat {
  label: string;
  value: number;
  format?: (value: number) => string;
  detail?: ReactNode;
  /** Tailwind background class for a legend dot. */
  swatch?: string;
}

const statColumns: Record<number, string> = {
  3: "sm:grid-cols-3",
  4: "lg:grid-cols-4",
  5: "sm:grid-cols-3 lg:grid-cols-5",
};

/** A single strip of figures. Zero values recede so the strip stays calm. */
export const StatStrip = ({ stats, loading }: { stats: Stat[]; loading?: boolean }) => (
  <dl className={cn("grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border bg-border", statColumns[stats.length])}>
    {stats.map((stat, index) => (
      <div
        key={stat.label}
        className={cn(
          "min-w-0 bg-card px-4 py-4 sm:px-5",
          stats.length % 2 === 1 && index === 0 && "col-span-2 sm:col-span-1",
        )}
      >
        <dt className="type-caption flex items-center gap-2 text-muted-foreground">
          {stat.swatch && <span aria-hidden="true" className={cn("h-2 w-2 rounded-full", stat.swatch)} />}
          {stat.label}
        </dt>
        <dd className={cn("mt-1.5 text-xl font-bold tabular-nums tracking-tight sm:text-2xl", stat.value ? "text-foreground" : "text-foreground-subtle")}>
          {loading ? <Skeleton className="my-1 h-6 w-16 bg-surface-raised" /> : <AnimatedNumber value={stat.value} format={stat.format} />}
        </dd>
        {stat.detail && !loading && <dd className="type-caption mt-1 text-foreground-subtle">{stat.detail}</dd>}
      </div>
    ))}
  </dl>
);

export const Toolbar = ({ children }: { children: ReactNode }) => (
  <div className="flex flex-col gap-3 md:flex-row md:flex-wrap md:items-center">{children}</div>
);

export const FilterTabs = (props: Omit<ComponentProps<typeof SlidingTabs<string>>, "kind">) => (
  <SlidingTabs<string> kind="filter" className="self-start md:self-auto" {...props} />
);

/** Compact select for filters and inline edits. */
export const AdminSelect = ({
  value,
  onChange,
  options,
  label,
  id,
  disabled,
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  options: Option[];
  label?: string;
  id?: string;
  disabled?: boolean;
  className?: string;
}) => (
  <Select value={value} onValueChange={onChange} disabled={disabled}>
    <SelectTrigger id={id} aria-label={label} className={cn("h-9 w-36 bg-background", className)}>
      <SelectValue />
    </SelectTrigger>
    <SelectContent>
      {options.map((option) => (
        <SelectItem key={option.value} value={option.value}>
          {option.label}
        </SelectItem>
      ))}
    </SelectContent>
  </Select>
);

/** Branded empty state for a whole list. */
export const AdminEmpty = ({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
}) => (
  <div role="status" className="relative isolate flex flex-col items-center overflow-hidden rounded-xl border border-border bg-card px-6 py-14 text-center">
    <ShieldContour
      className="absolute inset-0 -z-10 [mask-image:radial-gradient(ellipse_at_50%_35%,black_10%,transparent_60%)]"
      centerX={0.5}
      centerY={0.32}
      innerSize={90}
      spacing={36}
      strokeWidth={1.2}
      opacityRange={[0.45, 0.05]}
      reveal
    />
    <span aria-hidden="true" className="flex h-14 w-14 items-center justify-center rounded-xl border border-border bg-surface-raised text-primary">
      <Icon className="h-6 w-6" />
    </span>
    <p className="type-h4 mt-5 text-foreground">{title}</p>
    <p className="type-body-small mt-1.5 max-w-sm text-muted-foreground">{description}</p>
    {action && <div className="mt-5">{action}</div>}
  </div>
);

/** One-line note for a quiet state inside a populated view. */
export const QuietNote = ({ icon: Icon = CheckCircle2, children, className }: { icon?: LucideIcon; children: ReactNode; className?: string }) => (
  <p className={cn("type-body-small flex items-start gap-2.5 text-muted-foreground", className)}>
    <Icon aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
    <span>{children}</span>
  </p>
);

/** Picks between loading, failure, empty, no-match and the content. */
export const ListState = ({
  what,
  loading,
  failed,
  onRetry,
  count,
  onClear,
  empty,
  skeleton,
  children,
}: {
  what: string;
  loading: boolean;
  failed: boolean;
  onRetry: () => void;
  count: number;
  /** Set only while a search or filter is active. */
  onClear?: () => void;
  empty: ComponentProps<typeof AdminEmpty>;
  skeleton?: ReactNode;
  children: ReactNode;
}) => {
  if (loading) return <>{skeleton ?? <ListSkeleton rows={5} className="[&>*]:bg-card" />}</>;
  if (failed) return <LoadError what={what} onRetry={onRetry} />;
  if (count > 0) return <Reveal>{children}</Reveal>;
  if (onClear) {
    return (
      <EmptyState
        icon={SearchX}
        title={`No ${what} match`}
        description="Try a different search or clear the filters."
        className="rounded-xl"
        action={
          <Button variant="outline" size="sm" onClick={onClear}>
            Clear filters
          </Button>
        }
      />
    );
  }
  return <AdminEmpty {...empty} />;
};

const wideQuery = "(min-width: 1280px)";
const subscribeWide = (notify: () => void) => {
  const query = window.matchMedia(wideQuery);
  query.addEventListener("change", notify);
  return () => query.removeEventListener("change", notify);
};

export interface Column<T> {
  header: string;
  cell: (row: T) => ReactNode;
  /** Where the cell sits on narrow screens. Defaults to a labelled detail. */
  narrow?: "title" | "badge" | "wide" | "hidden";
  align?: "right";
  className?: string;
}

/** Table on wide screens, stacked cards below that. */
export function DataTable<T>({
  label,
  rows,
  rowKey,
  columns,
  actions,
  dense,
  onOpen,
}: {
  label: string;
  rows: T[];
  rowKey: (row: T) => string;
  columns: Column<T>[];
  actions?: (row: T) => ReactNode;
  /** Three detail columns on narrow screens. */
  dense?: boolean;
  /** Opens a row from anywhere on it. Give the row a RowLink too, for keyboards. */
  onOpen?: (row: T) => string | (() => void);
}) {
  const wide = useSyncExternalStore(subscribeWide, () => window.matchMedia(wideQuery).matches);
  const navigate = useNavigate();
  const rowClick = (row: T) =>
    onOpen &&
    ((event: MouseEvent<HTMLElement>) => {
      const target = event.target as HTMLElement;
      // Portalled menus bubble through React, so check the DOM as well.
      if (!event.currentTarget.contains(target)) return;
      if (target.closest("a, button, input, select, [role='combobox']")) return;
      if (window.getSelection()?.toString()) return;
      const open = onOpen(row);
      if (typeof open === "function") open();
      else if (event.metaKey || event.ctrlKey) window.open(open, "_blank", "noopener");
      else navigate(open);
    });

  if (wide) {
    return (
      <div className="overflow-x-auto rounded-xl border border-border bg-card">
        <table aria-label={label} className="w-full text-sm">
          <thead>
            <tr className="border-b border-border">
              {columns.map((column) => (
                <th
                  key={column.header}
                  scope="col"
                  className={cn(
                    "whitespace-nowrap px-3 py-3 text-left text-xs font-medium text-foreground-subtle first:pl-5 last:pr-5",
                    column.align === "right" && "text-right",
                  )}
                >
                  {column.header}
                </th>
              ))}
              {actions && (
                <th scope="col" className="px-3 py-3 pr-5">
                  <span className="sr-only">Actions</span>
                </th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map((row) => (
              <tr key={rowKey(row)} onClick={rowClick(row)} className={cn("transition-colors hover:bg-surface-raised/50", onOpen && "cursor-pointer")}>
                {columns.map((column) => (
                  <td
                    key={column.header}
                    className={cn(
                      "px-3 py-3.5 align-middle text-foreground-secondary first:pl-5 last:pr-5",
                      column.align === "right" && "text-right tabular-nums",
                      column.className,
                    )}
                  >
                    {column.cell(row)}
                  </td>
                ))}
                {actions && (
                  <td className="w-px whitespace-nowrap px-3 py-2 pr-4">
                    <div className="flex items-center justify-end gap-0.5">{actions(row)}</div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  const title = columns.find((column) => column.narrow === "title") ?? columns[0];
  const badge = columns.find((column) => column.narrow === "badge");
  const details = columns.filter((column) => column !== title && column !== badge && column.narrow !== "hidden");

  return (
    <ul aria-label={label} className="grid gap-3 md:grid-cols-2">
      {rows.map((row) => (
        <li key={rowKey(row)} onClick={rowClick(row)} className={cn("flex min-w-0 flex-col rounded-xl border border-border bg-card text-sm", onOpen && "cursor-pointer")}>
          <div className="flex-1 space-y-4 p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">{title.cell(row)}</div>
              {badge && <div className="shrink-0">{badge.cell(row)}</div>}
            </div>
            {details.length > 0 && (
              <dl className={cn("grid gap-x-4 gap-y-3", dense ? "grid-cols-3" : "grid-cols-2")}>
                {details.map((column) => (
                  <div key={column.header} className={cn("min-w-0", column.narrow === "wide" && "col-span-full")}>
                    <dt className="type-caption mb-1 text-foreground-subtle">{column.header}</dt>
                    <dd className="break-words tabular-nums text-foreground-secondary">{column.cell(row)}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
          {actions && <div className="flex flex-wrap items-center justify-end gap-1 border-t border-border px-2 py-1.5">{actions(row)}</div>}
        </li>
      ))}
    </ul>
  );
}

/** Two-line cell: a primary value over a quieter one. */
export const CellStack = ({ primary, secondary, className }: { primary: ReactNode; secondary?: ReactNode; className?: string }) => (
  <div className={cn("min-w-0", className)}>
    <div className="break-words font-medium text-foreground xl:truncate">{primary}</div>
    {secondary && <div className="type-caption mt-0.5 line-clamp-2 break-words text-muted-foreground xl:line-clamp-none xl:truncate">{secondary}</div>}
  </div>
);

const actionTones = {
  neutral: "hover:text-foreground",
  gain: "hover:bg-gain-muted hover:text-gain",
  loss: "hover:bg-loss-muted hover:text-loss",
};

const rowLinkClass = "block w-full min-w-0 rounded-sm text-left [&_.font-medium]:transition-colors hover:[&_.font-medium]:text-primary";

/** The primary cell of a row, opening its detail page or dialog. */
export const RowLink = ({ to, onClick, children }: { to?: string; onClick?: () => void; children: ReactNode }) =>
  to ? (
    <Link to={to} className={rowLinkClass}>{children}</Link>
  ) : (
    <button type="button" onClick={onClick} className={rowLinkClass}>{children}</button>
  );

/** Inline link to another admin record. */
export const InlineLink = ({ to, children, className, title }: { to: string; children: ReactNode; className?: string; title?: string }) => (
  <Link to={to} title={title} className={cn("rounded-sm text-primary underline-offset-4 hover:underline", className)}>
    {children}
  </Link>
);

/** Icon action. The label is visible on narrow screens. */
export const RowAction = ({
  icon: Icon,
  label,
  target,
  onClick,
  to,
  disabled,
  tone = "neutral",
}: {
  icon: LucideIcon;
  label: string;
  target: string;
  onClick?: () => void;
  to?: string;
  disabled?: boolean;
  tone?: keyof typeof actionTones;
}) => {
  const className = cn("h-10 px-3 text-muted-foreground xl:h-9 xl:w-9 xl:px-0", actionTones[tone]);
  const content = (
    <>
      <Icon aria-hidden="true" />
      <span className="xl:hidden">{label}</span>
    </>
  );
  if (to) {
    return (
      <Button asChild variant="ghost" size="sm" className={className}>
        <Link to={to} title={label} aria-label={`${label}: ${target}`}>{content}</Link>
      </Button>
    );
  }
  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      title={label}
      aria-label={`${label}: ${target}`}
      onClick={onClick}
      disabled={disabled}
      className={className}
    >
      {content}
    </Button>
  );
};

export const EditDeleteActions = ({
  target,
  viewHref,
  onEdit,
  onDelete,
  deleting,
}: {
  target: string;
  viewHref?: string;
  onEdit: () => void;
  onDelete: () => void;
  deleting?: boolean;
}) => (
  <>
    {viewHref && <RowAction icon={Eye} label="View" target={target} to={viewHref} />}
    <RowAction icon={Pencil} label="Edit" target={target} onClick={onEdit} />
    <RowAction icon={Trash2} label="Delete" target={target} onClick={onDelete} disabled={deleting} tone="loss" />
  </>
);

/** Header actions for an admin detail page. */
export const DetailActions = ({
  memberHref,
  onEdit,
  onDelete,
  deleting,
}: {
  memberHref?: string;
  onEdit: () => void;
  onDelete: () => void;
  deleting?: boolean;
}) => (
  <>
    {memberHref && (
      <Button asChild variant="ghost" className="text-muted-foreground">
        <a href={`${memberHref}?view=member`} target="_blank" rel="noopener noreferrer">
          <ExternalLink aria-hidden="true" /> Member view
        </a>
      </Button>
    )}
    <Button variant="outline" onClick={onDelete} disabled={deleting} className="border-border bg-card hover:bg-loss-muted hover:text-loss">
      <Trash2 aria-hidden="true" /> Delete
    </Button>
    <Button onClick={onEdit} className="font-bold">
      <Pencil aria-hidden="true" /> Edit
    </Button>
  </>
);

/** Dialog that becomes a bottom sheet on phones. */
export const AdminDialog = ({
  open,
  onOpenChange,
  title,
  description,
  wide,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  description: ReactNode;
  wide?: boolean;
  children: ReactNode;
}) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent
      className={cn(
        "block max-h-[90vh] overflow-y-auto bg-card p-0 sm:rounded-xl",
        "max-sm:bottom-0 max-sm:left-0 max-sm:top-auto max-sm:max-w-none max-sm:translate-x-0 max-sm:translate-y-0 max-sm:rounded-t-xl max-sm:border-x-0 max-sm:border-b-0",
        "max-sm:data-[state=open]:slide-in-from-left-0 max-sm:data-[state=open]:slide-in-from-bottom-10 max-sm:data-[state=open]:zoom-in-100",
        "max-sm:data-[state=closed]:slide-out-to-left-0 max-sm:data-[state=closed]:slide-out-to-bottom-10 max-sm:data-[state=closed]:zoom-out-100",
        wide ? "sm:max-w-2xl" : "sm:max-w-lg",
      )}
    >
      <div className="flow-root p-5 sm:p-6">
        <DialogHeader className="mb-5 pr-6 text-left">
          <DialogTitle className="type-h3 break-words">{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {children}
      </div>
    </DialogContent>
  </Dialog>
);

export const DialogActions = ({ children }: { children: ReactNode }) => (
  <div className="sticky bottom-0 z-10 -mx-5 !-mb-5 !mt-6 flex justify-end gap-2 border-t border-border bg-card px-5 py-3 sm:-mx-6 sm:!-mb-6 sm:px-6 sm:py-4 [&>*]:max-sm:flex-1">{children}</div>
);

export const DetailList = ({ items }: { items: [string, ReactNode][] }) => (
  <dl className="grid grid-cols-2 gap-x-6 gap-y-4">
    {items.map(([label, value]) => (
      <div key={label} className="min-w-0">
        <dt className="type-caption mb-1 text-foreground-subtle">{label}</dt>
        <dd className="type-body-small break-words text-foreground">{value || <span className="text-foreground-subtle">Not given</span>}</dd>
      </div>
    ))}
  </dl>
);

export const MessageBody = ({ children }: { children: ReactNode }) => (
  <p className="type-body-small mt-5 whitespace-pre-wrap break-words rounded-lg bg-background p-4 text-foreground-secondary">{children}</p>
);
