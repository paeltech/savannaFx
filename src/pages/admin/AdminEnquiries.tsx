"use client";

import React, { useState } from "react";
import DashboardLayout from "../../components/dashboard/DashboardLayout.tsx";
import { CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { MessageSquare, Search, Filter, Eye, CheckCircle2, XCircle, Clock } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import supabase from "@/integrations/supabase/client";
import { showSuccess, showError } from "@/utils/toast";
import { format } from "date-fns";
import { PageTransition } from "@/lib/animations";

interface Enquiry {
  id: string;
  user_id: string | null;
  name: string;
  email: string;
  phone: string | null;
  enquiry_type: string;
  subject: string;
  message: string;
  status: "pending" | "in_progress" | "resolved" | "closed";
  created_at: string;
  updated_at: string;
}

const AdminEnquiries: React.FC = () => {
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedEnquiry, setSelectedEnquiry] = useState<Enquiry | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const queryClient = useQueryClient();

  const { data: enquiries, isLoading } = useQuery<Enquiry[]>({
    queryKey: ["admin-enquiries", statusFilter],
    queryFn: async () => {
      let query = supabase.from("enquiries").select("*").order("created_at", { ascending: false });

      if (statusFilter !== "all") {
        query = query.eq("status", statusFilter);
      }

      const { data, error } = await query;

      if (error) throw error;
      return data || [];
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: Enquiry["status"] }) => {
      const { error } = await supabase
        .from("enquiries")
        .update({ status })
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-enquiries"] });
      showSuccess("Enquiry status updated successfully");
    },
    onError: (error: any) => {
      showError(error.message || "Failed to update status");
    },
  });

  const filteredEnquiries = enquiries?.filter((enquiry) => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      enquiry.name.toLowerCase().includes(query) ||
      enquiry.email.toLowerCase().includes(query) ||
      enquiry.subject.toLowerCase().includes(query) ||
      enquiry.message.toLowerCase().includes(query)
    );
  });

  const getStatusBadge = (status: Enquiry["status"]) => {
    const variants: Record<Enquiry["status"], { label: string; className: string }> = {
      pending: { label: "Pending", className: "rounded-sm bg-warning-muted text-warning hover:bg-warning-muted" },
      in_progress: { label: "In Progress", className: "rounded-sm bg-info-muted text-info hover:bg-info-muted" },
      resolved: { label: "Resolved", className: "rounded-sm bg-gain-muted text-gain hover:bg-gain-muted" },
      closed: { label: "Closed", className: "rounded-sm bg-muted text-foreground-secondary hover:bg-muted" },
    };
    const variant = variants[status];
    return <Badge className={variant.className}>{variant.label}</Badge>;
  };

  const getTypeLabel = (type: string) => {
    const types: Record<string, string> = {
      general: "General",
      trading: "Trading",
      signals: "Signals",
      course: "Course",
      mentorship: "Mentorship",
      technical: "Technical",
      billing: "Billing",
      partnership: "Partnership",
      other: "Other",
    };
    return types[type] || type;
  };

  return (
    <PageTransition>
      <DashboardLayout>
        <SavannaCard className="mb-6">
          <CardContent className="p-6">
            <div className="flex items-center gap-3 mb-4">
              <MessageSquare className="text-primary" size={24} />
              <div>
                <h1 className="type-h2 text-foreground">Manage Enquiries</h1>
                <p className="text-muted-foreground text-sm mt-1">
                  View and manage all user enquiries and support requests
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-4 mt-6">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground" size={18} />
                <Input
                  placeholder="Search by name, email, subject..."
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
                  <SelectItem value="in_progress">In Progress</SelectItem>
                  <SelectItem value="resolved">Resolved</SelectItem>
                  <SelectItem value="closed">Closed</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </SavannaCard>

        <SavannaCard>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="p-8 text-center text-muted-foreground">Loading...</div>
            ) : filteredEnquiries?.length === 0 ? (
              <div className="p-8 text-center text-muted-foreground">No enquiries found</div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="border-border hover:bg-surface-raised/50">
                      <TableHead className="text-foreground">Name</TableHead>
                      <TableHead className="text-foreground">Email</TableHead>
                      <TableHead className="text-foreground">Type</TableHead>
                      <TableHead className="text-foreground">Subject</TableHead>
                      <TableHead className="text-foreground">Status</TableHead>
                      <TableHead className="text-foreground">Date</TableHead>
                      <TableHead className="text-foreground">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredEnquiries?.map((enquiry) => (
                      <TableRow key={enquiry.id} className="border-border hover:bg-surface-raised/50">
                        <TableCell className="text-muted-foreground">{enquiry.name}</TableCell>
                        <TableCell className="text-muted-foreground">{enquiry.email}</TableCell>
                        <TableCell className="text-muted-foreground">
                          {getTypeLabel(enquiry.enquiry_type)}
                        </TableCell>
                        <TableCell className="text-foreground font-medium">{enquiry.subject}</TableCell>
                        <TableCell>{getStatusBadge(enquiry.status)}</TableCell>
                        <TableCell className="text-muted-foreground">
                          {format(new Date(enquiry.created_at), "MMM dd, yyyy")}
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setSelectedEnquiry(enquiry);
                                setIsDialogOpen(true);
                              }}
                              className="text-primary hover:text-primary-hover"
                            >
                              <Eye size={16} />
                            </Button>
                            {enquiry.status !== "resolved" && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() =>
                                  updateStatusMutation.mutate({
                                    id: enquiry.id,
                                    status: "resolved",
                                  })
                                }
                                className="text-gain hover:text-gain/80"
                              >
                                <CheckCircle2 size={16} />
                              </Button>
                            )}
                            {enquiry.status !== "closed" && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() =>
                                  updateStatusMutation.mutate({
                                    id: enquiry.id,
                                    status: "closed",
                                  })
                                }
                                className="text-foreground-subtle hover:text-foreground"
                              >
                                <XCircle size={16} />
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </SavannaCard>

        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent className="bg-background border-border text-foreground max-w-2xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-foreground">Enquiry Details</DialogTitle>
              <DialogDescription className="text-muted-foreground">
                Full details of the enquiry
              </DialogDescription>
            </DialogHeader>
            {selectedEnquiry && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-muted-foreground text-sm">Name</label>
                    <p className="text-foreground">{selectedEnquiry.name}</p>
                  </div>
                  <div>
                    <label className="text-muted-foreground text-sm">Email</label>
                    <p className="text-foreground">{selectedEnquiry.email}</p>
                  </div>
                  <div>
                    <label className="text-muted-foreground text-sm">Phone</label>
                    <p className="text-foreground">{selectedEnquiry.phone || "N/A"}</p>
                  </div>
                  <div>
                    <label className="text-muted-foreground text-sm">Type</label>
                    <p className="text-foreground">{getTypeLabel(selectedEnquiry.enquiry_type)}</p>
                  </div>
                  <div>
                    <label className="text-muted-foreground text-sm">Status</label>
                    <div className="mt-1">{getStatusBadge(selectedEnquiry.status)}</div>
                  </div>
                  <div>
                    <label className="text-muted-foreground text-sm">Date</label>
                    <p className="text-foreground">
                      {format(new Date(selectedEnquiry.created_at), "MMM dd, yyyy HH:mm")}
                    </p>
                  </div>
                </div>
                <div>
                  <label className="text-muted-foreground text-sm">Subject</label>
                  <p className="text-foreground font-medium">{selectedEnquiry.subject}</p>
                </div>
                <div>
                  <label className="text-muted-foreground text-sm">Message</label>
                  <p className="text-foreground whitespace-pre-wrap bg-background p-4 rounded-lg mt-1">
                    {selectedEnquiry.message}
                  </p>
                </div>
                <div className="flex gap-2 pt-4">
                  <Select
                    value={selectedEnquiry.status}
                    onValueChange={(value) =>
                      updateStatusMutation.mutate({
                        id: selectedEnquiry.id,
                        status: value as Enquiry["status"],
                      })
                    }
                  >
                    <SelectTrigger className="bg-background border-input text-foreground">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pending">Pending</SelectItem>
                      <SelectItem value="in_progress">In Progress</SelectItem>
                      <SelectItem value="resolved">Resolved</SelectItem>
                      <SelectItem value="closed">Closed</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setIsDialogOpen(false)}
                className="border-border text-muted-foreground"
              >
                Close
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </DashboardLayout>
    </PageTransition>
  );
};

export default AdminEnquiries;
