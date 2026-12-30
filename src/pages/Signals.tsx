import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Calculator, Clock, Signal as SignalIcon } from "lucide-react";
import { accessRemainingLabel, calendarDaysRemaining } from "@shared/utils/signal-payment";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import SlidingTabs from "@/components/dashboard/SlidingTabs";
import { Reveal } from "@/components/dashboard/motion";
import { GridSkeleton, LoadError, SearchField, Tag } from "@/components/dashboard/ui";
import SignalCard from "@/components/signals/SignalCard";
import SignalPaywall from "@/components/signals/SignalPaywall";
import PageHeader from "@/components/common/PageHeader";
import EmptyState from "@/components/common/EmptyState";
import RiskNote from "@/components/common/RiskNote";
import { Button } from "@/components/ui/button";
import { useSupabaseSession } from "@/components/auth/SupabaseSessionProvider";
import { useSignalAccess, useSignals } from "@/hooks/use-member-data";
import { formatDate } from "@/utils/dashboard";

type Filter = "all" | "active" | "past";

const normalize = (text: string) => text.toLowerCase().replace(/[\s/]/g, "");

const Signals: React.FC = () => {
  const { session } = useSupabaseSession();
  const [filter, setFilter] = useState<Filter>("all");
  const [search, setSearch] = useState("");

  const { data: access, isLoading: accessLoading, isError: accessError, refetch: refetchAccess } = useSignalAccess();
  const isPaidMember = access?.active ?? false;
  const daysLeft = access?.endDate ? calendarDaysRemaining(access.endDate) : null;

  const { data: signals, isLoading: signalsLoading, isError: signalsError, refetch: refetchSignals } = useSignals(isPaidMember);

  const all = signals ?? [];
  const activeCount = all.filter((signal) => signal.status === "active").length;
  const visible = all.filter((signal) => {
    const matchesFilter = filter === "all" || (filter === "active") === (signal.status === "active");
    const query = normalize(search);
    return matchesFilter && (!query || normalize(`${signal.trading_pair} ${signal.title ?? ""}`).includes(query));
  });

  return (
    <DashboardLayout>
      <PageHeader
        eyebrow="Markets"
        title="Signals"
        description={
          isPaidMember
            ? "Trade ideas with a defined entry, stop loss and targets. Check each one against your own plan."
            : "Trade ideas with a defined entry, stop loss and targets, available with a signal pass."
        }
        actions={
          isPaidMember && (
            <>
              {access?.endDate && (
                <Tag tone={daysLeft !== null && daysLeft <= 3 ? "warning" : "neutral"} icon={Clock} className="h-9 px-3">
                  Until {formatDate(access.endDate)} · {accessRemainingLabel(access.endDate)}
                </Tag>
              )}
              <Button asChild variant="outline" size="sm" className="border-border bg-card">
                <Link to="/dashboard/lot-size">
                  <Calculator aria-hidden="true" />
                  Size a position
                </Link>
              </Button>
            </>
          )
        }
      />

      {accessLoading || !session?.user?.id ? (
        <GridSkeleton />
      ) : accessError && !access ? (
        <LoadError what="your signal access" onRetry={() => refetchAccess()} />
      ) : !isPaidMember ? (
        <SignalPaywall onPaid={() => { refetchAccess(); }} />
      ) : signalsLoading ? (
        <GridSkeleton />
      ) : signalsError && !signals ? (
        <LoadError what="signals" onRetry={() => refetchSignals()} />
      ) : all.length === 0 ? (
        <EmptyState
          icon={SignalIcon}
          title="No signals yet"
          description="Signals appear here when they are published. Waiting for the right setup is part of the process."
          action={
            <Button asChild variant="outline">
              <Link to="/dashboard/trade-analysis">Browse analysis</Link>
            </Button>
          }
        />
      ) : (
        <>
          <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <SlidingTabs
              kind="filter"
              label="Filter signals"
              value={filter}
              onChange={setFilter}
              className="self-start"
              options={[
                { value: "all", label: "All", count: all.length },
                { value: "active", label: "Active", count: activeCount },
                { value: "past", label: "Past", count: all.length - activeCount },
              ]}
            />
            <SearchField value={search} onChange={setSearch} placeholder="Search by pair" className="sm:w-64" />
          </div>
          {visible.length === 0 ? (
            <EmptyState
              icon={SignalIcon}
              title="No signals match"
              description="Try another filter or search term."
              action={
                <Button variant="outline" onClick={() => { setFilter("all"); setSearch(""); }}>
                  Clear filters
                </Button>
              }
            />
          ) : (
            <div className="grid items-start gap-4 md:grid-cols-2 2xl:grid-cols-3">
              {visible.map((signal, index) => (
                <Reveal key={signal.id} index={index}>
                  <SignalCard signal={signal} />
                </Reveal>
              ))}
            </div>
          )}
        </>
      )}

      <RiskNote variant="inline" className="mt-8" />
    </DashboardLayout>
  );
};

export default Signals;
