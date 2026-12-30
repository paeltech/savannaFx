"use client";

import React from "react";
import DashboardLayout from "../components/dashboard/DashboardLayout.tsx";
import { CardContent } from "@/components/ui/card";
import SavannaCard from "@/components/dashboard/SavannaCard";
import {
  TrendingUp,
  SignalHigh,
  TrendingDown,
  Calendar,
  Clock,
  ArrowUp,
  ArrowDown,
  DollarSign,
  Target,
  X,
  CheckCircle2,
  BarChart3,
} from "lucide-react";
import { PageTransition, ScrollReveal } from "@/lib/animations";
import { motion } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import supabase from "@/integrations/supabase/client";
import { useSupabaseSession } from "@/components/auth/SupabaseSessionProvider";
import { format } from "date-fns";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import SignalPaywall from "@/components/signals/SignalPaywall";
import { fetchSignalAccessDetails, accessRemainingLabel, calendarDaysRemaining } from "@shared/utils/signal-payment";

interface Signal {
  id: string;
  trading_pair: string;
  signal_type: "buy" | "sell";
  entry_price: number;
  stop_loss: number;
  take_profit_1: number | null;
  take_profit_2: number | null;
  take_profit_3: number | null;
  title: string;
  analysis: string | null;
  confidence_level: "low" | "medium" | "high" | null;
  status: "active" | "closed" | "cancelled" | "inactive";
  created_at: string;
  updated_at: string;
}

const Signals: React.FC = () => {
  const { session } = useSupabaseSession();

  const { data: access, isLoading: accessLoading, refetch: refetchAccess } = useQuery({
    queryKey: ["signal-access-details", session?.user?.id],
    enabled: !!session?.user?.id,
    queryFn: () => fetchSignalAccessDetails(supabase, session!.user.id),
  });
  const isPaidMember = access?.active ?? false;
  const daysLeft = access?.endDate ? calendarDaysRemaining(access.endDate) : null;

  const { data: signals, isLoading: signalsLoading } = useQuery<Signal[]>({
    queryKey: ["signals", session?.user?.id, isPaidMember],
    enabled: !!isPaidMember,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("signals")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data || [];
    },
  });


  const getStatusBadge = (status: string) => {
    const variants: Record<string, { label: string; className: string; icon: React.ReactNode }> = {
      active: { 
        label: "Active", 
        className: "bg-gain/90 hover:bg-gain/90 text-gain-foreground border-gain/50 shadow-sm",
        icon: <CheckCircle2 className="h-3 w-3 mr-1" />
      },
      closed: { 
        label: "Closed", 
        className: "bg-info/90 hover:bg-info/90 text-info-foreground border-info/50 shadow-sm",
        icon: <Clock className="h-3 w-3 mr-1" />
      },
      cancelled: { 
        label: "Cancelled", 
        className: "bg-muted/90 hover:bg-muted text-foreground border-border-strong/50 shadow-sm",
        icon: <X className="h-3 w-3 mr-1" />
      },
      inactive: {
        label: "Inactive",
        className: "bg-muted/90 hover:bg-muted text-foreground border-border-strong/50 shadow-sm",
        icon: <Clock className="h-3 w-3 mr-1" />
      },
    };
    const variant = variants[status] || variants.active;
    return (
      <Badge className={`${variant.className} font-semibold px-2.5 py-1 border flex items-center w-fit`}>
        {variant.icon}
        {variant.label}
      </Badge>
    );
  };

  const getConfidenceBadge = (level: string | null) => {
    if (!level) return null;
    const variants: Record<string, { label: string; className: string; icon: React.ReactNode }> = {
      high: { 
        label: "High", 
        className: "bg-gain/90 hover:bg-gain/90 text-gain-foreground border-gain/50 shadow-sm",
        icon: <TrendingUp className="h-3 w-3 mr-1" />
      },
      medium: { 
        label: "Medium", 
        className: "bg-warning/90 hover:bg-warning/90 text-warning-foreground border-warning/50 shadow-sm",
        icon: <BarChart3 className="h-3 w-3 mr-1" />
      },
      low: { 
        label: "Low", 
        className: "bg-muted/90 hover:bg-muted text-foreground border-border-strong/50 shadow-sm",
        icon: <TrendingDown className="h-3 w-3 mr-1" />
      },
    };
    const variant = variants[level] || variants.medium;
    return (
      <Badge className={`${variant.className} font-semibold px-2.5 py-1 border flex items-center w-fit`}>
        {variant.icon}
        {variant.label}
      </Badge>
    );
  };

  return (
    <PageTransition>
      <DashboardLayout>
        <ScrollReveal>
          {/* Header Card */}
          <SavannaCard className="mb-6">
            <CardContent className="p-6">
              <div className="flex items-center justify-between flex-wrap gap-4 mb-6">
                <div className="flex items-center gap-3">
                  <motion.div
                    whileHover={{ rotate: 360 }}
                    transition={{ duration: 0.5 }}
                    className="w-9 h-9 rounded-md bg-primary-muted flex items-center justify-center"
                  >
                    <SignalHigh className="text-primary" size={18} />
                  </motion.div>
                  <div>
                    <h1 className="text-xl md:text-2xl font-semibold text-foreground">Trading Signals</h1>
                    <p className="text-muted-foreground text-sm mt-1">
                      {isPaidMember && access?.endDate
                        ? `Access until ${format(new Date(access.endDate), "d MMM yyyy")}`
                        : isPaidMember
                          ? "Paid member"
                          : "Signals unlock after payment"}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  {isPaidMember && access?.endDate && (
                    <div className={`flex items-center gap-2 px-4 py-2 rounded-lg border ${
                      daysLeft !== null && daysLeft <= 3
                        ? "bg-warning/10 border-warning/30"
                        : "bg-primary/10 border-primary/20"
                    }`}>
                      <Clock className={`h-4 w-4 ${daysLeft !== null && daysLeft <= 3 ? "text-warning" : "text-primary"}`} />
                      <span className="text-foreground font-semibold">{accessRemainingLabel(access.endDate)}</span>
                    </div>
                  )}
                  {signals && signals.length > 0 && (
                  <div className="flex items-center gap-2 px-4 py-2 bg-primary/10 rounded-lg border border-primary/20">
                    <SignalHigh className="h-4 w-4 text-primary" />
                    <span className="text-foreground font-semibold">{signals.length}</span>
                    <span className="text-muted-foreground text-sm">
                      {signals.length === 1 ? 'Signal' : 'Signals'}
                    </span>
                  </div>
                  )}
                </div>
              </div>

                {accessLoading || !session?.user?.id ? (
                  <div className="text-center text-muted-foreground py-8">Loading signals...</div>
                ) : !isPaidMember ? (
                  <SignalPaywall onPaid={() => { refetchAccess(); }} />
                ) : signalsLoading ? (
                  <div className="text-center text-muted-foreground py-8">Loading signals...</div>
                ) : !signals || signals.length === 0 ? (
                  <div className="text-center text-muted-foreground py-8">
                    <SignalHigh className="mx-auto mb-4 text-muted-foreground" size={48} />
                    <p className="text-lg font-medium text-foreground mb-2">No signals available yet</p>
                    <p className="text-sm">Signals will appear here as they are published.</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto rounded-lg border border-border/50 bg-card/30 backdrop-blur-sm">
                    <div className="min-w-full">
                      <Table className="w-full">
                        <TableHeader>
                          <TableRow className="border-border bg-card/90 backdrop-blur-sm hover:bg-surface-raised/95 sticky top-0 z-10 shadow-lg">
                            <TableHead className="text-foreground font-semibold py-4 px-4 whitespace-nowrap">
                              <div className="flex items-center gap-2">
                                <DollarSign className="h-4 w-4 text-primary" />
                                <span>Pair</span>
                              </div>
                            </TableHead>
                            <TableHead className="text-foreground font-semibold py-4 px-4 whitespace-nowrap">Type</TableHead>
                            <TableHead className="text-foreground font-semibold py-4 px-4 whitespace-nowrap">
                              <div className="flex items-center gap-2">
                                <ArrowUp className="h-4 w-4 text-gain" />
                                <span>Entry</span>
                              </div>
                            </TableHead>
                            <TableHead className="text-foreground font-semibold py-4 px-4 whitespace-nowrap">
                              <div className="flex items-center gap-2">
                                <ArrowDown className="h-4 w-4 text-loss" />
                                <span>Stop Loss</span>
                              </div>
                            </TableHead>
                            <TableHead className="text-foreground font-semibold py-4 px-4 whitespace-nowrap">
                              <div className="flex items-center gap-2">
                                <Target className="h-4 w-4 text-primary" />
                                <span>Take Profit</span>
                              </div>
                            </TableHead>
                            <TableHead className="text-foreground font-semibold py-4 px-4 min-w-[200px]">Title & Analysis</TableHead>
                            <TableHead className="text-foreground font-semibold py-4 px-4 whitespace-nowrap">Confidence</TableHead>
                            <TableHead className="text-foreground font-semibold py-4 px-4 whitespace-nowrap">Status</TableHead>
                            <TableHead className="text-foreground font-semibold py-4 px-4 whitespace-nowrap">
                              <div className="flex items-center gap-2">
                                <Calendar className="h-4 w-4 text-primary" />
                                <span>Created</span>
                              </div>
                            </TableHead>
                            <TableHead className="text-foreground font-semibold py-4 px-4 whitespace-nowrap">
                              <div className="flex items-center gap-2">
                                <Clock className="h-4 w-4 text-primary" />
                                <span>Updated</span>
                              </div>
                            </TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {signals.map((signal, index) => (
                            <TableRow 
                              key={signal.id} 
                              className="border-border/50 hover:bg-surface-raised/60 transition-all duration-200 group"
                            >
                              <TableCell className="text-foreground font-semibold py-4 px-4">
                                <div className="flex items-center gap-2">
                                  <div className="w-2 h-2 rounded-full bg-primary opacity-0 group-hover:opacity-100 transition-opacity"></div>
                                  <span className="text-base">{signal.trading_pair}</span>
                                </div>
                              </TableCell>
                              <TableCell className="py-4 px-4">
                                <Badge 
                                  className={`${
                                    signal.signal_type === 'buy' 
                                      ? 'bg-gain/90 hover:bg-gain/90 text-gain-foreground border-gain/50' 
                                      : 'bg-loss/90 hover:bg-loss/90 text-loss-foreground border-loss/50'
                                  } font-semibold px-3 py-1 border shadow-sm`}
                                >
                                  {signal.signal_type === 'buy' ? (
                                    <TrendingUp className="h-3 w-3 mr-1" />
                                  ) : (
                                    <TrendingDown className="h-3 w-3 mr-1" />
                                  )}
                                  {signal.signal_type.toUpperCase()}
                                </Badge>
                              </TableCell>
                              <TableCell className="text-foreground py-4 px-4">
                                <div className="tabular-nums text-sm bg-gain/10 px-2 py-1 rounded border border-gain/20 inline-block">
                                  {signal.entry_price.toFixed(5)}
                                </div>
                              </TableCell>
                              <TableCell className="text-foreground py-4 px-4">
                                <div className="tabular-nums text-sm bg-loss/10 px-2 py-1 rounded border border-loss/20 inline-block">
                                  {signal.stop_loss.toFixed(5)}
                                </div>
                              </TableCell>
                              <TableCell className="text-foreground py-4 px-4">
                                {signal.take_profit_1 ? (
                                  <div className="space-y-1.5">
                                    <div className="flex items-center gap-2">
                                      <span className="text-xs font-semibold text-primary bg-primary/10 px-2 py-0.5 rounded">TP1</span>
                                      <span className="tabular-nums text-sm bg-info/10 px-2 py-1 rounded border border-info/20">
                                        {signal.take_profit_1.toFixed(5)}
                                      </span>
                                    </div>
                                    {signal.take_profit_2 && (
                                      <div className="flex items-center gap-2">
                                        <span className="text-xs font-semibold text-primary bg-primary/10 px-2 py-0.5 rounded">TP2</span>
                                        <span className="tabular-nums text-sm bg-info/10 px-2 py-1 rounded border border-info/20">
                                          {signal.take_profit_2.toFixed(5)}
                                        </span>
                                      </div>
                                    )}
                                    {signal.take_profit_3 && (
                                      <div className="flex items-center gap-2">
                                        <span className="text-xs font-semibold text-primary bg-primary/10 px-2 py-0.5 rounded">TP3</span>
                                        <span className="tabular-nums text-sm bg-info/10 px-2 py-1 rounded border border-info/20">
                                          {signal.take_profit_3.toFixed(5)}
                                        </span>
                                      </div>
                                    )}
                                  </div>
                                ) : (
                                  <span className="text-muted-foreground text-sm">-</span>
                                )}
                              </TableCell>
                              <TableCell className="text-foreground py-4 px-4 max-w-xs">
                                <div className="space-y-1">
                                  <div className="font-medium text-sm truncate" title={signal.title}>
                                    {signal.title}
                                  </div>
                                  {signal.analysis && (
                                    <div 
                                      className="text-xs text-muted-foreground line-clamp-2 leading-relaxed" 
                                      title={signal.analysis}
                                    >
                                      {signal.analysis}
                                    </div>
                                  )}
                                </div>
                              </TableCell>
                              <TableCell className="py-4 px-4">{getConfidenceBadge(signal.confidence_level)}</TableCell>
                              <TableCell className="py-4 px-4">{getStatusBadge(signal.status)}</TableCell>
                              <TableCell className="text-muted-foreground py-4 px-4">
                                <div className="space-y-1">
                                  <div className="text-sm font-medium text-foreground/90">
                                    {format(new Date(signal.created_at), "MMM dd, yyyy")}
                                  </div>
                                  <div className="text-xs flex items-center gap-1">
                                    <Clock className="h-3 w-3" />
                                    {format(new Date(signal.created_at), "HH:mm:ss")}
                                  </div>
                                </div>
                              </TableCell>
                              <TableCell className="text-muted-foreground py-4 px-4">
                                <div className="space-y-1">
                                  <div className="text-sm font-medium text-foreground/90">
                                    {format(new Date(signal.updated_at), "MMM dd, yyyy")}
                                  </div>
                                  <div className="text-xs flex items-center gap-1">
                                    <Clock className="h-3 w-3" />
                                    {format(new Date(signal.updated_at), "HH:mm:ss")}
                                  </div>
                                </div>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  </div>
                )}
              </CardContent>
            </SavannaCard>
          </ScrollReveal>
        </DashboardLayout>
      </PageTransition>
  );
};

export default Signals;