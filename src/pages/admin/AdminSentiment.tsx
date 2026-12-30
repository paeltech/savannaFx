import React, { useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { queryOptions, useQuery } from "@tanstack/react-query";
import { queryClient as cache } from "@/lib/query-client";
import { useReducedMotion } from "framer-motion";
import { BarChart3 } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Colors, withAlpha } from "@shared/constants/colors";
import supabase from "@/integrations/supabase/client";
import { AnimatedBar, AnimatedNumber } from "@/components/dashboard/motion";
import { GridSkeleton, Panel } from "@/components/dashboard/ui";
import { AdminPage, ListState, StatStrip } from "@/components/admin/ui";
import { pluralize } from "@/utils/dashboard";

const sides = [
  { key: "bullish", label: "Bullish", bar: "bg-gain", text: "text-gain" },
  { key: "neutral", label: "Neutral", bar: "bg-foreground-subtle", text: "text-foreground-secondary" },
  { key: "bearish", label: "Bearish", bar: "bg-loss", text: "text-loss" },
] as const;

interface SentimentVote {
  id: string;
  user_id: string;
  currency_pair: string;
  sentiment: "bullish" | "bearish" | "neutral";
  created_at: string;
}

const CURRENCY_PAIRS = [
  "EUR/USD",
  "GBP/USD",
  "USD/JPY",
  "AUD/USD",
  "USD/CAD",
  "EUR/GBP",
  "XAU/USD",
];

const COLORS = {
  bullish: Colors.gain,
  bearish: Colors.loss,
  neutral: Colors.foregroundSubtle,
};

const tooltipStyle = {
  backgroundColor: Colors.surfaceRaised,
  border: `1px solid ${Colors.border}`,
  borderRadius: 8,
  color: Colors.foreground,
};

const adminSentimentVotesQuery = queryOptions<SentimentVote[]>({
  queryKey: ["admin-sentiment-votes"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("sentiment_votes")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) throw error;
    return data || [];
  },
});

/** Starts loading this page's data before it opens. */
export const prefetch = () => {
  cache.prefetchQuery(adminSentimentVotesQuery);
};

const AdminSentiment: React.FC = () => {
  const [params] = useSearchParams();
  const linkedPair = params.get("pair");
  const { data: votes, isLoading, isError, refetch } = useQuery(adminSentimentVotesQuery);

  const sentimentData = React.useMemo(() => {
    if (!votes) return [];

    return CURRENCY_PAIRS.map((pair) => {
      const pairVotes = votes.filter((v) => v.currency_pair === pair);
      const bullish = pairVotes.filter((v) => v.sentiment === "bullish").length;
      const bearish = pairVotes.filter((v) => v.sentiment === "bearish").length;
      const neutral = pairVotes.filter((v) => v.sentiment === "neutral").length;
      const total = pairVotes.length;

      return {
        pair,
        bullish,
        bearish,
        neutral,
        total,
        bullishPercent: total > 0 ? ((bullish / total) * 100).toFixed(1) : "0",
        bearishPercent: total > 0 ? ((bearish / total) * 100).toFixed(1) : "0",
        neutralPercent: total > 0 ? ((neutral / total) * 100).toFixed(1) : "0",
      };
    });
  }, [votes]);

  const overallStats = React.useMemo(() => {
    if (!votes) return { total: 0, bullish: 0, bearish: 0, neutral: 0 };
    return {
      total: votes.length,
      bullish: votes.filter((v) => v.sentiment === "bullish").length,
      bearish: votes.filter((v) => v.sentiment === "bearish").length,
      neutral: votes.filter((v) => v.sentiment === "neutral").length,
    };
  }, [votes]);

  const hasVotes = overallStats.total > 0;
  useEffect(() => {
    if (linkedPair && hasVotes) document.getElementById(`pair-${linkedPair}`)?.scrollIntoView({ block: "center" });
  }, [linkedPair, hasVotes]);

  const reduceMotion = useReducedMotion();
  const share = (count: number) => (overallStats.total ? (count / overallStats.total) * 100 : 0);
  const chartData = sentimentData.map((item) => ({ pair: item.pair, Bullish: item.bullish, Neutral: item.neutral, Bearish: item.bearish }));
  const pieData = sides.map((side) => ({ name: side.label, value: overallStats[side.key], color: COLORS[side.key] }));
  const tooltip = (
    <Tooltip contentStyle={tooltipStyle} itemStyle={{ color: Colors.foreground }} cursor={{ fill: withAlpha(Colors.foreground, 0.05) }} />
  );

  return (
    <AdminPage title="Sentiment" description="How members have voted on each market.">
      <StatStrip
        loading={isLoading}
        stats={[
          { label: "Total votes", value: overallStats.total, detail: `Across ${CURRENCY_PAIRS.length} markets` },
          ...sides.map((side) => ({
            label: side.label,
            value: overallStats[side.key],
            swatch: side.bar,
            detail: overallStats.total ? `${share(overallStats[side.key]).toFixed(1)}% of votes` : "No votes yet",
          })),
        ]}
      />

      <ListState
        what="sentiment"
        loading={isLoading}
        failed={isError}
        onRetry={() => refetch()}
        count={overallStats.total}
        skeleton={<GridSkeleton count={2} className="xl:grid-cols-2" />}
        empty={{ icon: BarChart3, title: "No votes yet", description: "Once members share their view on a market, the balance of opinion will build up here." }}
      >
        <div className="grid gap-5 xl:grid-cols-3">
          <Panel
            title="Votes by market"
            className="min-w-0 xl:col-span-2"
            action={
              <ul className="type-caption hidden gap-4 text-muted-foreground sm:flex">
                {sides.map((side) => (
                  <li key={side.key} className="flex items-center gap-1.5">
                    <span aria-hidden="true" className={`h-2 w-2 rounded-full ${side.bar}`} />
                    {side.label}
                  </li>
                ))}
              </ul>
            }
          >
            <div className="h-[320px] px-2 pb-3 pr-5" role="img" aria-label="Stacked bar chart of votes by market. Figures are listed below.">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} layout="vertical" barSize={14}>
                  <CartesianGrid horizontal={false} stroke={Colors.border} />
                  <XAxis type="number" allowDecimals={false} stroke={Colors.foregroundSubtle} tickLine={false} axisLine={false} fontSize={12} />
                  <YAxis type="category" dataKey="pair" width={76} stroke={Colors.foregroundSecondary} tickLine={false} axisLine={false} fontSize={12} />
                  {tooltip}
                  {sides.map((side, index) => (
                    <Bar
                      key={side.key}
                      dataKey={side.label}
                      stackId="votes"
                      fill={COLORS[side.key]}
                      radius={index === 2 ? [0, 4, 4, 0] : 0}
                      isAnimationActive={!reduceMotion}
                    />
                  ))}
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Panel>

          <Panel title="Overall balance" className="min-w-0">
            <div className="relative mx-auto h-[220px] w-full max-w-[260px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    dataKey="value"
                    innerRadius={72}
                    outerRadius={96}
                    startAngle={90}
                    endAngle={-270}
                    stroke={Colors.card}
                    strokeWidth={3}
                    isAnimationActive={!reduceMotion}
                  >
                    {pieData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  {tooltip}
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <AnimatedNumber value={overallStats.total} className="type-numeric-large" />
                <span className="type-caption text-muted-foreground">votes</span>
              </div>
            </div>
            <dl className="mt-auto space-y-2 px-5 pb-5 pt-3">
              {sides.map((side) => (
                <div key={side.key} className="type-body-small flex items-center gap-2">
                  <span aria-hidden="true" className={`h-2 w-2 rounded-full ${side.bar}`} />
                  <dt className="flex-1 text-foreground-secondary">{side.label}</dt>
                  <dd className="tabular-nums">{Math.round(share(overallStats[side.key]))}%</dd>
                </div>
              ))}
            </dl>
          </Panel>

          <Panel title="Breakdown" className="min-w-0 overflow-hidden xl:col-span-3">
            <ul className="divide-y divide-border border-t border-border">
              {sentimentData.map((item) => {
                const percent = { bullish: item.bullishPercent, neutral: item.neutralPercent, bearish: item.bearishPercent };
                return (
                  <li
                    key={item.pair}
                    id={`pair-${item.pair}`}
                    aria-current={item.pair === linkedPair ? "true" : undefined}
                    className={`grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-3 px-5 py-4 lg:grid-cols-[120px_1fr_340px] ${item.pair === linkedPair ? "bg-primary-muted" : ""}`}
                  >
                    <div className="flex items-baseline justify-between gap-3 max-lg:col-span-2 lg:block">
                      <h3 className="type-label">{item.pair}</h3>
                      <p className="type-caption text-muted-foreground">{item.total ? pluralize(item.total, "vote") : "No votes"}</p>
                    </div>
                    <AnimatedBar
                      className="max-lg:col-span-2"
                      segments={sides.map((side) => ({ key: side.key, className: side.bar, value: Number(percent[side.key]) }))}
                    />
                    {item.total > 0 ? (
                      <dl className="grid grid-cols-3 gap-3 max-lg:col-span-2 lg:text-right">
                        {sides.map((side) => (
                          <div key={side.key}>
                            <dt className="type-caption text-foreground-subtle">{side.label}</dt>
                            <dd className={`type-body-small tabular-nums ${side.text}`}>
                              {percent[side.key]}% <span className="text-foreground-subtle">({item[side.key]})</span>
                            </dd>
                          </div>
                        ))}
                      </dl>
                    ) : (
                      <p className="type-caption hidden text-right text-foreground-subtle lg:block">Waiting for the first vote</p>
                    )}
                  </li>
                );
              })}
            </ul>
          </Panel>
        </div>
      </ListState>
    </AdminPage>
  );
};

export default AdminSentiment;
