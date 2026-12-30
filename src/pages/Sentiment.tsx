import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { BarChart3, Check, Minus, RefreshCw, TrendingDown, TrendingUp, type LucideIcon } from "lucide-react";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import { AnimatedBar, AnimatedNumber, Reveal } from "@/components/dashboard/motion";
import { GridSkeleton, LoadError, SearchField, Tag, type Tone } from "@/components/dashboard/ui";
import PageHeader from "@/components/common/PageHeader";
import EmptyState from "@/components/common/EmptyState";
import RiskNote from "@/components/common/RiskNote";
import { Button } from "@/components/ui/button";
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from "@/components/ui/select";
import { showSuccess, showError } from "@/utils/toast";
import { pluralize } from "@/utils/dashboard";
import { pressable } from "@/lib/animations";
import { cn } from "@/lib/utils";
import supabase from "@/integrations/supabase/client";
import { sentimentVotesQuery, type SentimentVoteRow } from "@/hooks/use-member-data";
import { queryClient } from "@/lib/query-client";
import { useSupabaseSession } from "@/components/auth/SupabaseSessionProvider";

type SentimentType = "bullish" | "bearish" | "neutral";
type CurrencyPair = "EUR/USD" | "GBP/USD" | "USD/JPY" | "AUD/USD" | "USD/CAD" | "EUR/GBP" | "XAU/USD";

interface PairStats {
  pair: CurrencyPair;
  bullish: number;
  bearish: number;
  neutral: number;
  total: number;
  userVote: SentimentType | null;
}

const CURRENCY_PAIRS: CurrencyPair[] = [
  "EUR/USD",
  "GBP/USD",
  "USD/JPY",
  "AUD/USD",
  "USD/CAD",
  "EUR/GBP",
  "XAU/USD",
];

const ORDER: SentimentType[] = ["bullish", "neutral", "bearish"];

const OPTIONS: Record<SentimentType, { label: string; icon: LucideIcon; tone: Tone; bar: string; text: string; chosen: string }> = {
  bullish: { label: "Bullish", icon: TrendingUp, tone: "gain", bar: "bg-gain", text: "text-gain", chosen: "border-gain bg-gain-muted" },
  neutral: { label: "Neutral", icon: Minus, tone: "neutral", bar: "bg-foreground-subtle", text: "text-foreground-subtle", chosen: "border-foreground-secondary bg-surface-raised" },
  bearish: { label: "Bearish", icon: TrendingDown, tone: "loss", bar: "bg-loss", text: "text-loss", chosen: "border-loss bg-loss-muted" },
};

const percent = (value: number) => `${Math.round(value)}%`;

const buildStats = (votes: SentimentVoteRow[], userId: string | undefined): PairStats[] =>
  CURRENCY_PAIRS.map((pair) => {
    const pairVotes = votes?.filter((v) => v.currency_pair === pair) || [];
    const bullishCount = pairVotes.filter((v) => v.sentiment === "bullish").length;
    const bearishCount = pairVotes.filter((v) => v.sentiment === "bearish").length;
    const neutralCount = pairVotes.filter((v) => v.sentiment === "neutral").length;
    const total = bullishCount + bearishCount + neutralCount;

    const userVoteData = userId
      ? (pairVotes.find((v) => v.user_id === userId)?.sentiment as SentimentType) || null
      : null;

    return {
      pair,
      bullish: bullishCount,
      bearish: bearishCount,
      neutral: neutralCount,
      total,
      userVote: userVoteData,
    };
  });

const Sentiment: React.FC = () => {
  const { session } = useSupabaseSession();
  const [allPairStats, setAllPairStats] = useState<PairStats[]>(() => {
    const cached = queryClient.getQueryData(sentimentVotesQuery.queryKey);
    return cached ? buildStats(cached, session?.user?.id) : [];
  });
  const [isLoading, setIsLoading] = useState(false);
  const [isPolling, setIsPolling] = useState(false);
  const [tableError, setTableError] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterPair, setFilterPair] = useState<"all" | CurrencyPair>("all");
  const [loadFailed, setLoadFailed] = useState(false);

  // Fetch all sentiment data
  const fetchAllSentimentData = async (force = true) => {
    try {
      let votes: SentimentVoteRow[] = [];
      let error: { message?: string } | null = null;
      try {
        votes = await queryClient.fetchQuery(force ? { ...sentimentVotesQuery, staleTime: 0 } : sentimentVotesQuery);
      } catch (e) {
        error = e as { message?: string };
      }

      if (error) {
        if (error.message?.includes("relation") && error.message?.includes("does not exist")) {
          console.error("Table 'sentiment_votes' does not exist. Please run the SQL migration.");
          setTableError(true);
          showError("Sentiment voting is unavailable right now. Please try again later.");
          return;
        }
        throw error;
      }

      setTableError(false);

      setAllPairStats(buildStats(votes, session?.user?.id));
      setLoadFailed(false);
    } catch (error: any) {
      setLoadFailed(true);
      console.error("Error fetching sentiment data:", error);
      showError("Failed to load sentiment data");
    }
  };

  // Initial load
  useEffect(() => {
    fetchAllSentimentData(false);
  }, [session?.user?.id]);

  // Polling mechanism - refresh every 10 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      if (document.hidden) return;
      setIsPolling(true);
      fetchAllSentimentData().finally(() => {
        setIsPolling(false);
      });
    }, 10000);

    return () => clearInterval(interval);
  }, [session?.user?.id]);

  // Submit vote
  const handleVote = async (pair: CurrencyPair, sentiment: SentimentType) => {
    if (!session?.user?.id) {
      showError("Please sign in to vote");
      return;
    }

    setIsLoading(true);
    try {
      const { data: existingVote } = await supabase
        .from("sentiment_votes")
        .select("id")
        .eq("user_id", session.user.id)
        .eq("currency_pair", pair)
        .single();

      if (existingVote) {
        const { error } = await supabase
          .from("sentiment_votes")
          .update({ sentiment })
          .eq("id", existingVote.id);

        if (error) throw error;
        showSuccess("Vote updated");
      } else {
        const { error } = await supabase.from("sentiment_votes").insert({
          user_id: session.user.id,
          currency_pair: pair,
          sentiment,
        });

        if (error) throw error;
        showSuccess("Vote added");
      }

      await fetchAllSentimentData();
    } catch (error: any) {
      console.error("Error submitting vote:", error);
      if (error.message?.includes("relation") && error.message?.includes("does not exist")) {
        setTableError(true);
        showError("Sentiment voting is unavailable right now. Please try again later.");
      } else {
        showError(error.message || "Failed to submit vote");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const getPercentage = (count: number, total: number) => {
    if (total === 0) return 0;
    return Math.round((count / total) * 100);
  };

  const getDominantSentiment = (stats: PairStats): SentimentType | null => {
    if (stats.total === 0) return null;
    if (stats.bullish > stats.bearish && stats.bullish > stats.neutral) return "bullish";
    if (stats.bearish > stats.bullish && stats.bearish > stats.neutral) return "bearish";
    if (stats.neutral > stats.bullish && stats.neutral > stats.bearish) return "neutral";
    return null;
  };

  // Calculate summary stats
  const totalVotes = allPairStats.reduce((sum, s) => sum + s.total, 0);
  const userVotes = allPairStats.filter((s) => s.userVote !== null).length;
  const activePolls = allPairStats.filter((s) => s.total > 0).length;

  // Filter pairs
  const filteredPairs = allPairStats.filter((stats) => {
    const matchesSearch = stats.pair.replace("/", "").toLowerCase().includes(searchQuery.trim().replace("/", "").toLowerCase());
    const matchesFilter = filterPair === "all" || stats.pair === filterPair;
    return matchesSearch && matchesFilter;
  });

  const refresh = () => {
    setIsPolling(true);
    fetchAllSentimentData().finally(() => setIsPolling(false));
  };

  return (
    <DashboardLayout>
      <PageHeader
        eyebrow="Markets"
        title="Sentiment"
        description="Share your outlook on each pair and see how other members read the market."
        actions={
          <Button variant="outline" size="sm" onClick={refresh} disabled={isPolling} className="border-border bg-card">
            <RefreshCw aria-hidden="true" className={cn(isPolling && "animate-spin")} />
            Refresh
          </Button>
        }
      />

      {tableError || (loadFailed && allPairStats.length === 0) ? (
        <LoadError what="sentiment" onRetry={refresh} />
      ) : allPairStats.length === 0 ? (
        <GridSkeleton count={6} />
      ) : (
        <>
          <dl className="mb-6 grid grid-cols-3 divide-x divide-border rounded-xl border border-border bg-card">
            {[
              { label: "Pairs with votes", value: activePolls },
              { label: "Total votes", value: totalVotes },
              { label: "Your votes", value: userVotes },
            ].map((stat) => (
              <div key={stat.label} className="flex flex-col-reverse justify-end gap-1 p-4 sm:px-6 sm:py-5">
                <dt className="type-caption text-muted-foreground sm:text-sm">{stat.label}</dt>
                <dd className="text-2xl font-bold sm:text-3xl">
                  <AnimatedNumber value={stat.value} />
                </dd>
              </div>
            ))}
          </dl>

          <div className="mb-5 flex flex-col gap-3 sm:flex-row">
            <SearchField value={searchQuery} onChange={setSearchQuery} placeholder="Search pairs" className="sm:w-64" />
            <Select value={filterPair} onValueChange={(v) => setFilterPair(v as typeof filterPair)}>
              <SelectTrigger aria-label="Filter by pair" className="border-border bg-card sm:w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All pairs</SelectItem>
                {CURRENCY_PAIRS.map((pair) => (
                  <SelectItem key={pair} value={pair}>
                    {pair}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {filteredPairs.length === 0 ? (
            <EmptyState
              icon={BarChart3}
              title="No pairs match"
              description="Try another search or show all pairs."
              action={
                <Button variant="outline" onClick={() => { setSearchQuery(""); setFilterPair("all"); }}>
                  Clear filters
                </Button>
              }
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {filteredPairs.map((stats, index) => {
                const dominant = getDominantSentiment(stats);
                const share = (key: SentimentType) => (stats.total ? (stats[key] / stats.total) * 100 : 0);
                return (
                  <Reveal key={stats.pair} index={index} className="h-full">
                    <article className="flex h-full flex-col rounded-xl border border-border bg-card p-5">
                      <div className="flex items-center justify-between gap-3">
                        <h2 className="type-h3">{stats.pair}</h2>
                        {dominant ? (
                          <Tag tone={OPTIONS[dominant].tone} icon={OPTIONS[dominant].icon}>Leaning {dominant}</Tag>
                        ) : stats.total > 0 ? (
                          <Tag>Split view</Tag>
                        ) : (
                          <Tag>No votes yet</Tag>
                        )}
                      </div>
                      <p className="type-caption mt-1 tabular-nums text-muted-foreground">{pluralize(stats.total, "vote")}</p>

                      <AnimatedBar
                        className="mt-5 h-2.5 gap-0.5"
                        segments={ORDER.filter((key) => stats[key] > 0).map((key) => ({ key, value: share(key), className: OPTIONS[key].bar }))}
                      />

                      <div role="group" aria-label={`Your outlook for ${stats.pair}`} className="mt-4 grid grid-cols-3 gap-2">
                        {ORDER.map((key) => {
                          const option = OPTIONS[key];
                          const Icon = option.icon;
                          const chosen = stats.userVote === key;
                          return (
                            <motion.button
                              key={key}
                              type="button"
                              {...pressable}
                              disabled={isLoading}
                              aria-pressed={chosen}
                              aria-label={`Vote ${key}, currently ${getPercentage(stats[key], stats.total)}%`}
                              onClick={() => !chosen && handleVote(stats.pair, key)}
                              className={cn(
                                "flex flex-col items-center gap-1 rounded-lg border px-1 py-2.5 transition-colors disabled:opacity-60",
                                chosen ? option.chosen : "border-border hover:border-border-strong hover:bg-surface-raised",
                              )}
                            >
                              <AnimatedNumber
                                value={getPercentage(stats[key], stats.total)}
                                format={percent}
                                className="text-lg font-bold leading-6"
                              />
                              <span className="type-caption flex items-center gap-1 text-foreground-secondary">
                                {chosen ? <Check aria-hidden="true" className="h-3.5 w-3.5" /> : <Icon aria-hidden="true" className={cn("h-3.5 w-3.5", option.text)} />}
                                {option.label}
                              </span>
                            </motion.button>
                          );
                        })}
                      </div>
                      <p className="type-caption mt-3 text-foreground-subtle">
                        {stats.userVote ? `You voted ${stats.userVote}. Select another option to change it.` : "Select an option to add your vote."}
                      </p>
                    </article>
                  </Reveal>
                );
              })}
            </div>
          )}
        </>
      )}

      <RiskNote variant="inline" className="mt-8" title="Keep in mind">
        Sentiment reflects members' opinions. It is one input among many and does not predict where price will go.
      </RiskNote>
    </DashboardLayout>
  );
};

export default Sentiment;
