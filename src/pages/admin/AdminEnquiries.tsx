import React, { useState } from "react";
import { queryOptions, useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { queryClient as cache } from "@/lib/query-client";
import { CheckCircle2, Eye, MessageSquare, XCircle } from "lucide-react";
import supabase from "@/integrations/supabase/client";
import { showSuccess, showError } from "@/utils/toast";
import { Button } from "@/components/ui/button";
import { SearchField, Tag } from "@/components/dashboard/ui";
import {
  AdminDialog,
  AdminPage,
  AdminSelect,
  CellStack,
  DataTable,
  DetailList,
  FilterTabs,
  Initials,
  ListState,
  MessageBody,
  RowAction,
  RowLink,
  StatusTag,
  Toolbar,
} from "@/components/admin/ui";
import { UserLink } from "@/components/admin/details";
import { useLinkedRecord } from "@/hooks/use-linked-record";
import { toOptions, withAll } from "@/utils/admin";
import { formatDate } from "@/utils/dashboard";

const statusOptions = toOptions(["pending", "in_progress", "resolved", "closed"]);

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

const adminEnquiriesQuery = (statusFilter: string) =>
  queryOptions<Enquiry[]>({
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

/** Starts loading this page's data before it opens. */
export const prefetch = () => {
  cache.prefetchQuery(adminEnquiriesQuery("all"));
};

const AdminEnquiries: React.FC = () => {
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedEnquiry, setSelectedEnquiry] = useState<Enquiry | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const queryClient = useQueryClient();

  const { data: enquiries, isLoading, isError, refetch } = useQuery(adminEnquiriesQuery(statusFilter));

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

  const setStatus = (id: string, status: Enquiry["status"]) =>
    updateStatusMutation.mutate(
      { id, status },
      { onSuccess: () => setSelectedEnquiry((current) => (current?.id === id ? { ...current, status } : current)) },
    );
  const openEnquiry = (enquiry: Enquiry) => {
    setSelectedEnquiry(enquiry);
    setIsDialogOpen(true);
  };
  useLinkedRecord("id", enquiries, (item) => item.id, openEnquiry, "enquiry");
  const rows = filteredEnquiries ?? [];

  return (
    <AdminPage title="Enquiries" description="Questions and support requests sent through the enquiry form.">
      <Toolbar>
        <FilterTabs label="Filter by status" options={withAll(statusOptions)} value={statusFilter} onChange={setStatusFilter} />
        <SearchField value={searchQuery} onChange={setSearchQuery} placeholder="Search enquiries" className="md:ml-auto md:w-72" />
      </Toolbar>

      <ListState
        what="enquiries"
        loading={isLoading}
        failed={isError}
        onRetry={() => refetch()}
        count={rows.length}
        onClear={searchQuery || statusFilter !== "all" ? () => { setSearchQuery(""); setStatusFilter("all"); } : undefined}
        empty={{ icon: MessageSquare, title: "No enquiries yet", description: "When someone writes in through the enquiry form, their message will arrive here." }}
      >
        <DataTable
          label="Enquiries"
          rows={rows}
          rowKey={(enquiry) => enquiry.id}
          onOpen={(enquiry) => () => openEnquiry(enquiry)}
          columns={[
            {
              header: "Subject",
              narrow: "title",
              className: "max-w-[300px]",
              cell: (enquiry) => (
                <RowLink onClick={() => openEnquiry(enquiry)}>
                  <CellStack primary={enquiry.subject} secondary={enquiry.message} />
                </RowLink>
              ),
            },
            {
              header: "From",
              narrow: "wide",
              className: "max-w-[230px]",
              cell: (enquiry) => (
                <div className="flex items-center gap-3">
                  <Initials name={enquiry.name} />
                  <CellStack primary={enquiry.name} secondary={enquiry.email} />
                </div>
              ),
            },
            { header: "Type", cell: (enquiry) => <Tag>{getTypeLabel(enquiry.enquiry_type)}</Tag> },
            { header: "Received", className: "whitespace-nowrap", cell: (enquiry) => formatDate(enquiry.created_at) },
            { header: "Status", narrow: "badge", cell: (enquiry) => <StatusTag status={enquiry.status} /> },
          ]}
          actions={(enquiry) => (
            <>
              <RowAction icon={Eye} label="View" target={enquiry.subject} onClick={() => openEnquiry(enquiry)} />
              {enquiry.status !== "resolved" && (
                <RowAction icon={CheckCircle2} label="Resolve" tone="gain" target={enquiry.subject} onClick={() => setStatus(enquiry.id, "resolved")} />
              )}
              {enquiry.status !== "closed" && (
                <RowAction icon={XCircle} label="Close" target={enquiry.subject} onClick={() => setStatus(enquiry.id, "closed")} />
              )}
            </>
          )}
        />
      </ListState>

      <AdminDialog
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        wide
        title={selectedEnquiry?.subject}
        description={`Received ${formatDate(selectedEnquiry?.created_at, "d MMM yyyy, HH:mm")}`}
      >
        {selectedEnquiry && (
          <>
            <DetailList
              items={[
                ["Name", selectedEnquiry.name],
                ["Type", getTypeLabel(selectedEnquiry.enquiry_type)],
                ["Email", <a href={`mailto:${selectedEnquiry.email}`} className="text-primary hover:underline">{selectedEnquiry.email}</a>],
                ["Phone", selectedEnquiry.phone && <a href={`tel:${selectedEnquiry.phone}`} className="text-primary hover:underline">{selectedEnquiry.phone}</a>],
                ...(selectedEnquiry.user_id ? [["Account", <UserLink id={selectedEnquiry.user_id} />] as [string, React.ReactNode]] : []),
              ]}
            />
            <MessageBody>{selectedEnquiry.message}</MessageBody>
            <div className="mt-6 flex flex-wrap items-end justify-between gap-3 border-t border-border pt-5">
              <div className="space-y-1.5">
                <label htmlFor="enquiry-status" className="type-label block">Status</label>
                <AdminSelect
                  id="enquiry-status"
                  className="h-10 w-44"
                  options={statusOptions}
                  value={selectedEnquiry.status}
                  disabled={updateStatusMutation.isPending}
                  onChange={(value) => setStatus(selectedEnquiry.id, value as Enquiry["status"])}
                />
              </div>
              <Button variant="outline" onClick={() => setIsDialogOpen(false)}>Done</Button>
            </div>
          </>
        )}
      </AdminDialog>
    </AdminPage>
  );
};

export default AdminEnquiries;
