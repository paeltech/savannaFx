"use client";

import React, { useState } from "react";
import DashboardLayout from "../../components/dashboard/DashboardLayout.tsx";
import { CardContent } from "@/components/ui/card";
import SavannaCard from "@/components/dashboard/SavannaCard";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { ShoppingCart, Search, Filter, DollarSign } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import supabase from "@/integrations/supabase/client";
import { showSuccess, showError } from "@/utils/toast";
import { format } from "date-fns";
import { PageTransition } from "@/lib/animations";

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

  const { data: purchases, isLoading } = useQuery<Purchase[]>({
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

  const getStatusBadge = (status: Purchase["payment_status"]) => {
    const variants: Record<
      Purchase["payment_status"],
      { label: string; className: string }
    > = {
      pending: { label: "Pending", className: "rounded-sm bg-warning-muted text-warning hover:bg-warning-muted" },
      completed: { label: "Completed", className: "rounded-sm bg-gain-muted text-gain hover:bg-gain-muted" },
      failed: { label: "Failed", className: "rounded-sm bg-loss-muted text-loss hover:bg-loss-muted" },
      refunded: { label: "Refunded", className: "rounded-sm bg-muted text-foreground-secondary hover:bg-muted" },
    };
    const variant = variants[status];
    return <Badge className={variant.className}>{variant.label}</Badge>;
  };

  const totalRevenue = purchases
    ?.filter((p) => p.payment_status === "completed")
    .reduce((sum, p) => sum + p.amount_paid, 0) || 0;

  const totalPurchases = purchases?.length || 0;
  const completedPurchases = purchases?.filter((p) => p.payment_status === "completed").length || 0;

  return (
    <PageTransition>
      <DashboardLayout>
        <SavannaCard className="mb-6">
          <CardContent className="p-6">
            <div className="flex items-center gap-3 mb-4">
              <ShoppingCart className="text-primary" size={24} />
              <div>
                <h1 className="type-h2 text-foreground">Purchase Management</h1>
                <p className="text-muted-foreground text-sm mt-1">
                  View and manage all trade analysis purchases
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
              <SavannaCard>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-muted-foreground text-sm mb-1">Total Revenue</p>
                      <p className="text-2xl font-semibold text-foreground">${totalRevenue.toFixed(2)}</p>
                    </div>
                    <DollarSign className="text-primary" size={32} />
                  </div>
                </CardContent>
              </SavannaCard>
              <SavannaCard>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-muted-foreground text-sm mb-1">Total Purchases</p>
                      <p className="text-2xl font-semibold text-foreground">{totalPurchases}</p>
                    </div>
                    <ShoppingCart className="text-primary" size={32} />
                  </div>
                </CardContent>
              </SavannaCard>
              <SavannaCard>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-muted-foreground text-sm mb-1">Completed</p>
                      <p className="text-2xl font-semibold text-foreground">{completedPurchases}</p>
                    </div>
                    <DollarSign className="text-gain" size={32} />
                  </div>
                </CardContent>
              </SavannaCard>
            </div>

            <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground" size={18} />
                <Input
                  placeholder="Search by pair, title, reference..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 bg-background border-input text-foreground placeholder:text-muted-foreground"
                />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-full sm:w-[200px] bg-background border-input text-foreground">
                  <Filter className="mr-2 h-4 w-4" />
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="failed">Failed</SelectItem>
                  <SelectItem value="refunded">Refunded</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </SavannaCard>

        <SavannaCard>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="p-8 text-center text-muted-foreground">Loading...</div>
            ) : filteredPurchases?.length === 0 ? (
              <div className="p-8 text-center text-muted-foreground">No purchases found</div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="border-border hover:bg-surface-raised/50">
                      <TableHead className="text-foreground">Trading Pair</TableHead>
                      <TableHead className="text-foreground">Title</TableHead>
                      <TableHead className="text-foreground">User ID</TableHead>
                      <TableHead className="text-foreground">Amount</TableHead>
                      <TableHead className="text-foreground">Status</TableHead>
                      <TableHead className="text-foreground">Payment Method</TableHead>
                      <TableHead className="text-foreground">Reference</TableHead>
                      <TableHead className="text-foreground">Date</TableHead>
                      <TableHead className="text-foreground">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredPurchases?.map((purchase) => (
                      <TableRow key={purchase.id} className="border-border hover:bg-surface-raised/50">
                        <TableCell className="text-foreground font-medium">
                          {purchase.trade_analysis.trading_pair}
                        </TableCell>
                        <TableCell className="text-foreground">
                          {purchase.trade_analysis.title}
                        </TableCell>
                        <TableCell className="text-muted-foreground font-mono text-xs">
                          {purchase.user_id.substring(0, 8)}...
                        </TableCell>
                        <TableCell className="text-foreground font-medium">
                          ${purchase.amount_paid.toFixed(2)}
                        </TableCell>
                        <TableCell>{getStatusBadge(purchase.payment_status)}</TableCell>
                        <TableCell className="text-muted-foreground">
                          {purchase.payment_method || "N/A"}
                        </TableCell>
                        <TableCell className="text-muted-foreground font-mono text-xs">
                          {purchase.payment_reference || "N/A"}
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {format(new Date(purchase.purchased_at), "MMM dd, yyyy")}
                        </TableCell>
                        <TableCell>
                          {purchase.payment_status !== "completed" && (
                            <Select
                              value={purchase.payment_status}
                              onValueChange={(value) =>
                                updateStatusMutation.mutate({
                                  id: purchase.id,
                                  status: value as Purchase["payment_status"],
                                })
                              }
                            >
                              <SelectTrigger className="w-[140px] bg-background border-input text-foreground text-xs h-8">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="pending">Pending</SelectItem>
                                <SelectItem value="completed">Completed</SelectItem>
                                <SelectItem value="failed">Failed</SelectItem>
                                <SelectItem value="refunded">Refunded</SelectItem>
                              </SelectContent>
                            </Select>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </SavannaCard>
      </DashboardLayout>
    </PageTransition>
  );
};

export default AdminPurchases;
