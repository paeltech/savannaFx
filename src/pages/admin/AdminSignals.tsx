import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { queryOptions, useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { queryClient as cache } from "@/lib/query-client";
import { observedFetch } from "@/lib/data-writes";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Check, Eye, MessageCircle, PauseCircle, Pencil, Plus, Receipt, RefreshCw, Signal as SignalIcon, Tag as TagIcon, UsersRound } from "lucide-react";
import supabase from "@/integrations/supabase/client";
import { prefetchProfiles, type Person } from "@/hooks/use-admin-data";
import { showSuccess, showError } from "@/utils/toast";
import { createNotificationForUsers, formatSignalNotification } from "@/utils/notifications";
import { Button } from "@/components/ui/button";
import EmptyState from "@/components/common/EmptyState";
import RiskNote from "@/components/common/RiskNote";
import { AnimatedBar, Reveal } from "@/components/dashboard/motion";
import SlidingTabs from "@/components/dashboard/SlidingTabs";
import { DetailState } from "@/components/dashboard/detail";
import { DirectionTag, GridSkeleton, SearchField, Tag } from "@/components/dashboard/ui";
import {
  AdminDialog,
  AdminPage,
  CellStack,
  DataTable,
  DetailActions,
  DetailList,
  DialogActions,
  EditDeleteActions,
  FilterTabs,
  ListState,
  MessageBody,
  QuietNote,
  RowAction,
  RowLink,
  StatStrip,
  StatusTag,
} from "@/components/admin/ui";
import { UserLink } from "@/components/admin/details";
import SignalDetail, { SignalTags } from "@/components/signals/SignalDetail";
import { AdminForm, AreaField, ChoiceField, Columns, FormSection, InputField, NumberField, ToggleField } from "@/components/admin/fields";
import { useCreateShortcut } from "@/hooks/use-create-shortcut";
import { useLinkedRecord } from "@/hooks/use-linked-record";
import { cn } from "@/lib/utils";
import { adminLinks, formatAmount, humanize, toOptions, withAll } from "@/utils/admin";
import { formatDate, formatPair, formatPrice, pluralize, signalHref } from "@/utils/dashboard";

const SectionHeading = ({ title, description, children }: { title: string; description: string; children?: React.ReactNode }) => (
  <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
    <div>
      <h2 className="type-h3">{title}</h2>
      <p className="type-body-small mt-1 text-muted-foreground">{description}</p>
    </div>
    {children && <div className="flex flex-col gap-3 md:flex-row md:items-center">{children}</div>}
  </div>
);

const BACK = { to: "/admin/signals", label: "All signals" };

interface Payment {
  id: string;
  user_id: string;
  phone_number: string;
  provider: string;
  subscription_type: string;
  amount: number;
  currency: string;
  status: string;
  failure_reason: string | null;
  snippe_reference: string | null;
  created_at: string;
}
const formatTzs = (value: number) => formatAmount(Math.round(value));

interface SignalPricing {
  id: string;
  pricing_type: "daily" | "weekly" | "monthly" | "per_pip";
  price: number;
  currency: string;
  description: string | null;
  features: string[] | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

interface SignalSubscription {
  id: string;
  user_id: string;
  pricing_id: string;
  subscription_type: "daily" | "weekly" | "monthly" | "per_pip";
  status: "active" | "cancelled" | "expired" | "pending";
  payment_status: "pending" | "completed" | "failed" | "refunded";
  amount_paid: number;
  start_date: string;
  end_date: string | null;
  pips_purchased: number;
  pips_used: number;
  created_at: string;
  user_profiles?: {
    phone_number: string | null;
  };
}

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

interface WhatsAppGroup {
  id: string;
  group_name: string;
  group_jid: string;
  group_number: number;
  member_count: number;
  max_members: number;
  is_active: boolean;
  month_year: string;
  created_at: string;
  updated_at: string;
}

const pricingSchema = z.object({
  price: z.number().min(0, "Price must be positive"),
  currency: z.enum(["TZS", "USD"]),
  description: z.string().optional(),
  is_active: z.boolean(),
});

type PricingFormValues = z.infer<typeof pricingSchema>;

const signalSchema = z.object({
  trading_pair: z.string().min(1, "Trading pair is required"),
  signal_type: z.enum(["buy", "sell"]),
  entry_price: z.number().min(0, "Entry price must be positive"),
  stop_loss: z.number().min(0, "Stop loss must be positive"),
  take_profit_1: z.number().min(0).optional(),
  take_profit_2: z.number().min(0).optional(),
  take_profit_3: z.number().min(0).optional(),
  title: z.string().min(1, "Title is required"),
  analysis: z.string().optional(),
  confidence_level: z.enum(["low", "medium", "high"]).optional(),
});

type SignalFormValues = z.infer<typeof signalSchema>;

const subscriptionSchema = z.object({
  status: z.enum(["active", "cancelled", "expired", "pending"]),
  payment_status: z.enum(["pending", "completed", "failed", "refunded"]),
  amount_paid: z.number().min(0, "Amount must be positive"),
  pips_purchased: z.number().min(0, "Pips must be positive").optional(),
  pips_used: z.number().min(0, "Pips used must be positive").optional(),
  start_date: z.string().min(1, "Start date is required"),
  end_date: z.string().optional().nullable(),
});

type SubscriptionFormValues = z.infer<typeof subscriptionSchema>;

function planLabel(type: string) {
  if (type === "daily") return "Daily";
  if (type === "weekly") return "Weekly";
  if (type === "monthly") return "Monthly";
  if (type === "per_pip") return "Per-Pip";
  return type;
}

function planSuffix(type: string) {
  if (type === "daily") return "/day";
  if (type === "weekly") return "/week";
  if (type === "monthly") return "/month";
  return "/pip";
}

const PLAN_ORDER = ["daily", "weekly", "monthly", "per_pip"];

function checkoutIssue(pricing: { price: number; currency: string; is_active: boolean; pricing_type: string }) {
  if (pricing.pricing_type === "per_pip") return "Per-pip is not offered at checkout.";
  if (!pricing.is_active) return "Turned off, so members will not see it.";
  if (pricing.currency !== "TZS") return "Checkout only charges TZS.";
  if (Math.round(Number(pricing.price)) < 500) return "Checkout requires at least 500 TZS.";
  return null;
}

const signalPricingQuery = queryOptions<SignalPricing[]>({
  queryKey: ["signal-pricing"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("signal_pricing")
      .select("*")
      .order("pricing_type");

    if (error) throw error;
    return data || [];
  },
});

const signalSubscriptionsQuery = queryOptions<SignalSubscription[]>({
  queryKey: ["signal-subscriptions"],
  queryFn: async () => {
    const profilesFor = prefetchProfiles<Pick<Person, "id" | "phone_number">>("id, phone_number");
    // Fetch subscriptions
    const { data: subscriptionsData, error: subscriptionsError } = await supabase
      .from("signal_subscriptions")
      .select("*")
      .order("created_at", { ascending: false });

    if (subscriptionsError) throw subscriptionsError;
    if (!subscriptionsData || subscriptionsData.length === 0) return [];

    // Fetch user profiles for all user IDs
    const userIds = subscriptionsData.map(sub => sub.user_id);
    const { data: profilesData, error: profilesError } = await profilesFor(userIds);

    if (profilesError) throw profilesError;
    const phones = new Map(profilesData?.map((profile) => [profile.id, profile.phone_number]));

    // Merge phone numbers into subscriptions
    const subscriptionsWithPhone = subscriptionsData.map(sub => ({
      ...sub,
      user_profiles: { phone_number: phones.get(sub.user_id) || null },
    }));

    return subscriptionsWithPhone;
  },
});

const signalPaymentsAdminQuery = queryOptions<{
    rows: Payment[];
    error: string | null;
  }>({
  queryKey: ["signal-payments-admin"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("signal_payments")
      .select("id, user_id, phone_number, provider, subscription_type, amount, currency, status, failure_reason, snippe_reference, created_at")
      .order("created_at", { ascending: false })
      .limit(40);
    if (error) return { rows: [], error: error.message };
    return { rows: data ?? [], error: null };
  },
});

const signalsQuery = queryOptions<Signal[]>({
  queryKey: ["signals"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("signals")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) throw error;
    return data || [];
  },
});

const whatsappGroupsQuery = queryOptions<WhatsAppGroup[]>({
  queryKey: ["whatsapp-groups"],
  queryFn: async () => {
    const currentMonth = new Date().toISOString().slice(0, 7); // YYYY-MM format
    const { data, error } = await supabase
      .from("whatsapp_groups")
      .select("*")
      .eq("is_active", true)
      .eq("month_year", currentMonth)
      .order("group_number", { ascending: true });

    if (error) throw error;
    return data || [];
  },
});

/** Starts loading this page's data before it opens. */
export const prefetch = () => {
  cache.prefetchQuery(signalPricingQuery);
  cache.prefetchQuery(signalSubscriptionsQuery);
  cache.prefetchQuery(signalPaymentsAdminQuery);
  cache.prefetchQuery(signalsQuery);
  cache.prefetchQuery(whatsappGroupsQuery);
};

const AdminSignals: React.FC = () => {
  const { signalId } = useParams<{ signalId: string }>();
  const navigate = useNavigate();
  const [selectedPricing, setSelectedPricing] = useState<SignalPricing | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isSignalDialogOpen, setIsSignalDialogOpen] = useState(false);
  const [selectedSignal, setSelectedSignal] = useState<Signal | null>(null);
  const [selectedSubscription, setSelectedSubscription] = useState<SignalSubscription | null>(null);
  const [isSubscriptionDialogOpen, setIsSubscriptionDialogOpen] = useState(false);
  const [searchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState(() => {
    const tab = searchParams.get("tab");
    if (searchParams.get("payment") || searchParams.get("member")) return "subscriptions";
    return tab === "subscriptions" || tab === "groups" ? tab : "signals";
  });
  const [signalFilter, setSignalFilter] = useState("all");
  const [memberQuery, setMemberQuery] = useState(() => searchParams.get("member") ?? "");
  const [memberStatus, setMemberStatus] = useState("all");
  const [isRefreshingGroups, setIsRefreshingGroups] = useState(false);
  const [viewedPayment, setViewedPayment] = useState<Payment | null>(null);
  const [isPaymentOpen, setIsPaymentOpen] = useState(false);
  const queryClient = useQueryClient();

  const form = useForm<PricingFormValues>({
    resolver: zodResolver(pricingSchema),
    defaultValues: {
      price: 0,
      currency: "TZS",
      description: "",
      is_active: true,
    },
  });

  const signalForm = useForm<SignalFormValues>({
    resolver: zodResolver(signalSchema),
    defaultValues: {
      trading_pair: "",
      signal_type: "buy",
      entry_price: 0,
      stop_loss: 0,
      take_profit_1: undefined,
      take_profit_2: undefined,
      take_profit_3: undefined,
      title: "",
      analysis: "",
      confidence_level: "medium",
    },
  });

  const subscriptionForm = useForm<SubscriptionFormValues>({
    resolver: zodResolver(subscriptionSchema),
    defaultValues: {
      status: "active",
      payment_status: "pending",
      amount_paid: 0,
      pips_purchased: 0,
      pips_used: 0,
      start_date: "",
      end_date: null,
    },
  });

  // Fetch pricing data
  const { data: pricingData, isLoading: pricingLoading, isError: pricingFailed, refetch: refetchPricing } = useQuery(signalPricingQuery);

  // Fetch subscriptions data with user phone numbers
  const { data: subscriptions, isLoading: subscriptionsLoading, isError: subscriptionsFailed, refetch: refetchSubscriptions } = useQuery(signalSubscriptionsQuery);

  const { data: paymentsResult, isLoading: paymentsLoading, refetch: refetchPayments } = useQuery(signalPaymentsAdminQuery);

  // Fetch signals data
  const { data: signals, isLoading: signalsLoading, isError: signalsFailed, refetch: refetchSignals } = useQuery(signalsQuery);

  // Fetch signal update counts (for badges in table)
  const { data: signalUpdateCounts } = useQuery<Record<string, number>>({
    queryKey: ["signal-update-counts", signals?.length],
    queryFn: async () => {
      if (!signals?.length) return {};
      try {
        const ids = signals.map((s) => s.id);
        const { data, error } = await supabase
          .from("signal_updates")
          .select("signal_id")
          .in("signal_id", ids)
          .eq("revision_type", "update");
        if (error) return {};
        const counts: Record<string, number> = {};
        ids.forEach((id) => { counts[id] = 0; });
        (data || []).forEach((row: { signal_id: string }) => {
          counts[row.signal_id] = (counts[row.signal_id] ?? 0) + 1;
        });
        return counts;
      } catch {
        return {};
      }
    },
    enabled: !!signals && signals.length > 0,
  });

  // Fetch WhatsApp groups
  const { data: whatsappGroups, isLoading: groupsLoading, isError: groupsFailed, refetch: refetchGroups } = useQuery(whatsappGroupsQuery);

  // Refresh groups mutation
  const refreshGroupsMutation = useMutation({
    mutationFn: async () => {
      const SUPABASE_URL = "https://iurstpwtdnlmpvwyhqfn.supabase.co";
      const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Iml1cnN0cHd0ZG5sbXB2d3locWZuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjU4NjAzNDMsImV4cCI6MjA4MTQzNjM0M30.pGCrGsPACMxGgsnMDZf-J-kszQPB1N5y008w_KOj-3o";

      const response = await observedFetch(
        `${SUPABASE_URL}/functions/v1/refresh-whatsapp-groups`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${SUPABASE_ANON_KEY}`,
            "apikey": SUPABASE_ANON_KEY,
          },
        }
      );

      const responseText = await response.text();
      
      if (!response.ok) {
        let errorMessage = "Failed to refresh groups";
        try {
          const errorData = JSON.parse(responseText);
          errorMessage = errorData.error || errorData.message || errorMessage;
        } catch {
          errorMessage = responseText || `HTTP ${response.status}: ${response.statusText}`;
        }
        throw new Error(errorMessage);
      }

      try {
        return JSON.parse(responseText);
      } catch {
        throw new Error("Invalid response from server");
      }
    },
    onSuccess: (data) => {
      showSuccess(`Groups refreshed successfully! ${data.subscribersAdded || 0} subscribers added to ${data.groups?.length || 0} groups.`);
      refetchGroups();
      setIsRefreshingGroups(false);
    },
    onError: (error: any) => {
      showError(error.message || "Failed to refresh groups");
      setIsRefreshingGroups(false);
    },
  });

  const handleRefreshGroups = () => {
    setIsRefreshingGroups(true);
    refreshGroupsMutation.mutate();
  };

  const updatePricingMutation = useMutation({
    mutationFn: async ({ id, values }: { id: string; values: PricingFormValues }) => {
      const { error } = await supabase
        .from("signal_pricing")
        .update({
          price: values.price,
          currency: values.currency,
          description: values.description || null,
          is_active: values.is_active,
        })
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["signal-pricing"] });
      showSuccess("Pricing updated successfully");
      setIsDialogOpen(false);
      setSelectedPricing(null);
      form.reset();
    },
    onError: (error: any) => {
      showError(error.message || "Failed to update pricing");
    },
  });

  const handleEdit = (pricing: SignalPricing) => {
    setSelectedPricing(pricing);
    form.reset({
      price: pricing.price,
      currency: pricing.currency === "USD" ? "USD" : "TZS",
      description: pricing.description || "",
      is_active: pricing.is_active,
    });
    setIsDialogOpen(true);
  };

  const onSubmit = (values: PricingFormValues) => {
    if (selectedPricing) {
      updatePricingMutation.mutate({ id: selectedPricing.id, values });
    }
  };

  // Create signal mutation
  const createSignalMutation = useMutation({
    mutationFn: async (values: SignalFormValues) => {
      const { data, error } = await supabase
        .from("signals")
        .insert({
          trading_pair: values.trading_pair,
          signal_type: values.signal_type,
          entry_price: values.entry_price,
          stop_loss: values.stop_loss,
          take_profit_1: values.take_profit_1 || null,
          take_profit_2: values.take_profit_2 || null,
          take_profit_3: values.take_profit_3 || null,
          title: values.title,
          analysis: values.analysis || null,
          confidence_level: values.confidence_level || null,
          status: "active",
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: async (signal) => {
      showSuccess("Signal created successfully!");

      // Call Edge Function to send WhatsApp notifications
      try {
        const SUPABASE_URL = "https://iurstpwtdnlmpvwyhqfn.supabase.co";
        const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Iml1cnN0cHd0ZG5sbXB2d3locWZuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjU4NjAzNDMsImV4cCI6MjA4MTQzNjM0M30.pGCrGsPACMxGgsnMDZf-J-kszQPB1N5y008w_KOj-3o";

        console.log('Calling WhatsApp Edge Function for signal:', signal.id);

        const response = await observedFetch(
          `${SUPABASE_URL}/functions/v1/send-whatsapp-notification`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
              'apikey': SUPABASE_ANON_KEY,
            },
            body: JSON.stringify({ signalId: signal.id }),
          }
        );

        console.log('Response status:', response.status);
        console.log('Response headers:', Object.fromEntries(response.headers.entries()));

        // Check if response has content
        const responseText = await response.text();
        console.log('Response text:', responseText);

        if (!responseText) {
          showError('Signal created but Edge Function returned empty response. Check if function is deployed.');
          setIsSignalDialogOpen(false);
          signalForm.reset();
          return;
        }

        let result;
        try {
          result = JSON.parse(responseText);
        } catch (parseError) {
          console.error('Failed to parse response:', parseError);
          showError(`Signal created but Edge Function returned invalid response: ${responseText.substring(0, 100)}`);
          setIsSignalDialogOpen(false);
          signalForm.reset();
          return;
        }

        console.log('Response data:', result);

        if (response.ok) {
          const successMsg = result.successCount 
            ? `WhatsApp notifications sent to ${result.successCount} of ${result.totalSubscribers} subscribers!`
            : `Signal created but no notifications were sent.`;
          
          if (result.warning) {
            showError(result.warning); // Show warning as error for visibility
            setTimeout(() => showSuccess(successMsg), 3000); // Then show success
          } else if (result.failureCount > 0) {
            showError(`${result.failureCount} notifications failed. ${successMsg}`);
          } else {
            showSuccess(successMsg);
          }
        } else {
          console.error('WhatsApp notification error:', result);
          showError(`Signal created but WhatsApp notifications failed: ${result.error || 'Unknown error'}`);
        }
      } catch (error) {
        console.error('Error calling WhatsApp function:', error);
        showError(`Signal created but failed to send WhatsApp notifications: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }

      // Create in-app notifications for subscribed users
      try {
        console.log('Creating in-app notifications for signal:', signal.id);

        // Fetch all users with active signal subscriptions
        const { data: subscriptions, error: subsError } = await supabase
          .from('signal_subscriptions')
          .select('user_id')
          .eq('status', 'active');

        if (subsError) {
          console.error('Error fetching subscriptions:', subsError);
        } else if (subscriptions && subscriptions.length > 0) {
          const userIds = subscriptions.map(sub => sub.user_id);
          const { title, message } = formatSignalNotification({
            title: signal.title,
            trading_pair: signal.trading_pair,
            signal_type: signal.signal_type,
            entry_price: signal.entry_price,
          });

          await createNotificationForUsers(userIds, {
            notification_type: 'signal',
            title,
            message,
            action_url: '/dashboard/signals',
            metadata: {
              signal_id: signal.id,
              trading_pair: signal.trading_pair,
              signal_type: signal.signal_type,
            },
          });

          console.log(`In-app notifications created for ${userIds.length} users`);
        } else {
          console.log('No active signal subscriptions found');
        }
      } catch (error) {
        console.error('Error creating in-app notifications:', error);
        // Don't show error to user - notifications are not critical
      }

      setIsSignalDialogOpen(false);
      signalForm.reset();
    },
    onError: (error: any) => {
      showError(error.message || "Failed to create signal");
    },
  });

  const onSignalSubmit = (values: SignalFormValues) => {
    if (selectedSignal) {
      updateSignalMutation.mutate({ id: selectedSignal.id, values });
    } else {
      createSignalMutation.mutate(values);
    }
  };

  // Delete signal mutation
  const deleteSignalMutation = useMutation({
    mutationFn: async (signalId: string) => {
      const { error } = await supabase
        .from("signals")
        .delete()
        .eq("id", signalId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["signals"] });
      showSuccess("Signal deleted successfully");
      if (signalId) navigate(BACK.to, { replace: true });
    },
    onError: (error: any) => {
      showError(error.message || "Failed to delete signal");
    },
  });

  // Update signal mutation
  const updateSignalMutation = useMutation({
    mutationFn: async ({ id, values }: { id: string; values: SignalFormValues }) => {
      const payload = {
        trading_pair: values.trading_pair,
        signal_type: values.signal_type,
        entry_price: Number(values.entry_price),
        stop_loss: Number(values.stop_loss),
        take_profit_1: values.take_profit_1 != null && (values.take_profit_1 as number | string) !== "" ? Number(values.take_profit_1) : null,
        take_profit_2: values.take_profit_2 != null && (values.take_profit_2 as number | string) !== "" ? Number(values.take_profit_2) : null,
        take_profit_3: values.take_profit_3 != null && (values.take_profit_3 as number | string) !== "" ? Number(values.take_profit_3) : null,
        title: values.title,
        analysis: values.analysis || null,
        confidence_level: values.confidence_level || null,
      };
      const { error } = await supabase
        .from("signals")
        .update(payload)
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["signals"] });
      queryClient.invalidateQueries({ queryKey: ["signal-update-counts"] });
      queryClient.invalidateQueries({ queryKey: ["signal-updates"] });
      showSuccess("Signal updated successfully. Changes are stored and notifications sent.");
      setIsSignalDialogOpen(false);
      setSelectedSignal(null);
      signalForm.reset();
    },
    onError: (error: any) => {
      showError(error.message || "Failed to update signal");
    },
  });

  const handleEditSignal = (signal: Signal) => {
    setSelectedSignal(signal);
    signalForm.reset({
      trading_pair: signal.trading_pair,
      signal_type: signal.signal_type,
      entry_price: signal.entry_price,
      stop_loss: signal.stop_loss,
      take_profit_1: signal.take_profit_1 || undefined,
      take_profit_2: signal.take_profit_2 || undefined,
      take_profit_3: signal.take_profit_3 || undefined,
      title: signal.title,
      analysis: signal.analysis || "",
      confidence_level: signal.confidence_level || "medium",
    });
    setIsSignalDialogOpen(true);
  };

  const handleDeleteSignal = (signalId: string) => {
    if (confirm("Are you sure you want to delete this signal?")) {
      deleteSignalMutation.mutate(signalId);
    }
  };

  // Update subscription mutation
  const updateSubscriptionMutation = useMutation({
    mutationFn: async ({ id, values }: { id: string; values: SubscriptionFormValues }) => {
      const { error } = await supabase
        .from("signal_subscriptions")
        .update({
          status: values.status,
          payment_status: values.payment_status,
          amount_paid: values.amount_paid,
          pips_purchased: values.pips_purchased || 0,
          pips_used: values.pips_used || 0,
          start_date: values.start_date,
          end_date: values.end_date || null,
        })
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["signal-subscriptions"] });
      showSuccess("Subscription updated successfully");
      setIsSubscriptionDialogOpen(false);
      setSelectedSubscription(null);
      subscriptionForm.reset();
    },
    onError: (error: any) => {
      showError(error.message || "Failed to update subscription");
    },
  });

  // Delete subscription mutation
  const deleteSubscriptionMutation = useMutation({
    mutationFn: async (subscriptionId: string) => {
      const { error } = await supabase
        .from("signal_subscriptions")
        .delete()
        .eq("id", subscriptionId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["signal-subscriptions"] });
      showSuccess("Subscription deleted successfully");
    },
    onError: (error: any) => {
      showError(error.message || "Failed to delete subscription");
    },
  });

  const handleEditSubscription = (subscription: SignalSubscription) => {
    setSelectedSubscription(subscription);
    subscriptionForm.reset({
      status: subscription.status,
      payment_status: subscription.payment_status,
      amount_paid: subscription.amount_paid,
      pips_purchased: subscription.pips_purchased,
      pips_used: subscription.pips_used,
      start_date: subscription.start_date.split('T')[0], // Format date for input
      end_date: subscription.end_date ? subscription.end_date.split('T')[0] : null,
    });
    setIsSubscriptionDialogOpen(true);
  };

  const handleDeleteSubscription = (subscriptionId: string) => {
    if (confirm("Are you sure you want to delete this subscription? This action cannot be undone.")) {
      deleteSubscriptionMutation.mutate(subscriptionId);
    }
  };

  const onSubscriptionSubmit = (values: SubscriptionFormValues) => {
    if (selectedSubscription) {
      // Convert date strings to ISO format
      const updateValues = {
        ...values,
        start_date: new Date(values.start_date).toISOString(),
        end_date: values.end_date ? new Date(values.end_date).toISOString() : null,
      };
      updateSubscriptionMutation.mutate({ id: selectedSubscription.id, values: updateValues });
    }
  };

  const stats = {
    totalSubscriptions: subscriptions?.length || 0,
    activeSubscriptions: subscriptions?.filter(s => s.status === "active").length || 0,
    totalRevenue: subscriptions?.reduce((sum, s) => sum + Number(s.amount_paid), 0) || 0,
    monthlySubscribers: subscriptions?.filter(s => s.subscription_type === "monthly" && s.status === "active").length || 0,
    perPipSubscribers: subscriptions?.filter(s => (s.subscription_type === "daily" || s.subscription_type === "weekly") && s.status === "active").length || 0,
  };

  const visibleSubscriptions = (subscriptions ?? []).filter((subscription) => {
    const phone = subscription.user_profiles?.phone_number || "";
    const query = memberQuery.replace(/\s/g, "");
    const matchesQuery = !query || phone.replace(/\s/g, "").includes(query) || subscription.user_id === query;
    const matchesStatus = memberStatus === "all" || subscription.status === memberStatus;
    return matchesQuery && matchesStatus;
  });

  const openCreateSignal = () => {
    setSelectedSignal(null);
    signalForm.reset();
    setIsSignalDialogOpen(true);
  };
  useCreateShortcut(openCreateSignal);

  const allSignals = signals ?? [];
  const activeSignals = allSignals.filter((signal) => signal.status === "active").length;
  const visibleSignals = allSignals.filter(
    (signal) => signalFilter === "all" || (signalFilter === "active") === (signal.status === "active"),
  );
  const sortedPricing = [...(pricingData ?? [])].sort((a, b) => PLAN_ORDER.indexOf(a.pricing_type) - PLAN_ORDER.indexOf(b.pricing_type));
  const payments = paymentsResult?.rows ?? [];
  const groups = whatsappGroups ?? [];
  const groupMembers = groups.reduce((sum, g) => sum + g.member_count, 0);
  const groupCapacity = groups.reduce((sum, g) => sum + g.max_members, 0);
  const draftIssue =
    selectedPricing &&
    checkoutIssue({
      price: Number(form.watch("price")) || 0,
      currency: form.watch("currency"),
      is_active: form.watch("is_active"),
      pricing_type: selectedPricing.pricing_type,
    });
  const phoneOf = (subscription: SignalSubscription) => subscription.user_profiles?.phone_number || "No phone number";
  const current = signalId ? allSignals.find((signal) => signal.id === signalId) : undefined;

  const openPayment = (payment: Payment) => {
    setViewedPayment(payment);
    setIsPaymentOpen(true);
  };
  // The list holds only the latest payments, so an older linked one is fetched by itself.
  const linkedPayment = searchParams.get("payment");
  const needsLinkedPayment = !!linkedPayment && !!paymentsResult && !paymentsResult.error && !payments.some((payment) => payment.id === linkedPayment);
  const olderPayment = useQuery({
    queryKey: ["signal-payment-admin", linkedPayment],
    enabled: needsLinkedPayment,
    queryFn: async () => {
      const { data } = await supabase
        .from("signal_payments")
        .select("id, user_id, phone_number, provider, subscription_type, amount, currency, status, failure_reason, snippe_reference, created_at")
        .eq("id", linkedPayment)
        .maybeSingle();
      return (data ?? null) as Payment | null;
    },
  });
  const linkablePayments = !paymentsResult || paymentsResult.error
    ? undefined
    : !needsLinkedPayment
      ? paymentsResult.rows
      : olderPayment.isPending ? undefined : olderPayment.data ? [olderPayment.data] : [];
  useLinkedRecord("payment", linkablePayments, (payment) => payment.id, openPayment, "payment");

  // Linked sections sit below the plans, so bring them into view once loaded.
  const [linkedSection] = useState(() => (searchParams.get("member") ? "member-access" : searchParams.get("section")));
  const sectionReady = linkedSection === "member-access" ? !subscriptionsLoading && !pricingLoading : !paymentsLoading && !subscriptionsLoading && !pricingLoading;
  useEffect(() => {
    if (linkedSection && sectionReady) document.getElementById(linkedSection)?.scrollIntoView();
  }, [linkedSection, sectionReady]);

  const list = (
    <>
      <SlidingTabs<string>
        label="Signals sections"
        value={activeTab}
        onChange={setActiveTab}
        options={[
          { value: "signals", label: "Signals", count: signals?.length },
          { value: "subscriptions", label: "Plans & access" },
          { value: "groups", label: "WhatsApp" },
        ]}
      />

      {activeTab === "signals" && (
        <div role="tabpanel" aria-label="Signals" className="space-y-4">
          {allSignals.length > 0 && (
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <FilterTabs
                label="Filter signals"
                value={signalFilter}
                onChange={setSignalFilter}
                options={[
                  { value: "all", label: "All", count: allSignals.length },
                  { value: "active", label: "Active", count: activeSignals },
                  { value: "past", label: "Not active", count: allSignals.length - activeSignals },
                ]}
              />
              {activeSignals === 0 && (
                <QuietNote icon={PauseCircle}>
                  No signals are live right now. The latest was published on {formatDate(allSignals[0].created_at)}.
                </QuietNote>
              )}
            </div>
          )}
          <ListState
            what="signals"
            loading={signalsLoading}
            failed={signalsFailed}
            onRetry={() => refetchSignals()}
            count={visibleSignals.length}
            onClear={signalFilter !== "all" ? () => setSignalFilter("all") : undefined}
            empty={{
              icon: SignalIcon,
              title: "No signals yet",
              description: "Publish a setup with its entry, stop loss and targets. Active subscribers are notified automatically.",
              action: <Button variant="outline" onClick={openCreateSignal}>Publish the first signal</Button>,
            }}
          >
            <DataTable
              label="Signals"
              dense
              rows={visibleSignals}
              rowKey={(signal) => signal.id}
              onOpen={(signal) => adminLinks.signal(signal.id)}
              columns={[
                {
                  header: "Signal",
                  narrow: "title",
                  className: "max-w-[280px]",
                  cell: (signal) => (
                    <RowLink to={adminLinks.signal(signal.id)}>
                      <div className="flex items-center gap-2">
                        <span className="type-label font-medium text-foreground">{formatPair(signal.trading_pair)}</span>
                        <DirectionTag direction={signal.signal_type} />
                      </div>
                      <p className="type-caption mt-1 truncate text-muted-foreground">{signal.title}</p>
                    </RowLink>
                  ),
                },
                { header: "Entry", align: "right", className: "text-foreground", cell: (signal) => formatPrice(signal.entry_price) },
                { header: "Stop loss", align: "right", cell: (signal) => formatPrice(signal.stop_loss) },
                { header: "TP1", align: "right", cell: (signal) => (signal.take_profit_1 ? formatPrice(signal.take_profit_1) : "—") },
                { header: "Confidence", cell: (signal) => humanize(signal.confidence_level) || "—" },
                {
                  header: "Published",
                  className: "whitespace-nowrap",
                  cell: (signal) => {
                    const updates = signalUpdateCounts?.[signal.id] ?? 0;
                    return (
                      <CellStack
                        primary={formatDate(signal.created_at)}
                        secondary={updates > 0 ? <span className="text-primary">{pluralize(updates, "update")}</span> : undefined}
                      />
                    );
                  },
                },
                { header: "Status", narrow: "badge", cell: (signal) => <StatusTag status={signal.status} /> },
              ]}
              actions={(signal) => (
                <EditDeleteActions
                  target={signal.trading_pair}
                  viewHref={adminLinks.signal(signal.id)}
                  onEdit={() => handleEditSignal(signal)}
                  onDelete={() => handleDeleteSignal(signal.id)}
                  deleting={deleteSignalMutation.isPending}
                />
              )}
            />
          </ListState>
        </div>
      )}

      {activeTab === "subscriptions" && (
        <div role="tabpanel" aria-label="Plans & access" className="space-y-10">
          <StatStrip
            loading={subscriptionsLoading}
            stats={[
              { label: "Total revenue", value: stats.totalRevenue, format: formatTzs },
              { label: "Subscriptions", value: stats.totalSubscriptions },
              { label: "Active", value: stats.activeSubscriptions },
              { label: "Monthly plans", value: stats.monthlySubscribers },
              { label: "Daily & weekly", value: stats.perPipSubscribers },
            ]}
          />

          <section className="space-y-4">
            <SectionHeading title="Plans members can buy" description="A plan appears at checkout only when it is active, priced in TZS, and at least 500 TZS." />
            <ListState
              what="plans"
              loading={pricingLoading}
              failed={pricingFailed}
              onRetry={() => refetchPricing()}
              count={sortedPricing.length}
              skeleton={<GridSkeleton />}
              empty={{ icon: TagIcon, title: "No plans set up", description: "Signal plans will appear here once they exist in the database." }}
            >
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {sortedPricing.map((pricing) => {
                  const issue = checkoutIssue(pricing);
                  return (
                    <article key={pricing.id} className={cn("flex flex-col rounded-xl border bg-card p-5", issue ? "border-dashed border-border-strong" : "border-border")}>
                      <div className="flex items-center justify-between gap-3">
                        <h3 className="type-h4">{planLabel(pricing.pricing_type)}</h3>
                        <Tag tone={issue ? "warning" : "gain"}>{issue ? "Hidden" : "At checkout"}</Tag>
                      </div>
                      <p className="mt-4 flex flex-wrap items-baseline gap-x-1.5">
                        <span className={cn("type-numeric-large", issue && "text-foreground-secondary")}>
                          {formatAmount(pricing.price, pricing.currency)}
                        </span>
                        <span className="type-body-small text-muted-foreground">{planSuffix(pricing.pricing_type)}</span>
                      </p>
                      {pricing.description && <p className="type-body-small mt-2 text-foreground-secondary">{pricing.description}</p>}
                      {pricing.features && Array.isArray(pricing.features) && pricing.features.length > 0 && (
                        <ul className="type-body-small mt-4 space-y-1.5 text-foreground-secondary">
                          {pricing.features.map((feature, idx) => (
                            <li key={idx} className="flex gap-2">
                              <Check aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                              {feature}
                            </li>
                          ))}
                        </ul>
                      )}
                      <div className="mt-auto pt-5">
                        <p className={cn("type-caption mb-3", issue ? "text-warning" : "text-muted-foreground")}>{issue || "Members can pay for this plan."}</p>
                        <Button variant="outline" className="w-full border-border bg-background" aria-label={`Edit ${planLabel(pricing.pricing_type)} plan`} onClick={() => handleEdit(pricing)}>
                          <Pencil aria-hidden="true" /> Edit plan
                        </Button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </ListState>
          </section>

          <section id="member-access" className="scroll-mt-24 space-y-4">
            <SectionHeading title="Member access" description="Who has, or has had, a signal subscription.">
              {(subscriptions?.length ?? 0) > 0 && (
                <>
                  <FilterTabs
                    label="Filter subscriptions"
                    options={withAll(toOptions(["active", "expired", "pending", "cancelled"]))}
                    value={memberStatus}
                    onChange={setMemberStatus}
                  />
                  <SearchField value={memberQuery} onChange={setMemberQuery} placeholder="Search phone" className="md:w-52" />
                </>
              )}
            </SectionHeading>
            <ListState
              what="subscriptions"
              loading={subscriptionsLoading}
              failed={subscriptionsFailed}
              onRetry={() => refetchSubscriptions()}
              count={visibleSubscriptions.length}
              onClear={(subscriptions?.length ?? 0) > 0 ? () => { setMemberQuery(""); setMemberStatus("all"); } : undefined}
              empty={{ icon: UsersRound, title: "No subscriptions yet", description: "Members who buy a signal pass will be listed here with their access dates." }}
            >
              <DataTable
                label="Subscriptions"
                rows={visibleSubscriptions}
                rowKey={(subscription) => subscription.id}
                onOpen={(subscription) => adminLinks.user(subscription.user_id)}
                columns={[
                  {
                    header: "Member",
                    narrow: "title",
                    cell: (subscription) => (
                      <RowLink to={adminLinks.user(subscription.user_id)}>
                        <CellStack
                          primary={phoneOf(subscription)}
                          secondary={
                            subscription.subscription_type === "per_pip"
                              ? `${planLabel(subscription.subscription_type)} · ${subscription.pips_used}/${subscription.pips_purchased} pips used`
                              : `${planLabel(subscription.subscription_type)} plan`
                          }
                        />
                      </RowLink>
                    ),
                  },
                  { header: "Status", narrow: "badge", cell: (subscription) => <StatusTag status={subscription.status} /> },
                  { header: "Payment", cell: (subscription) => <StatusTag status={subscription.payment_status} /> },
                  { header: "Amount", align: "right", className: "whitespace-nowrap text-foreground", cell: (subscription) => formatAmount(subscription.amount_paid) },
                  { header: "Starts", className: "whitespace-nowrap", cell: (subscription) => formatDate(subscription.start_date) },
                  { header: "Ends", className: "whitespace-nowrap", cell: (subscription) => formatDate(subscription.end_date) || "—" },
                ]}
                actions={(subscription) => (
                  <EditDeleteActions
                    target={phoneOf(subscription)}
                    onEdit={() => handleEditSubscription(subscription)}
                    onDelete={() => handleDeleteSubscription(subscription.id)}
                    deleting={deleteSubscriptionMutation.isPending}
                  />
                )}
              />
            </ListState>
          </section>

          <section id="payments" className="scroll-mt-24 space-y-4">
            <SectionHeading title="Payment attempts" description="Each mobile-money prompt, including ones still waiting for a PIN or that failed." />
            {paymentsResult?.error ? (
              <EmptyState
                tone="error"
                className="rounded-xl"
                title="We couldn't load payments"
                description={paymentsResult.error}
                action={<Button variant="outline" size="sm" onClick={() => refetchPayments()}>Try again</Button>}
              />
            ) : (
              <ListState
                what="payments"
                loading={paymentsLoading}
                failed={false}
                onRetry={() => refetchPayments()}
                count={payments.length}
                empty={{ icon: Receipt, title: "No payments yet", description: "Mobile-money payment attempts will be recorded here." }}
              >
                <DataTable
                  label="Payment attempts"
                  rows={payments}
                  rowKey={(payment) => payment.id}
                  onOpen={(payment) => () => openPayment(payment)}
                  columns={[
                    {
                      header: "Phone",
                      narrow: "title",
                      cell: (payment) => (
                        <RowLink onClick={() => openPayment(payment)}>
                          <CellStack primary={payment.phone_number} secondary={formatDate(payment.created_at, "d MMM yyyy, HH:mm")} />
                        </RowLink>
                      ),
                    },
                    { header: "Plan", cell: (payment) => planLabel(payment.subscription_type) },
                    { header: "Provider", cell: (payment) => payment.provider },
                    { header: "Amount", align: "right", className: "whitespace-nowrap text-foreground", cell: (payment) => formatAmount(payment.amount, payment.currency) },
                    { header: "Status", narrow: "badge", cell: (payment) => <StatusTag status={payment.status} /> },
                    {
                      header: "Note",
                      narrow: "wide",
                      className: "max-w-[260px]",
                      cell: (payment) => (payment.failure_reason ? <span className="text-loss">{payment.failure_reason}</span> : <span className="text-foreground-subtle">—</span>),
                    },
                  ]}
                  actions={(payment) => <RowAction icon={Eye} label="View" target={payment.phone_number} onClick={() => openPayment(payment)} />}
                />
              </ListState>
            )}
          </section>
        </div>
      )}

      {activeTab === "groups" && (
        <div role="tabpanel" aria-label="WhatsApp groups" className="space-y-4">
          <SectionHeading title="WhatsApp groups" description="Refreshing creates this month's groups and moves subscribers into them.">
            <Button variant="outline" onClick={handleRefreshGroups} disabled={isRefreshingGroups} className="border-border bg-card">
              <RefreshCw aria-hidden="true" className={cn("text-primary", isRefreshingGroups && "animate-spin")} />
              {isRefreshingGroups ? "Refreshing…" : "Refresh groups"}
            </Button>
          </SectionHeading>
          <ListState
            what="groups"
            loading={groupsLoading}
            failed={groupsFailed}
            onRetry={() => refetchGroups()}
            count={groups.length}
            skeleton={<GridSkeleton />}
            empty={{
              icon: MessageCircle,
              title: "No WhatsApp groups this month",
              description: "Use Refresh groups to create them and move subscribers across.",
            }}
          >
            <div className="space-y-4">
              <StatStrip
                stats={[
                  { label: "Groups", value: groups.length, detail: formatDate(`${groups[0]?.month_year}-01`, "MMMM yyyy") },
                  { label: "Members", value: groupMembers, detail: `of ${groupCapacity.toLocaleString("en-US")} places` },
                  { label: "Capacity used", value: (groupMembers / groupCapacity) * 100, format: (value) => `${value.toFixed(1)}%` },
                ]}
              />
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {groups.map((group, index) => (
                  <Reveal key={group.id} index={index}>
                    <article className="h-full rounded-xl border border-border bg-card p-5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="type-h4 break-words">{group.group_name}</h3>
                          <p className="type-caption mt-1 text-muted-foreground">Group #{group.group_number} · {group.month_year}</p>
                        </div>
                        <StatusTag status={group.is_active ? "active" : "inactive"} />
                      </div>
                      <div className="type-body-small mb-2 mt-6 flex justify-between text-muted-foreground">
                        <span>Members</span>
                        <span className="tabular-nums text-foreground">{group.member_count} / {group.max_members}</span>
                      </div>
                      <AnimatedBar segments={[{ key: "members", className: "bg-primary", value: (group.member_count / group.max_members) * 100 }]} />
                      <p className="mt-4 truncate font-mono text-xs text-foreground-subtle" title={group.group_jid}>JID: {group.group_jid}</p>
                    </article>
                  </Reveal>
                ))}
              </div>
            </div>
          </ListState>
        </div>
      )}
    </>
  );

  return (
    <AdminPage
      back={signalId ? BACK : undefined}
      title={signalId ? (current ? formatPair(current.trading_pair) : "Signal") : "Signals"}
      description={signalId ? current?.title : "Publish signals, set the prices members pay, and see who has access."}
      tags={current && <SignalTags signal={current} />}
      actions={
        signalId ? (
          current && (
            <DetailActions
              memberHref={signalHref(current.id)}
              onEdit={() => handleEditSignal(current)}
              onDelete={() => handleDeleteSignal(current.id)}
              deleting={deleteSignalMutation.isPending}
            />
          )
        ) : (
          <Button onClick={openCreateSignal} className="font-bold">
            <Plus aria-hidden="true" /> New signal
          </Button>
        )
      }
    >
      {signalId ? (
        <DetailState
          what="signal"
          icon={SignalIcon}
          back={BACK}
          loading={signalsLoading}
          failed={signalsFailed}
          onRetry={() => refetchSignals()}
          record={current}
        >
          {(signal) => <SignalDetail key={signal.id} signal={signal} />}
        </DetailState>
      ) : (
        list
      )}

      <AdminDialog
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        title={`Edit ${planLabel(selectedPricing?.pricing_type || "")} plan`}
        description="Members only see this plan when it is active, in TZS, and at least 500."
      >
        <AdminForm
          form={form}
          onSubmit={form.handleSubmit(onSubmit)}
          submitLabel="Save plan"
          pending={updatePricingMutation.isPending}
          onCancel={() => {
            setIsDialogOpen(false);
            setSelectedPricing(null);
            form.reset();
          }}
        >
          <Columns>
            <NumberField name="price" label={`Price ${planSuffix(selectedPricing?.pricing_type || "")}`} step="0.01" />
            <ChoiceField name="currency" label="Currency" options={toOptions(["TZS", "USD"])} />
          </Columns>
          {draftIssue && <RiskNote tone="warning" title={null}>{draftIssue}</RiskNote>}
          <AreaField name="description" label="Description" optional rows={3} placeholder="Brief description of this plan" />
          <ToggleField name="is_active" label="Active" hint="Turn this plan on or off." />
        </AdminForm>
      </AdminDialog>

      <AdminDialog
        open={isSubscriptionDialogOpen}
        onOpenChange={setIsSubscriptionDialogOpen}
        title="Edit subscription"
        description={`Update access for ${selectedSubscription?.user_profiles?.phone_number || "this member"}.`}
      >
        <AdminForm
          form={subscriptionForm}
          onSubmit={subscriptionForm.handleSubmit(onSubscriptionSubmit)}
          submitLabel="Save changes"
          pending={updateSubscriptionMutation.isPending}
          onCancel={() => {
            setIsSubscriptionDialogOpen(false);
            setSelectedSubscription(null);
            subscriptionForm.reset();
          }}
        >
          <Columns>
            <ChoiceField name="status" label="Status" options={toOptions(["active", "cancelled", "expired", "pending"])} />
            <ChoiceField name="payment_status" label="Payment status" options={toOptions(["pending", "completed", "failed", "refunded"])} />
          </Columns>
          <NumberField name="amount_paid" label="Amount paid" step="0.01" />
          {selectedSubscription?.subscription_type === "per_pip" && (
            <Columns>
              <NumberField name="pips_purchased" label="Pips purchased" parse={parseInt} emptyAs="zero" />
              <NumberField name="pips_used" label="Pips used" parse={parseInt} emptyAs="zero" />
            </Columns>
          )}
          <Columns>
            <InputField name="start_date" label="Start date" type="date" />
            <InputField name="end_date" label="End date" type="date" optional emptyAsNull />
          </Columns>
        </AdminForm>
      </AdminDialog>

      <AdminDialog
        open={isSignalDialogOpen}
        onOpenChange={setIsSignalDialogOpen}
        wide
        title={selectedSignal ? "Edit signal" : "New signal"}
        description={
          selectedSignal
            ? "Changes are kept in the update history and subscribers get an in-app notification."
            : "Publishing sends a WhatsApp notification to every active subscriber."
        }
      >
        <AdminForm
          form={signalForm}
          onSubmit={signalForm.handleSubmit(onSignalSubmit)}
          submitLabel={selectedSignal ? "Save changes" : "Publish signal"}
          pending={createSignalMutation.isPending || updateSignalMutation.isPending}
          onCancel={() => {
            setSelectedSignal(null);
            setIsSignalDialogOpen(false);
            signalForm.reset();
          }}
        >
          <FormSection title="Setup">
            <Columns three>
              <InputField name="trading_pair" label="Instrument" placeholder="EUR/USD" />
              <ChoiceField name="signal_type" label="Direction" options={toOptions(["buy", "sell"])} />
              <ChoiceField name="confidence_level" label="Confidence" options={toOptions(["low", "medium", "high"])} />
            </Columns>
            <InputField name="title" label="Title" placeholder="EUR/USD rejection at resistance" />
          </FormSection>
          <FormSection title="Levels">
            <Columns>
              <NumberField name="entry_price" label="Entry price" step="0.00001" placeholder="1.08500" />
              <NumberField name="stop_loss" label="Stop loss" step="0.00001" placeholder="1.08200" />
            </Columns>
            <Columns three>
              <NumberField name="take_profit_1" label="TP1" optional step="0.00001" placeholder="1.09000" emptyAs="undefined" />
              <NumberField name="take_profit_2" label="TP2" optional step="0.00001" placeholder="1.09500" emptyAs="undefined" />
              <NumberField name="take_profit_3" label="TP3" optional step="0.00001" placeholder="1.10000" emptyAs="undefined" />
            </Columns>
          </FormSection>
          <FormSection title="Reasoning">
            <AreaField name="analysis" label="Analysis" optional placeholder="The context behind this setup and what would invalidate it" />
          </FormSection>
        </AdminForm>
      </AdminDialog>

      <AdminDialog
        open={isPaymentOpen}
        onOpenChange={setIsPaymentOpen}
        title={viewedPayment ? formatAmount(viewedPayment.amount, viewedPayment.currency) : "Payment"}
        description={viewedPayment ? `${planLabel(viewedPayment.subscription_type)} pass payment · ${formatDate(viewedPayment.created_at, "d MMM yyyy, HH:mm")}` : ""}
      >
        {viewedPayment && (
          <>
            <DetailList
              items={[
                ["Status", <StatusTag status={viewedPayment.status} />],
                ["Member", viewedPayment.user_id && <UserLink id={viewedPayment.user_id} />],
                ["Phone", viewedPayment.phone_number],
                ["Provider", viewedPayment.provider],
                ["Plan", planLabel(viewedPayment.subscription_type)],
                ["Reference", viewedPayment.snippe_reference],
              ]}
            />
            {viewedPayment.failure_reason && <MessageBody>{viewedPayment.failure_reason}</MessageBody>}
            <DialogActions>
              <Button variant="ghost" onClick={() => setIsPaymentOpen(false)}>Close</Button>
              {viewedPayment.user_id && (
                <Button asChild variant="outline">
                  <Link to={adminLinks.user(viewedPayment.user_id)}>View member</Link>
                </Button>
              )}
            </DialogActions>
          </>
        )}
      </AdminDialog>
    </AdminPage>
  );
};

export default AdminSignals;
