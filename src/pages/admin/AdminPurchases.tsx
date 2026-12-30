import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ShoppingCart } from "lucide-react";
import supabase from "@/integrations/supabase/client";
import { showSuccess, showError } from "@/utils/toast";
import { SearchField, Tag } from "@/components/dashboard/ui";
import { AdminPage, AdminSelect, CellStack, DataTable, FilterTabs, ListState, StatStrip, StatusTag, Toolbar } from "@/components/admin/ui";
import { formatUsd, shortId, statusMeta, toOptions, withAll } from "@/utils/admin";
import { formatDate, formatPair } from "@/utils/dashboard";

const statusOptions = toOptions(["pending", "completed", "failed", "refunded"]);

interface Purchase {
  id: string;
  user_id: string;
  trade_analysis_id: string;
  payment_status: "pending" | "completed" | "failed" | "refunded";
  payment_method: string | null;
  payment_reference: string | null;
  amount_paid: number;
  purchased_at: string;
  trade_analysis: {
    id: string;
    trading_pair: string;
    title: string;
    analysis_date: string;
  };
}

const AdminPurchases: React.FC = () => {
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const queryClient = useQueryClient();

  const { data: purchases, isLoading, isError, refetch } = useQuery<Purchase[]>({
    queryKey: ["admin-purchases", statusFilter],
    queryFn: async () => {
      let query = supabase
        .from("trade_analysis_purchases")
        .select(
          `
          *,
          trade_analysis:trade_analyses(id, trading_pair, title, analysis_date)
        `
        )
        .order("purchased_at", { ascending: false });

      if (statusFilter !== "all") {
        query = query.eq("payment_status", statusFilter);
      }

      const { data, error } = await query;

      if (error) throw error;
      return (data || []) as Purchase[];
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: async ({
      id,
      status,
    }: {
      id: string;
      status: Purchase["payment_status"];
    }) => {
      const { error } = await supabase
        .from("trade_analysis_purchases")
        .update({ payment_status: status })
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-purchases"] });
      showSuccess("Purchase status updated successfully");
    },
    onError: (error: any) => {
      showError(error.message || "Failed to update status");
    },
  });

  const filteredPurchases = purchases?.filter((purchase) => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      purchase.trade_analysis.trading_pair.toLowerCase().includes(query) ||
      purchase.trade_analysis.title.toLowerCase().includes(query) ||
      purchase.payment_reference?.toLowerCase().includes(query) ||
      purchase.user_id.toLowerCase().includes(query)
    );
  });

  const totalRevenue = purchases
    ?.filter((p) => p.payment_status === "completed")
    .reduce((sum, p) => sum + p.amount_paid, 0) || 0;

  const totalPurchases = purchases?.length || 0;
  const completedPurchases = purchases?.filter((p) => p.payment_status === "completed").length || 0;

  const rows = filteredPurchases ?? [];
  const filtered = statusFilter !== "all";

  return (
    <AdminPage title="Purchases" description="Trade analyses bought by members, and the state of each payment.">
      <Toolbar>
        <FilterTabs label="Filter by status" options={withAll(statusOptions)} value={statusFilter} onChange={setStatusFilter} />
        <SearchField value={searchQuery} onChange={setSearchQuery} placeholder="Search pair, title or reference" className="md:ml-auto md:w-72" />
      </Toolbar>

      <StatStrip
        loading={isLoading}
        stats={[
          { label: "Revenue", value: totalRevenue, format: formatUsd, detail: "Completed purchases" },
          { label: "Purchases", value: totalPurchases, detail: filtered ? `${statusMeta(statusFilter).label} only` : "All statuses" },
          { label: "Completed", value: completedPurchases, detail: totalPurchases ? `of ${totalPurchases} listed` : "None yet" },
        ]}
      />

      <ListState
        what="purchases"
        loading={isLoading}
        failed={isError}
        onRetry={() => refetch()}
        count={rows.length}
        onClear={searchQuery || filtered ? () => { setSearchQuery(""); setStatusFilter("all"); } : undefined}
        empty={{ icon: ShoppingCart, title: "No purchases yet", description: "When a member buys a trade analysis, the purchase and its payment status will appear here." }}
      >
        <DataTable
          label="Purchases"
          rows={rows}
          rowKey={(purchase) => purchase.id}
          columns={[
            {
              header: "Analysis",
              narrow: "title",
              className: "max-w-[340px]",
              cell: (purchase) => (
                <div className="flex items-center gap-3">
                  <Tag className="w-[72px] justify-center">{formatPair(purchase.trade_analysis.trading_pair)}</Tag>
                  <CellStack primary={purchase.trade_analysis.title} secondary={`Analysis for ${formatDate(purchase.trade_analysis.analysis_date)}`} />
                </div>
              ),
            },
            { header: "Buyer", cell: (purchase) => <span title={purchase.user_id} className="font-mono text-xs">{shortId(purchase.user_id)}</span> },
            {
              header: "Payment",
              className: "max-w-[180px]",
              cell: (purchase) =>
                purchase.payment_method || purchase.payment_reference ? (
                  <CellStack primary={purchase.payment_method || "—"} secondary={purchase.payment_reference} />
                ) : (
                  <span className="text-foreground-subtle">—</span>
                ),
            },
            { header: "Date", className: "whitespace-nowrap", cell: (purchase) => formatDate(purchase.purchased_at) },
            { header: "Amount", align: "right", className: "text-foreground", cell: (purchase) => formatUsd(purchase.amount_paid) },
            {
              header: "Status",
              narrow: "wide",
              cell: (purchase) =>
                purchase.payment_status === "completed" ? (
                  <StatusTag status="completed" />
                ) : (
                  <AdminSelect
                    label={`Status of ${purchase.trade_analysis.title}`}
                    options={statusOptions}
                    value={purchase.payment_status}
                    onChange={(value) => updateStatusMutation.mutate({ id: purchase.id, status: value as Purchase["payment_status"] })}
                  />
                ),
            },
          ]}
        />
      </ListState>
    </AdminPage>
  );
};

export default AdminPurchases;
