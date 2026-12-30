import React, { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Calculator, Clock, ShieldCheck, Signal as SignalIcon } from "lucide-react";
import { accessRemainingLabel, calendarDaysRemaining } from "@shared/utils/signal-payment";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import SlidingTabs from "@/components/dashboard/SlidingTabs";
import { Reveal } from "@/components/dashboard/motion";
import { DetailCard, DetailState } from "@/components/dashboard/detail";
import { ArrowLink, GridSkeleton, LoadError, SearchField, Tag } from "@/components/dashboard/ui";
import SignalCard from "@/components/signals/SignalCard";
import SignalDetail, { SignalTags } from "@/components/signals/SignalDetail";
import SignalPaywall from "@/components/signals/SignalPaywall";
import PageHeader from "@/components/common/PageHeader";
import EmptyState from "@/components/common/EmptyState";
import RiskNote from "@/components/common/RiskNote";
import { Button } from "@/components/ui/button";
import { useSupabaseSession } from "@/components/auth/SupabaseSessionProvider";
import { useSignalAccess, useSignals } from "@/hooks/use-member-data";
import { useAdmin } from "@/hooks/use-admin";
import { adminLinks } from "@/utils/admin";
import { formatDate, formatPair } from "@/utils/dashboard";

type Filter = "all" | "active" | "past";

const normalize = (text: string) => text.toLowerCase().replace(/[\s/]/g, "");

const BACK = { to: "/dashboard/signals", label: "All signals" };

const Signals: React.FC = () => {
  const { signalId } = useParams<{ signalId: string }>();
  const { isAdmin } = useAdmin();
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

  const paywall = (
    <>
      {isAdmin && (
        <div className="mb-5 flex flex-col gap-3 rounded-xl border border-border bg-card px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="type-body-small flex items-start gap-2.5 text-foreground-secondary">
            <ShieldCheck aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            This is what members without a pass see.
          </p>
          <ArrowLink to={signalId ? adminLinks.signal(signalId) : "/admin/signals"}>
            {signalId ? "Open this signal in admin" : "Open signals in admin"}
          </ArrowLink>
        </div>
      )}
      <SignalPaywall onPaid={() => { refetchAccess(); }} />
    </>
  );

  if (signalId) {
    const signal = isPaidMember ? all.find((item) => item.id === signalId) : undefined;
    const locked = !!access && !isPaidMember;
    return (
      <DashboardLayout>
        <PageHeader
          back={BACK}
          title={signal ? formatPair(signal.trading_pair) : "Signals"}
          description={signal ? signal.title : locked ? "This signal is available with a signal pass." : undefined}
        >
          {signal && <SignalTags signal={signal} />}
        </PageHeader>
        {locked ? (
          paywall
        ) : (
          <DetailState
            what="signal"
            icon={SignalIcon}
            back={BACK}
            loading={accessLoading || !session?.user?.id || (isPaidMember && signalsLoading)}
            failed={accessError || signalsError}
            onRetry={() => (access ? refetchSignals() : refetchAccess())}
            record={signal}
          >
            {(record) => (
              <SignalDetail
                key={record.id}
                signal={record}
                aside={
                  <DetailCard title="Before you trade">
                    <p className="type-body-small mb-4 text-muted-foreground">
                      Work out a position size that fits the risk you are willing to take.
                    </p>
                    <ArrowLink to="/dashboard/lot-size">Size a position</ArrowLink>
                  </DetailCard>
                }
              />
            )}
          </DetailState>
        )}
        <RiskNote variant="inline" className="mt-8" />
      </DashboardLayout>
    );
  }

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
        paywall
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
            <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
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
