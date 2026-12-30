import React, { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Lightbulb, Quote } from "lucide-react";
import { pickDailyTip, type TradingTipRow } from "@shared/utils/trading-tips";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import SlidingTabs from "@/components/dashboard/SlidingTabs";
import { Reveal } from "@/components/dashboard/motion";
import { GridSkeleton, LoadError, SearchField, Tag } from "@/components/dashboard/ui";
import PageHeader from "@/components/common/PageHeader";
import EmptyState from "@/components/common/EmptyState";
import { Button } from "@/components/ui/button";
import { useTips } from "@/hooks/use-member-data";
import { cn } from "@/lib/utils";

type Kind = "all" | TradingTipRow["content_kind"];

const Tips: React.FC = () => {
  const [params] = useSearchParams();
  const [kind, setKind] = useState<Kind>("all");
  const [search, setSearch] = useState("");
  const { data, isLoading, isError, refetch } = useTips();

  const tips = data ?? [];
  const today = pickDailyTip(tips);
  const linked = tips.find((tip) => tip.id === params.get("tip"));
  const featured = linked ?? today;
  const query = search.trim().toLowerCase();
  const filtering = kind !== "all" || !!query;
  const visible = tips.filter(
    (tip) =>
      (filtering ? kind === "all" || tip.content_kind === kind : tip.id !== featured?.id) &&
      (!query || `${tip.title} ${tip.body}`.toLowerCase().includes(query)),
  );

  return (
    <DashboardLayout>
      <PageHeader
        back={{ to: "/dashboard", label: "Overview" }}
        title="Tips & quotes"
        description="Short reminders to keep your process steady."
      />

      {isLoading ? (
        <GridSkeleton />
      ) : isError && !data ? (
        <LoadError what="tips" onRetry={() => refetch()} />
      ) : !featured ? (
        <EmptyState icon={Lightbulb} title="No tips yet" description="Trading tips and quotes will appear here." />
      ) : (
        <>
          <section aria-label="Featured" className="theme-copper mb-8 rounded-xl p-6 sm:p-8">
            <p className="type-overline">
              {featured.id === today?.id
                ? featured.content_kind === "quote" ? "Quote of the day" : "Tip of the day"
                : featured.content_kind === "quote" ? "Quote" : "Tip"}
            </p>
            <h2 className="type-h2 mt-4 break-words">{featured.title}</h2>
            <p className="type-body mt-3 max-w-prose whitespace-pre-line break-words text-foreground-secondary">{featured.body}</p>
          </section>

          <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <SlidingTabs
              kind="filter"
              label="Filter tips"
              value={kind}
              onChange={setKind}
              className="self-start"
              options={[
                { value: "all", label: "All" },
                { value: "tip", label: "Tips" },
                { value: "quote", label: "Quotes" },
              ]}
            />
            <SearchField value={search} onChange={setSearch} placeholder="Search tips" className="sm:w-64" />
          </div>

          {visible.length > 0 ? (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {visible.map((tip, index) => {
                const isQuote = tip.content_kind === "quote";
                return (
                  <Reveal key={tip.id} index={index}>
                    <article className="h-full rounded-xl border border-border bg-card p-5">
                      <Tag tone={isQuote ? "info" : "brand"} icon={isQuote ? Quote : Lightbulb}>{isQuote ? "Quote" : "Tip"}</Tag>
                      <h2 className="type-h4 mt-4 break-words">{tip.title}</h2>
                      <p className={cn("type-body-small mt-2 whitespace-pre-line break-words text-foreground-secondary", isQuote && "border-l-2 border-border-strong pl-3")}>
                        {tip.body}
                      </p>
                    </article>
                  </Reveal>
                );
              })}
            </div>
          ) : (
            filtering && (
              <EmptyState
                icon={Lightbulb}
                title="No tips match"
                description="Try another search or filter."
                action={<Button variant="outline" onClick={() => { setKind("all"); setSearch(""); }}>Clear filters</Button>}
              />
            )
          )}
        </>
      )}
    </DashboardLayout>
  );
};

export default Tips;
