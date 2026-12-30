import { executionLabel, signalPips } from "@shared/utils/signal-setup";
import React from "react";
import { Link } from "react-router-dom";
import { format, isSameDay, parseISO } from "date-fns";
import { ArrowRight, BarChart3, Calculator, CalendarDays, ChevronRight, LineChart, Lock, Signal as SignalIcon } from "lucide-react";
import { accessRemainingLabel, calendarDaysRemaining } from "@shared/utils/signal-payment";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import { AnimatedNumber, Reveal } from "@/components/dashboard/motion";
import { ArrowLink, DirectionTag, ListSkeleton, LoadError, Panel, PatternCover, RiskTag } from "@/components/dashboard/ui";
import { courses, courseDuration } from "@/components/course/courses";
import ShieldContour from "@/components/brand/ShieldContour";
import EmptyState from "@/components/common/EmptyState";
import RiskNote from "@/components/common/RiskNote";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useSupabaseSession } from "@/components/auth/SupabaseSessionProvider";
import { useDailyTip, useEvents, useLatestAnalyses, useSignalAccess, useSignals, type MemberEvent } from "@/hooks/use-member-data";
import { analysisHref, analysisTitle, eventHref, formatDate, formatPair, formatPrice, signalHref, stretchedLink, tipHref } from "@/utils/dashboard";

const greeting = (hour: number) => (hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening");

const rowClass =
  "flex items-center gap-4 px-5 py-3.5 transition-colors hover:bg-surface-raised focus-visible:outline-offset-[-2px]";

const SignalAccessPanel = () => {
  const access = useSignalAccess();
  const isPaid = access.data?.active ?? false;
  const signals = useSignals(isPaid);
  const endDate = access.data?.endDate;
  const daysLeft = endDate ? calendarDaysRemaining(endDate) : null;
  const active = (signals.data ?? []).filter((signal) => signal.status === "active");

  return (
    <section aria-label="Signal access" className="grid h-full overflow-hidden rounded-xl border border-border bg-card md:grid-cols-[280px_1fr]">
      <div className="relative isolate flex min-h-[200px] flex-col justify-between gap-6 overflow-hidden bg-surface-raised p-6">
        <ShieldContour
          className="absolute inset-0 -z-10"
          centerX={1}
          centerY={0.15}
          innerSize={120}
          spacing={44}
          strokeWidth={1.2}
          opacityRange={[0.55, 0.08]}
          reveal
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-surface-raised via-surface-raised/80 to-transparent" />
        <p className="type-overline text-primary">Signal access</p>
        {access.isLoading ? (
          <Skeleton className="h-20 w-40" />
        ) : access.isError ? (
          <div className="space-y-3">
            <p className="type-body-small text-foreground-secondary">We couldn't check your signal access.</p>
            <Button variant="outline" size="sm" onClick={() => access.refetch()}>Try again</Button>
          </div>
        ) : isPaid ? (
          <div>
            {endDate && daysLeft !== null && daysLeft > 0 ? (
              <p className="flex items-baseline gap-2">
                <AnimatedNumber value={daysLeft} className="text-5xl font-extrabold leading-none tracking-tight" />
                <span className="text-foreground-secondary">{daysLeft === 1 ? "day left" : "days left"}</span>
              </p>
            ) : (
              <p className="type-h2">{endDate ? accessRemainingLabel(endDate) : "Active"}</p>
            )}
            {endDate && (
              <p className={`type-body-small mt-3 ${daysLeft <= 3 ? "text-warning" : "text-foreground-secondary"}`}>
                {daysLeft <= 3 ? "Ending soon, on " : "Active until "}
                {formatDate(endDate)}
              </p>
            )}
          </div>
        ) : (
          <div>
            <p className="type-h2">No active pass</p>
            <p className="type-body-small mt-2 text-foreground-secondary">
              Choose a daily, weekly or monthly pass to view signals.
            </p>
            <Button asChild className="mt-4 font-bold">
              <Link to="/dashboard/signals">View passes</Link>
            </Button>
          </div>
        )}
      </div>

      <div className="flex min-w-0 flex-col">
        <div className="flex items-center justify-between gap-4 px-5 pb-3 pt-5">
          <h2 className="type-h4">
            Active signals
            {isPaid && signals.data && <span className="ml-2 font-normal tabular-nums text-muted-foreground">{active.length}</span>}
          </h2>
          {isPaid && <ArrowLink to="/dashboard/signals">All signals</ArrowLink>}
        </div>
        {access.isLoading || (isPaid && signals.isLoading) ? (
          <ListSkeleton rows={2} className="px-5 pb-5" />
        ) : access.isError ? null : !isPaid ? (
          <EmptyState
            compact
            plain
            icon={Lock}
            className="flex-1 pb-8"
            title="Signals are for pass holders"
            description="Each signal sets out an entry price, a stop loss and take-profit levels, with the reasoning behind it."
          />
        ) : signals.isError ? (
          <LoadError nested what="signals" onRetry={() => signals.refetch()} />
        ) : active.length === 0 ? (
          <EmptyState
            compact
            plain
            icon={SignalIcon}
            className="flex-1 pb-8"
            title="No active signals"
            description="Waiting is part of the process. New signals appear here when they are published."
          />
        ) : (
          <ul className="divide-y divide-border border-t border-border">
            {active.slice(0, 3).map((signal) => (
              <li key={signal.id}>
                <Link to={signalHref(signal.id)} className={rowClass}>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="type-label">{formatPair(signal.trading_pair)}</span>
                      <DirectionTag direction={signal.signal_type} orderType={signal.order_type} />
                    </div>
                    <p className="type-caption mt-1 truncate text-muted-foreground">{signal.title}</p>
                  </div>
                  <dl className="flex gap-4 text-right">
                    <div>
                      <dt className="type-caption text-foreground-subtle">Entry</dt>
                      <dd className="type-body-small tabular-nums">{formatPrice(signal.entry_price)}</dd>
                      {executionLabel(signal.order_type) && <dd className="type-caption text-primary">{executionLabel(signal.order_type)}</dd>}
                    </div>
                    <div className="hidden min-w-20 sm:block">
                      <dt className="type-caption text-foreground-subtle">Stop loss</dt>
                      <dd className="type-body-small tabular-nums text-foreground-secondary">{formatPrice(signal.stop_loss)}</dd>
                      {signalPips(signal, signal.stop_loss) && <dd className="type-caption tabular-nums text-muted-foreground">{signalPips(signal, signal.stop_loss)}</dd>}
                    </div>
                  </dl>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
};

const DailyTip = () => {
  const { data: tip, isLoading } = useDailyTip();
  return (
    <section className="theme-copper relative isolate flex h-full flex-col overflow-hidden rounded-xl p-6">
      <ShieldContour
        className="absolute inset-0 -z-10"
        background="copper"
        centerX={1.05}
        centerY={1.1}
        innerSize={110}
        spacing={40}
        rings={6}
        strokeWidth={1.2}
        opacityRange={[0.35, 0.1]}
      />
      <p className="type-overline">{tip?.content_kind === "quote" ? "Quote of the day" : tip ? "Tip of the day" : "Principle"}</p>
      {isLoading ? (
        <div className="mt-5 space-y-3" aria-hidden="true">
          <div className="h-6 w-3/4 rounded bg-muted" />
          <div className="h-4 w-full rounded bg-muted" />
        </div>
      ) : (
        <>
          <div className="mt-5">
            <h2 className="type-h2">{tip?.title ?? "Built for the prepared."}</h2>
            <p className="type-body-small mt-3 line-clamp-4 text-foreground-secondary">
              {tip?.body ?? "You cannot control what the market does. You can learn to understand it, plan your risk and make informed decisions."}
            </p>
          </div>
          {tip && (
            <Link to={tipHref(tip.id)} className={`type-label mt-auto inline-flex items-center gap-1.5 pt-5 ${stretchedLink}`}>
              Read more tips
              <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </Link>
          )}
        </>
      )}
    </section>
  );
};

const LatestAnalysis = () => {
  const { data, isLoading, isError, refetch } = useLatestAnalyses(6);
  return (
    <Panel title="Latest analysis" action={<ArrowLink to="/dashboard/trade-analysis">Browse</ArrowLink>} className="h-full overflow-hidden">
      {isLoading ? (
        <ListSkeleton className="px-5 pb-5" />
      ) : isError ? (
        <LoadError nested what="analysis" onRetry={() => refetch()} />
      ) : !data?.length ? (
        <EmptyState compact plain icon={LineChart} title="No analysis yet" description="New market analysis will appear here." />
      ) : (
        <ul className="divide-y divide-border border-t border-border">
          {data.slice(0, 4).map((item) => (
            <li key={item.id}>
              <Link to={analysisHref(item.id)} className={rowClass}>
                <span className="w-[76px] shrink-0 rounded-sm bg-surface-raised py-1 text-center text-xs font-bold">
                  {formatPair(item.trading_pair)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="type-label truncate">{analysisTitle(item)}</p>
                  <p className="type-body-small mt-0.5 truncate text-muted-foreground">
                    <span className="text-foreground-subtle">{formatDate(item.analysis_date, "d MMM")}</span>
                    {item.summary && ` · ${item.summary}`}
                  </p>
                </div>
                <span className="hidden sm:block">
                  <RiskTag level={item.risk_level} />
                </span>
                <ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0 text-foreground-subtle" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
};

const isUpcoming = (event: MemberEvent, now: Date) => {
  const end = event.end_date || event.start_date;
  if (!end) return true;
  const date = parseISO(end);
  return date >= now || isSameDay(date, now);
};

const UpcomingEvents = () => {
  const { data, isLoading, isError, refetch } = useEvents();
  const now = new Date();
  const upcoming = (data ?? []).filter((event) => isUpcoming(event, now)).slice(0, 3);
  return (
    <Panel title="Upcoming events" action={<ArrowLink to="/dashboard/events">All events</ArrowLink>} className="overflow-hidden">
      {isLoading ? (
        <ListSkeleton rows={2} className="px-5 pb-5" />
      ) : isError ? (
        <LoadError nested what="events" onRetry={() => refetch()} />
      ) : upcoming.length === 0 ? (
        <EmptyState compact plain icon={CalendarDays} title="Nothing scheduled" description="New events will appear here once they are announced." />
      ) : (
        <ul className="grid divide-y divide-border border-t border-border lg:grid-cols-3 lg:divide-x lg:divide-y-0">
          {upcoming.map((event) => (
            <li key={event.id}>
              <Link to={eventHref(event.id)} className={rowClass}>
                <span className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-md bg-surface-raised">
                  {event.start_date ? (
                    <>
                      <span className="text-[10px] font-bold uppercase leading-3 text-primary">{formatDate(event.start_date, "MMM")}</span>
                      <span className="text-lg font-bold leading-6 tabular-nums">{formatDate(event.start_date, "d")}</span>
                    </>
                  ) : (
                    <CalendarDays aria-label="Date to be announced" className="h-5 w-5 text-muted-foreground" />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="type-label truncate">{event.title}</p>
                  <p className="type-caption mt-1 truncate text-muted-foreground">
                    {[formatDate(event.start_date, "HH:mm") || "Date to be announced", event.location || event.type].join(" · ")}
                  </p>
                </div>
                <ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0 text-foreground-subtle" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
};

const Learning = () => (
  <Panel title="Learning" action={<ArrowLink to="/dashboard/course">All courses</ArrowLink>} className="h-full overflow-hidden">
    <ul className="flex flex-1 flex-col divide-y divide-border border-t border-border [&>li]:flex [&>li]:flex-1 [&>li>a]:flex-1">
      {courses.map((course, index) => (
        <li key={course.id}>
          <Link to={`/dashboard/course?course=${course.id}`} className={rowClass}>
            <PatternCover small seed={index === 0 ? 0 : 1} className="h-14 w-20 shrink-0 rounded-md" />
            <div className="min-w-0 flex-1">
              <p className="type-label truncate">{course.title}</p>
              <p className="type-caption mt-1 text-muted-foreground">
                {course.level} · {course.lessonsCount} lessons · {courseDuration(course)}
              </p>
            </div>
            <ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0 text-foreground-subtle" />
          </Link>
        </li>
      ))}
      <li>
        <Link to="/dashboard/one-on-one" className={rowClass}>
          <PatternCover small variant="copper" seed={2} className="h-14 w-20 shrink-0 rounded-md" />
          <div className="min-w-0 flex-1">
            <p className="type-label truncate">One-on-one mentorship</p>
            <p className="type-caption mt-1 text-muted-foreground">Five private sessions with a mentor</p>
          </div>
          <ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0 text-foreground-subtle" />
        </Link>
      </li>
    </ul>
  </Panel>
);

const shortcuts = [
  { to: "/dashboard/lot-size", icon: Calculator, label: "Size a position" },
  { to: "/dashboard/sentiment", icon: BarChart3, label: "Read sentiment" },
];

const Dashboard: React.FC = () => {
  const { session } = useSupabaseSession();
  const firstName = session?.user?.user_metadata?.first_name;
  const now = new Date();

  return (
    <DashboardLayout>
      <header className="mb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="type-overline text-primary">{format(now, "EEEE d MMMM")}</p>
          <h1 className="type-h2 mt-1.5 md:type-h1">
            {greeting(now.getHours())}
            {firstName ? `, ${firstName}` : ""}.
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          {shortcuts.map(({ to, icon: Icon, label }) => (
            <Button key={to} asChild variant="outline" className="border-border bg-card">
              <Link to={to}>
                <Icon aria-hidden="true" className="text-primary" />
                {label}
              </Link>
            </Button>
          ))}
        </div>
      </header>

      <div className="grid gap-5 xl:grid-cols-3">
        <Reveal className="min-w-0 xl:col-span-2">
          <SignalAccessPanel />
        </Reveal>
        <Reveal index={1}>
          <DailyTip />
        </Reveal>
        <Reveal index={2} className="min-w-0 xl:col-span-2">
          <LatestAnalysis />
        </Reveal>
        <Reveal index={3} className="min-w-0">
          <Learning />
        </Reveal>
        <Reveal index={4} className="min-w-0 xl:col-span-3">
          <UpcomingEvents />
        </Reveal>
      </div>

      <RiskNote variant="inline" className="mt-8" />
    </DashboardLayout>
  );
};

export default Dashboard;
