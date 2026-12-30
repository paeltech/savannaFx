import { useState } from "react";
import { Link } from "react-router-dom";
import { format, isToday, isYesterday } from "date-fns";
import { Activity as ActivityIcon, AlertTriangle, ChevronRight } from "lucide-react";
import { AdminDialog, DetailList, InlineLink, StatusTag } from "@/components/admin/ui";
import EmptyState from "@/components/common/EmptyState";
import { ArrowLink, ListSkeleton, LoadError, Panel, Tag } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import { activityTypes, useActivity, type Activity, type ActivityType, type ActivityUser } from "@/hooks/use-admin-activity";
import { cn } from "@/lib/utils";
import { adminLinks } from "@/utils/admin";
import { formatDate, stretchedLink } from "@/utils/dashboard";
import { formatRelativeTime } from "@/utils/notifications";

type Variant = "feed" | "compact" | "timeline";

const sentence = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

const dayLabel = (value: string) => {
  const date = new Date(value);
  if (isToday(date)) return "Today";
  if (isYesterday(date)) return "Yesterday";
  return format(date, date.getFullYear() === new Date().getFullYear() ? "EEEE d MMMM" : "EEEE d MMMM yyyy");
};

const ActivityBadge = ({ item }: { item: Activity }) =>
  item.tag ? <Tag tone={item.tag.tone}>{item.tag.label}</Tag> : item.status ? <StatusTag status={item.status} /> : null;

const quietStatuses = ["completed", "active", "confirmed", "resolved", "closed", "attended"];

const ActivityRow = ({ item, variant, onOpen }: { item: Activity; variant: Variant; onOpen: (item: Activity) => void }) => {
  const { icon: Icon } = activityTypes[item.type];
  const feed = variant === "feed";
  const timeline = variant === "timeline";
  const compact = variant === "compact";
  // Inside a user's own timeline there is nowhere further for the signup to go.
  const href = timeline && item.type === "signup" ? undefined : item.href;
  const facts = timeline ? undefined : item.facts;
  const openable = !!href || !!facts;
  const action = timeline ? sentence(item.action) : item.action;
  const actionClass = cn(
    "rounded-sm text-left focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-ring",
    openable && stretchedLink,
    timeline ? "font-medium text-foreground" : openable && "group-hover:text-foreground",
    timeline && openable && "group-hover:text-primary",
  );
  const when = formatDate(item.at, "d MMM yyyy, HH:mm");
  const secondary = !compact && item.secondary;
  const guest = feed && !item.userId;
  const details = [guest && "Guest", compact && item.amount, (timeline && item.inlineDetail) || item.detail].filter(Boolean).join(" · ");
  const badge = <ActivityBadge item={item} />;

  return (
    <li className={cn("group relative flex gap-3", feed ? "px-4 py-4 sm:gap-4 sm:px-5" : timeline ? "py-3" : "items-center px-5 py-3", openable && !timeline && "transition-colors hover:bg-surface-raised")}>
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none relative z-[1] flex shrink-0 items-center justify-center",
          feed ? "h-10 w-10 rounded-md bg-surface-raised text-primary group-hover:bg-card" : "h-8 w-8 rounded-full bg-surface-raised text-foreground-secondary",
          feed && item.type === "signup" && "bg-primary-muted",
        )}
      >
        <Icon className={feed ? "h-[18px] w-[18px]" : "h-4 w-4"} />
      </span>

      <div className={cn("min-w-0 flex-1", feed && "md:flex md:items-center md:gap-6", timeline && "sm:flex sm:items-start sm:gap-4")}>
        <div className="min-w-0 flex-1">
          <p className="type-body-small break-words text-foreground-secondary">
            {!timeline && (
              <>
                {item.userId && feed ? (
                  <Link to={adminLinks.user(item.userId)} className="relative z-[1] rounded-sm font-bold text-foreground underline-offset-4 hover:text-primary hover:underline">
                    {item.actor}
                  </Link>
                ) : (
                  <span className="font-bold text-foreground">{item.actor}</span>
                )}{" "}
              </>
            )}
            {href ? (
              <Link to={href} className={actionClass}>{action}</Link>
            ) : facts ? (
              <button type="button" onClick={() => onOpen(item)} className={actionClass}>{action}</button>
            ) : (
              <span className={actionClass}>{action}</span>
            )}
          </p>
          {(details || secondary) && (
            <p className={cn("type-caption mt-0.5 break-words text-muted-foreground", compact && "truncate")}>
              {details}
              {secondary && (
                <>
                  {details && " · "}
                  <InlineLink to={secondary.href} className="relative z-[1]">{secondary.label}</InlineLink>
                </>
              )}
            </p>
          )}
          {item.problem && !compact && <p className="type-caption mt-1 break-words text-loss">{item.problem}</p>}
        </div>

        {feed && (
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 md:mt-0 md:shrink-0 md:flex-nowrap md:gap-5">
            <span className={cn("type-label tabular-nums md:w-28 md:text-right", !item.amount && "max-md:hidden")}>{item.amount}</span>
            <span className={cn("md:w-28", !item.tag && !item.status && "max-md:hidden")}>{badge}</span>
            <time dateTime={item.at} title={when} className="type-caption tabular-nums text-foreground-subtle max-md:ml-auto md:w-12 md:text-right">
              {formatDate(item.at, "HH:mm")}
            </time>
          </div>
        )}
        {timeline && (
          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 sm:mt-0 sm:shrink-0 sm:flex-col-reverse sm:items-end">
            {(item.amount || item.tag || item.status) && (
              <span className="flex items-center gap-2">
                {item.amount && <span className="type-caption font-bold tabular-nums text-foreground">{item.amount}</span>}
                {badge}
              </span>
            )}
            <time dateTime={item.at} className="type-caption tabular-nums text-foreground-subtle">{when}</time>
          </div>
        )}
      </div>

      {feed && <ChevronRight aria-hidden="true" className="hidden h-4 w-4 shrink-0 self-center text-foreground-subtle group-hover:text-primary md:block" />}
      {compact && (
        <div className="flex shrink-0 flex-col items-end gap-1 sm:flex-row sm:items-center sm:gap-3">
          {(item.tag || (item.status && !quietStatuses.includes(item.status))) && badge}
          <time dateTime={item.at} title={when} className="type-caption tabular-nums text-foreground-subtle sm:w-16 sm:text-right">
            {formatRelativeTime(item.at)}
          </time>
        </div>
      )}
    </li>
  );
};

/** Activity rows. The feed variant groups them by day. */
export const ActivityList = ({ items, variant = "feed", className }: { items: Activity[]; variant?: Variant; className?: string }) => {
  const [viewed, setViewed] = useState<Activity | null>(null);
  const [open, setOpen] = useState(false);
  const row = (item: Activity) => (
    <ActivityRow
      key={item.id}
      item={item}
      variant={variant}
      onOpen={(next) => {
        setViewed(next);
        setOpen(true);
      }}
    />
  );

  const days: { day: string; items: Activity[] }[] = [];
  if (variant === "feed") {
    for (const item of items) {
      const day = formatDate(item.at, "yyyy-MM-dd");
      if (days[days.length - 1]?.day === day) days[days.length - 1].items.push(item);
      else days.push({ day, items: [item] });
    }
  }

  return (
    <>
      {variant === "feed" ? (
        <div className={cn("space-y-5", className)}>
          {days.map(({ day, items: group }) => (
            <section key={day} aria-label={dayLabel(group[0].at)}>
              <h2 className="type-overline mb-2 text-foreground-subtle">{dayLabel(group[0].at)}</h2>
              <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">{group.map(row)}</ul>
            </section>
          ))}
        </div>
      ) : variant === "timeline" ? (
        <ol
          aria-label="Activity timeline"
          className={cn("relative before:absolute before:bottom-7 before:left-4 before:top-7 before:w-px before:bg-border-strong", className)}
        >
          {items.map(row)}
        </ol>
      ) : (
        <ul className={cn("divide-y divide-border", className)}>{items.map(row)}</ul>
      )}

      <AdminDialog
        open={open}
        onOpenChange={setOpen}
        title={viewed ? sentence(viewed.action) : "Activity"}
        description={viewed ? `${viewed.actor} · ${formatDate(viewed.at, "d MMM yyyy, HH:mm")}` : ""}
      >
        {viewed?.facts && <DetailList items={viewed.facts} />}
        {viewed?.userId && <ArrowLink to={adminLinks.user(viewed.userId)} className="mt-6">View user</ArrowLink>}
      </AdminDialog>
    </>
  );
};

/** Warns that part of the feed is missing. */
export const PartialFailure = ({ failed, onRetry, className }: { failed: ActivityType[]; onRetry: () => void; className?: string }) =>
  failed.length ? (
    <div role="status" className={cn("type-body-small flex items-start gap-2.5 rounded-lg bg-warning-muted px-3 py-2.5 text-foreground-secondary", className)}>
      <AlertTriangle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
      <p className="min-w-0 flex-1">
        Some activity is missing: {failed.map((type) => activityTypes[type].label.toLowerCase().replace("whatsapp", "WhatsApp")).join(", ")}.{" "}
        <button type="button" onClick={onRetry} className="font-bold text-foreground underline underline-offset-4">Try again</button>
      </p>
    </div>
  ) : null;

/** The latest activity across all members, for the overview. */
export const RecentActivityPanel = ({ className }: { className?: string }) => {
  const { data, isLoading, isError, refetch } = useActivity({ limit: 6 }, { refetchInterval: 30000 });
  return (
    <Panel title="Recent activity" action={<ArrowLink to={adminLinks.activity()}>All activity</ArrowLink>} className={cn("overflow-hidden", className)}>
      {isLoading ? (
        <ListSkeleton rows={3} className="px-5 pb-5" />
      ) : isError && !data ? (
        <LoadError nested what="activity" onRetry={() => refetch()} />
      ) : (
        <>
          <PartialFailure failed={data?.failed ?? []} onRetry={() => refetch()} className="mx-5 mb-3" />
          {data?.items.length ? (
            <ActivityList items={data.items} variant="compact" className="border-t border-border" />
          ) : (
            <EmptyState compact plain icon={ActivityIcon} className="flex-1 pb-8" title="No activity yet" description="Signups, payments and other member activity will show up here." />
          )}
        </>
      )}
    </Panel>
  );
};

const TIMELINE_STEP = 8;

/** One user's history, for the user detail. */
export const UserTimeline = ({ user }: { user: ActivityUser }) => {
  const [limit, setLimit] = useState(TIMELINE_STEP);
  const { data, isLoading, isError, isPlaceholderData, refetch } = useActivity({ userId: user.id, limit }, { knownUser: user });
  return (
    <section aria-labelledby="user-timeline" className="mt-6 border-t border-border pt-5">
      <div className="mb-2 flex items-center justify-between gap-4">
        <h3 id="user-timeline" className="type-h4">Activity</h3>
        <ArrowLink to={adminLinks.activity(user.id)}>Open in feed</ArrowLink>
      </div>
      {isLoading ? (
        <ListSkeleton rows={3} className="pt-2" />
      ) : isError && !data ? (
        <LoadError nested what="activity" onRetry={() => refetch()} />
      ) : (
        <>
          <PartialFailure failed={data?.failed ?? []} onRetry={() => refetch()} className="my-2" />
          <ActivityList items={data?.items ?? []} variant="timeline" />
          {data?.hasMore && limit < 200 && (
            <Button variant="outline" size="sm" className="mt-2 w-full" disabled={isPlaceholderData} onClick={() => setLimit(limit + 20)}>
              {isPlaceholderData ? "Loading…" : "Show earlier activity"}
            </Button>
          )}
        </>
      )}
    </section>
  );
};
