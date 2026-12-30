"use client";

import React, { useState } from "react";
import DashboardLayout from "../../components/dashboard/DashboardLayout.tsx";
import { CardContent } from "@/components/ui/card";
import SavannaCard from "@/components/dashboard/SavannaCard";
import { BarChart3, TrendingUp, TrendingDown, Minus } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import supabase from "@/integrations/supabase/client";
import { PageTransition } from "@/lib/animations";
import { Colors, withAlpha } from "@shared/constants/colors";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";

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

const AdminSentiment: React.FC = () => {
  const { data: votes, isLoading } = useQuery<SentimentVote[]>({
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

  const chartData = sentimentData.map((item) => ({
    pair: item.pair,
    Bullish: item.bullish,
    Bearish: item.bearish,
    Neutral: item.neutral,
  }));

  const pieData = [
    { name: "Bullish", value: overallStats.bullish, color: COLORS.bullish },
    { name: "Bearish", value: overallStats.bearish, color: COLORS.bearish },
    { name: "Neutral", value: overallStats.neutral, color: COLORS.neutral },
  ];

  return (
    <PageTransition>
      <DashboardLayout>
        <SavannaCard className="mb-6">
          <CardContent className="p-6">
            <div className="flex items-center gap-3 mb-4">
              <BarChart3 className="text-primary" size={24} />
              <div>
                <h1 className="type-h2 text-foreground">Sentiment Analytics</h1>
                <p className="text-muted-foreground text-sm mt-1">
                  View community sentiment voting data and analytics
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <SavannaCard>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-muted-foreground text-sm mb-1">Total Votes</p>
                      <p className="text-2xl font-semibold text-foreground">{overallStats.total}</p>
                    </div>
                    <BarChart3 className="text-primary" size={32} />
                  </div>
                </CardContent>
              </SavannaCard>
              <SavannaCard>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-muted-foreground text-sm mb-1">Bullish</p>
                      <p className="text-2xl font-semibold text-gain">{overallStats.bullish}</p>
                    </div>
                    <TrendingUp className="text-gain" size={32} />
                  </div>
                </CardContent>
              </SavannaCard>
              <SavannaCard>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-muted-foreground text-sm mb-1">Bearish</p>
                      <p className="text-2xl font-semibold text-loss">{overallStats.bearish}</p>
                    </div>
                    <TrendingDown className="text-loss" size={32} />
                  </div>
                </CardContent>
              </SavannaCard>
              <SavannaCard>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-muted-foreground text-sm mb-1">Neutral</p>
                      <p className="text-2xl font-semibold text-foreground-subtle">{overallStats.neutral}</p>
                    </div>
                    <Minus className="text-foreground-subtle" size={32} />
                  </div>
                </CardContent>
              </SavannaCard>
            </div>
          </CardContent>
        </SavannaCard>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          <SavannaCard>
            <CardContent className="p-6">
              <h2 className="text-foreground font-semibold mb-4">Sentiment by Currency Pair</h2>
              {isLoading ? (
                <div className="h-[400px] flex items-center justify-center text-muted-foreground">
                  Loading...
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={400}>
                  <BarChart data={chartData}>
                    <CartesianGrid vertical={false} stroke={Colors.border} />
                    <XAxis dataKey="pair" stroke={Colors.mutedForeground} tickLine={false} axisLine={{ stroke: Colors.border }} fontSize={12} />
                    <YAxis stroke={Colors.mutedForeground} tickLine={false} axisLine={{ stroke: Colors.border }} fontSize={12} />
                    <Tooltip contentStyle={tooltipStyle} itemStyle={{ color: Colors.foreground }} cursor={{ fill: withAlpha(Colors.foreground, 0.05) }} />
                    <Legend />
                    <Bar dataKey="Bullish" fill={COLORS.bullish} radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Bearish" fill={COLORS.bearish} radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Neutral" fill={COLORS.neutral} radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </SavannaCard>

          <SavannaCard>
            <CardContent className="p-6">
              <h2 className="text-foreground font-semibold mb-4">Overall Sentiment Distribution</h2>
              {isLoading ? (
                <div className="h-[400px] flex items-center justify-center text-muted-foreground">
                  Loading...
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={400}>
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                      outerRadius={120}
                      fill={Colors.primary}
                      stroke={Colors.card}
                      strokeWidth={2}
                      dataKey="value"
                    >
                      {pieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={tooltipStyle} itemStyle={{ color: Colors.foreground }} cursor={{ fill: withAlpha(Colors.foreground, 0.05) }} />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </SavannaCard>
        </div>

        <SavannaCard>
          <CardContent className="p-6">
            <h2 className="text-foreground font-semibold mb-4">Detailed Sentiment Breakdown</h2>
            {isLoading ? (
              <div className="text-center py-8 text-muted-foreground">Loading...</div>
            ) : (
              <div className="space-y-4">
                {sentimentData.map((item) => (
                  <div
                    key={item.pair}
                    className="bg-background p-4 rounded-lg border border-border"
                  >
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-foreground font-medium">{item.pair}</h3>
                      <span className="text-muted-foreground text-sm">{item.total} votes</span>
                    </div>
                    <div className="space-y-2">
                      <div className="flex items-center gap-3">
                        <div className="flex-1">
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-gain text-sm">Bullish</span>
                            <span className="text-foreground text-sm">{item.bullishPercent}%</span>
                          </div>
                          <div className="w-full bg-muted rounded-full h-2">
                            <div
                              className="bg-gain h-2 rounded-full"
                              style={{ width: `${item.bullishPercent}%` }}
                            />
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="flex-1">
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-loss text-sm">Bearish</span>
                            <span className="text-foreground text-sm">{item.bearishPercent}%</span>
                          </div>
                          <div className="w-full bg-muted rounded-full h-2">
                            <div
                              className="bg-loss h-2 rounded-full"
                              style={{ width: `${item.bearishPercent}%` }}
                            />
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="flex-1">
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-foreground-subtle text-sm">Neutral</span>
                            <span className="text-foreground text-sm">{item.neutralPercent}%</span>
                          </div>
                          <div className="w-full bg-muted rounded-full h-2">
                            <div
                              className="bg-foreground-subtle h-2 rounded-full"
                              style={{ width: `${item.neutralPercent}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </SavannaCard>
      </DashboardLayout>
    </PageTransition>
  );
};

export default AdminSentiment;
