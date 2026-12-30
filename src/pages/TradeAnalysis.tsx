import React, { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { format, isValid, parseISO } from "date-fns";
import { BookOpen, CalendarIcon, CheckCircle2, LineChart, Loader2, Lock, X } from "lucide-react";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import AnalysisDetail from "@/components/dashboard/AnalysisDetail";
import SlidingTabs from "@/components/dashboard/SlidingTabs";
import { Reveal } from "@/components/dashboard/motion";
import { ListSkeleton, LoadError, RiskTag, Tag } from "@/components/dashboard/ui";
import PageHeader from "@/components/common/PageHeader";
import EmptyState from "@/components/common/EmptyState";
import RiskNote from "@/components/common/RiskNote";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { showSuccess, showError } from "@/utils/toast";
import { formatDate, formatPair } from "@/utils/dashboard";
import { useLatestAnalyses, type AnalysisPreview } from "@/hooks/use-member-data";
import supabase from "@/integrations/supabase/client";
import { useSupabaseSession } from "@/components/auth/SupabaseSessionProvider";
import { cn } from "@/lib/utils";

type TradingPair = "XAUUSD" | "EURUSD" | "GBPUSD" | "USDJPY" | "AUDUSD" | "USDCAD" | "EURGBP" | "NZDUSD" | "USDCHF" | "BTCUSD";

interface TradeAnalysis {
  id: string;
  trading_pair: TradingPair;
  analysis_date: string;
  title: string;
  content: string;
  summary: string | null;
  technical_analysis: any;
  fundamental_analysis: any;
  entry_levels: any;
  exit_levels: any;
  risk_level: "low" | "medium" | "high" | null;
  price: number;
  chart_image_url: string | null;
  created_at: string;
}

interface Purchase {
  id: string;
  trade_analysis_id: string;
  payment_status: "pending" | "completed" | "failed" | "refunded";
  amount_paid: number;
  purchased_at: string;
  trade_analysis: TradeAnalysis;
}

const TRADING_PAIRS: { value: TradingPair; label: string }[] = [
  { value: "XAUUSD", label: "XAU/USD (Gold)" },
  { value: "EURUSD", label: "EUR/USD" },
  { value: "GBPUSD", label: "GBP/USD" },
  { value: "USDJPY", label: "USD/JPY" },
  { value: "AUDUSD", label: "AUD/USD" },
  { value: "USDCAD", label: "USD/CAD" },
  { value: "EURGBP", label: "EUR/GBP" },
  { value: "NZDUSD", label: "NZD/USD" },
  { value: "USDCHF", label: "USD/CHF" },
  { value: "BTCUSD", label: "BTC/USD" },
];

const TradeAnalysis: React.FC = () => {
  const { session } = useSupabaseSession();
  const [params] = useSearchParams();
  const linkedPair = TRADING_PAIRS.find((pair) => pair.value === params.get("pair"))?.value;
  const linkedDate = parseISO(params.get("date") ?? "");
  const latest = useLatestAnalyses(6);
  const [dateOpen, setDateOpen] = useState(false);
  const [selectedPair, setSelectedPair] = useState<TradingPair | "">(linkedPair ?? "");
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(isValid(linkedDate) ? linkedDate : new Date());
  const [availableAnalyses, setAvailableAnalyses] = useState<TradeAnalysis[]>([]);
  const [purchasedAnalyses, setPurchasedAnalyses] = useState<Purchase[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isPurchasing, setIsPurchasing] = useState(false);
  const [activeTab, setActiveTab] = useState<"purchase" | "my-analyses">("purchase");
  const [selectedAnalysis, setSelectedAnalysis] = useState<TradeAnalysis | null>(null);

  // Fetch available analyses
  const fetchAvailableAnalyses = async (pair?: TradingPair, date?: Date) => {
    if (!pair || !date) return;

    setIsLoading(true);
    try {
      const dateStr = format(date, "yyyy-MM-dd");
      const { data, error } = await supabase
        .from("trade_analyses")
        .select("*")
        .eq("trading_pair", pair)
        .eq("analysis_date", dateStr)
        .order("created_at", { ascending: false });

      if (error) {
        if (error.message?.includes("relation") && error.message?.includes("does not exist")) {
          showError("Analysis is unavailable right now. Please try again later.");
          return;
        }
        throw error;
      }

      setAvailableAnalyses(data || []);
    } catch (error: any) {
      console.error("Error fetching analyses:", error);
      showError(error.message || "Failed to load analyses");
    } finally {
      setIsLoading(false);
    }
  };

  // Fetch user's purchased analyses
  const fetchPurchasedAnalyses = async () => {
    if (!session?.user?.id) return;

    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from("trade_analysis_purchases")
        .select(`
          *,
          trade_analysis:trade_analyses(*)
        `)
        .eq("user_id", session.user.id)
        .eq("payment_status", "completed")
        .order("purchased_at", { ascending: false });

      if (error) {
        if (error.message?.includes("relation") && error.message?.includes("does not exist")) {
          showError("Analysis is unavailable right now. Please try again later.");
          return;
        }
        throw error;
      }

      const purchases = (data || []).map((p: any) => ({
        ...p,
        trade_analysis: p.trade_analysis as TradeAnalysis,
      }));

      setPurchasedAnalyses(purchases);
    } catch (error: any) {
      console.error("Error fetching purchased analyses:", error);
      showError(error.message || "Failed to load purchased analyses");
    } finally {
      setIsLoading(false);
    }
  };

  // Check if user has already purchased an analysis
  const checkPurchaseStatus = async (analysisId: string): Promise<boolean> => {
    if (!session?.user?.id) return false;

    try {
      const { data, error } = await supabase
        .from("trade_analysis_purchases")
        .select("id, payment_status")
        .eq("user_id", session.user.id)
        .eq("trade_analysis_id", analysisId)
        .eq("payment_status", "completed")
        .single();

      if (error && error.code !== "PGRST116") {
        // PGRST116 is "not found" which is fine
        console.error("Error checking purchase:", error);
        return false;
      }

      return !!data;
    } catch (error) {
      console.error("Error checking purchase status:", error);
      return false;
    }
  };

  // Handle purchase
  const handlePurchase = async (analysis: TradeAnalysis) => {
    if (!session?.user?.id) {
      showError("Please sign in to purchase analyses");
      return;
    }

    // Check if already purchased
    const alreadyPurchased = await checkPurchaseStatus(analysis.id);
    if (alreadyPurchased) {
      showError("You have already purchased this analysis");
      setSelectedAnalysis(analysis);
      setActiveTab("my-analyses");
      return;
    }

    setIsPurchasing(true);
    try {
      // Create purchase record with pending status
      const { data: purchase, error: purchaseError } = await supabase
        .from("trade_analysis_purchases")
        .insert({
          user_id: session.user.id,
          trade_analysis_id: analysis.id,
          payment_status: "pending",
          amount_paid: analysis.price,
          payment_method: "manual", // Replace with actual payment method
          payment_reference: `PAY-${Date.now()}`,
        })
        .select()
        .single();

      if (purchaseError) throw purchaseError;

      // In a real implementation, you would integrate with a payment provider here
      // For now, we'll simulate a successful payment after a short delay
      // TODO: Replace this with actual payment integration (Stripe, PayPal, etc.)
      await new Promise((resolve) => setTimeout(resolve, 1500));

      // Update purchase status to completed
      const { error: updateError } = await supabase
        .from("trade_analysis_purchases")
        .update({ payment_status: "completed" })
        .eq("id", purchase.id);

      if (updateError) throw updateError;

      showSuccess("Analysis purchased");
      await fetchPurchasedAnalyses();
      setSelectedAnalysis(analysis);
      setActiveTab("my-analyses");
    } catch (error: any) {
      console.error("Error purchasing analysis:", error);
      showError(error.message || "Failed to complete purchase");
    } finally {
      setIsPurchasing(false);
    }
  };

  // Search for analysis when pair and date are selected
  useEffect(() => {
    if (selectedPair && selectedDate) {
      fetchAvailableAnalyses(selectedPair, selectedDate);
    }
  }, [selectedPair, selectedDate]);

  // Fetch purchased analyses on mount and when session changes
  useEffect(() => {
    if (session?.user?.id) {
      fetchPurchasedAnalyses();
    }
  }, [session?.user?.id]);

  const purchasedIds = new Set(purchasedAnalyses.map((purchase) => purchase.trade_analysis_id));
  const library = purchasedAnalyses.filter((purchase) => purchase.trade_analysis);
  const reading = library.find((purchase) => purchase.trade_analysis.id === selectedAnalysis?.id) ?? library[0];
  const isFiltered = !!(selectedPair && selectedDate);
  const pairLabel = TRADING_PAIRS.find((p) => p.value === selectedPair)?.label;

  const openAnalysis = (analysisId: string) => {
    const owned = library.find((purchase) => purchase.trade_analysis_id === analysisId);
    if (owned) setSelectedAnalysis(owned.trade_analysis);
    setActiveTab("my-analyses");
  };

  const clearFilters = () => {
    setSelectedPair("");
    setSelectedDate(new Date());
    setAvailableAnalyses([]);
  };

  const renderOffer = (analysis: AnalysisPreview, onPurchase: () => void, index: number) => {
    const owned = purchasedIds.has(analysis.id);
    return (
      <Reveal key={analysis.id} index={index}>
        <article className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5 sm:flex-row sm:items-center sm:gap-6">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <Tag tone="brand">{formatPair(analysis.trading_pair)}</Tag>
              <RiskTag level={analysis.risk_level} />
              <span className="type-caption ml-1 text-muted-foreground">{formatDate(analysis.analysis_date)}</span>
            </div>
            <h3 className="type-h4 mt-3">{analysis.title || `${formatPair(analysis.trading_pair)} analysis`}</h3>
            {analysis.summary && <p className="type-body-small mt-1 max-w-2xl text-muted-foreground">{analysis.summary}</p>}
          </div>
          <div className="flex shrink-0 items-center justify-between gap-4 sm:flex-col sm:items-end sm:gap-2">
            {owned ? (
              <>
                <Tag tone="gain" icon={CheckCircle2}>Purchased</Tag>
                <Button variant="outline" onClick={() => openAnalysis(analysis.id)}>Read analysis</Button>
              </>
            ) : (
              <>
                <span className="text-lg font-bold tabular-nums">${Number(analysis.price).toFixed(2)}</span>
                <Button onClick={onPurchase} disabled={isPurchasing} className="font-bold">
                  {isPurchasing ? <Loader2 aria-hidden="true" className="animate-spin" /> : <Lock aria-hidden="true" />}
                  {isPurchasing ? "Processing…" : "Purchase"}
                </Button>
              </>
            )}
          </div>
        </article>
      </Reveal>
    );
  };

  // The purchase flow needs the full record, so load it with the same lookup used by the filters.
  const purchaseFromPreview = async (preview: AnalysisPreview) => {
    const { data, error } = await supabase.from("trade_analyses").select("*").eq("id", preview.id).single();
    if (error || !data) {
      showError("We couldn't open this analysis. Please try again.");
      return;
    }
    await handlePurchase(data as TradeAnalysis);
  };

  return (
    <DashboardLayout>
      <PageHeader
        eyebrow="Markets"
        title="Trade analysis"
        description="Daily context for the pairs you follow, to help you read conditions before you act."
      >
        <SlidingTabs
          label="Analysis views"
          value={activeTab}
          onChange={setActiveTab}
          options={[
            { value: "purchase", label: "Browse" },
            { value: "my-analyses", label: "My analyses", count: library.length },
          ]}
        />
      </PageHeader>

      {activeTab === "purchase" && (
        <div role="tabpanel" aria-label="Browse">
          <div className="mb-6 flex flex-col gap-3 rounded-xl border border-border bg-card p-4 sm:flex-row sm:items-end">
            <div className="flex-1 space-y-1.5 sm:max-w-xs">
              <Label htmlFor="analysis-pair" className="type-caption text-muted-foreground">Trading pair</Label>
              <Select value={selectedPair} onValueChange={(v) => setSelectedPair(v as TradingPair)}>
                <SelectTrigger id="analysis-pair">
                  <SelectValue placeholder="All pairs" />
                </SelectTrigger>
                <SelectContent>
                  {TRADING_PAIRS.map((pair) => (
                    <SelectItem key={pair.value} value={pair.value}>
                      {pair.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex-1 space-y-1.5 sm:max-w-xs">
              <Label htmlFor="analysis-date" className="type-caption text-muted-foreground">Date</Label>
              <Popover open={dateOpen} onOpenChange={setDateOpen}>
                <PopoverTrigger asChild>
                  <Button id="analysis-date" variant="outline" className="w-full justify-start px-3 font-normal">
                    <CalendarIcon aria-hidden="true" className="text-muted-foreground" />
                    {selectedDate ? format(selectedDate, "d MMMM yyyy") : "Pick a date"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={selectedDate}
                    defaultMonth={selectedDate}
                    onSelect={(date) => {
                      if (date) setSelectedDate(date);
                      setDateOpen(false);
                    }}
                    disabled={(date) => date > new Date()}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>
            {selectedPair ? (
              <Button variant="ghost" onClick={clearFilters} className="self-start text-muted-foreground sm:self-auto">
                <X aria-hidden="true" />
                Clear
              </Button>
            ) : (
              <p className="type-caption pb-3 text-foreground-subtle">Choose a pair to search by date.</p>
            )}
          </div>

          {isFiltered ? (
            <section>
              <h2 className="type-h4 mb-4">{pairLabel} on {format(selectedDate, "d MMM yyyy")}</h2>
              {isLoading ? (
                <ListSkeleton rows={1} />
              ) : availableAnalyses.length === 0 ? (
                <EmptyState
                  icon={LineChart}
                  title="No analysis for this date"
                  description="Try another date or pair, or go back to the latest analysis."
                  action={<Button variant="outline" onClick={clearFilters}>Show latest analysis</Button>}
                />
              ) : (
                <div className="space-y-3">
                  {availableAnalyses.map((analysis, index) => renderOffer(analysis, () => handlePurchase(analysis), index))}
                </div>
              )}
            </section>
          ) : (
            <section>
              <h2 className="type-h4 mb-4">Latest analysis</h2>
              {latest.isLoading ? (
                <ListSkeleton />
              ) : latest.isError ? (
                <LoadError what="analysis" onRetry={() => latest.refetch()} />
              ) : !latest.data?.length ? (
                <EmptyState icon={LineChart} title="No analysis yet" description="New analysis will appear here when it is published." />
              ) : (
                <div className="space-y-3">
                  {latest.data.map((preview, index) => renderOffer(preview, () => purchaseFromPreview(preview), index))}
                </div>
              )}
            </section>
          )}
        </div>
      )}

      {activeTab === "my-analyses" && (
        <div role="tabpanel" aria-label="My analyses">
          {isLoading && library.length === 0 ? (
            <ListSkeleton />
          ) : !reading ? (
            <EmptyState
              icon={BookOpen}
              title="No purchased analyses yet"
              description="Analyses you purchase are kept here so you can return to them."
              action={<Button onClick={() => setActiveTab("purchase")}>Browse analysis</Button>}
            />
          ) : (
            <div className="grid items-start gap-5 lg:grid-cols-[300px_minmax(0,1fr)]">
              <ul aria-label="Purchased analyses" className="flex gap-2 overflow-x-auto pb-1 lg:sticky lg:top-24 lg:flex-col lg:overflow-visible">
                {library.map((purchase) => {
                  const analysis = purchase.trade_analysis;
                  const active = purchase.id === reading.id;
                  return (
                    <li key={purchase.id} className="w-64 shrink-0 lg:w-auto">
                      <button
                        type="button"
                        aria-current={active ? "true" : undefined}
                        onClick={() => setSelectedAnalysis(analysis)}
                        className={cn(
                          "h-full w-full rounded-lg border p-4 text-left transition-colors",
                          active ? "border-primary bg-primary-muted" : "border-border bg-card hover:border-border-strong",
                        )}
                      >
                        <span className="type-caption flex justify-between gap-2 text-muted-foreground">
                          <span className="font-bold text-primary">{formatPair(analysis.trading_pair)}</span>
                          {formatDate(analysis.analysis_date, "d MMM")}
                        </span>
                        <span className="type-label mt-2 line-clamp-2">{analysis.title || `${formatPair(analysis.trading_pair)} analysis`}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
              <div className="min-w-0 rounded-xl border border-border bg-card">
                <Reveal key={reading.id}>
                  <AnalysisDetail analysis={reading.trade_analysis} />
                </Reveal>
                <p className="type-caption border-t border-border px-5 py-3 tabular-nums text-foreground-subtle sm:px-7">
                  Purchased {formatDate(reading.purchased_at)} for ${Number(reading.amount_paid).toFixed(2)}
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      <RiskNote variant="inline" className="mt-8" />
    </DashboardLayout>
  );
};

export default TradeAnalysis;
