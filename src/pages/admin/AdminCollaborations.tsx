import React, { useState } from "react";
import { queryOptions, useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { queryClient as cache } from "@/lib/query-client";
import { CheckCircle2, ExternalLink, Eye, Handshake, XCircle } from "lucide-react";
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
import { safeUrl, toOptions, withAll } from "@/utils/admin";
import { formatDate } from "@/utils/dashboard";

const statusOptions = toOptions(["pending", "reviewing", "approved", "rejected", "closed"]);

interface Collaboration {
  id: string;
  user_id: string | null;
  name: string;
  email: string;
  phone: string | null;
  company: string;
  collaboration_type: string;
  website: string | null;
  subject: string;
  message: string;
  status: "pending" | "reviewing" | "approved" | "rejected" | "closed";
  created_at: string;
  updated_at: string;
}

const adminCollaborationsQuery = (statusFilter: string) =>
  queryOptions<Collaboration[]>({
    queryKey: ["admin-collaborations", statusFilter],
    queryFn: async () => {
      let query = supabase
        .from("collaborations")
        .select("*")
        .order("created_at", { ascending: false });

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
  cache.prefetchQuery(adminCollaborationsQuery("all"));
};

const AdminCollaborations: React.FC = () => {
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCollaboration, setSelectedCollaboration] = useState<Collaboration | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const queryClient = useQueryClient();

  const { data: collaborations, isLoading, isError, refetch } = useQuery(adminCollaborationsQuery(statusFilter));

  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: Collaboration["status"] }) => {
      const { error } = await supabase
        .from("collaborations")
        .update({ status })
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-collaborations"] });
      showSuccess("Collaboration status updated successfully");
      if (selectedCollaboration) {
        setSelectedCollaboration({
          ...selectedCollaboration,
          status: updateStatusMutation.variables?.status || selectedCollaboration.status,
        });
      }
    },
    onError: (error: any) => {
      showError(error.message || "Failed to update status");
    },
  });

  const filteredCollaborations = collaborations?.filter((collab) => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      collab.name.toLowerCase().includes(query) ||
      collab.email.toLowerCase().includes(query) ||
      collab.company.toLowerCase().includes(query) ||
      collab.subject.toLowerCase().includes(query) ||
      collab.message.toLowerCase().includes(query)
    );
  });

  const getTypeLabel = (type: string) => {
    const types: Record<string, string> = {
      content: "Content Creation",
      affiliate: "Affiliate",
      education: "Education",
      technology: "Technology",
      events: "Events",
      media: "Media",
      influencer: "Influencer",
      strategic: "Strategic",
      other: "Other",
    };
    return types[type] || type;
  };

  const setStatus = (id: string, status: Collaboration["status"]) => updateStatusMutation.mutate({ id, status });
  const openCollaboration = (collab: Collaboration) => {
    setSelectedCollaboration(collab);
    setIsDialogOpen(true);
  };
  useLinkedRecord("id", collaborations, (item) => item.id, openCollaboration, "collaboration");
  const rows = filteredCollaborations ?? [];
  const website = safeUrl(selectedCollaboration?.website);

  return (
    <AdminPage title="Collaborations" description="Partnership proposals from creators, educators and businesses.">
      <Toolbar>
        <FilterTabs label="Filter by status" options={withAll(statusOptions)} value={statusFilter} onChange={setStatusFilter} />
        <SearchField value={searchQuery} onChange={setSearchQuery} placeholder="Search proposals" className="md:ml-auto md:w-72" />
      </Toolbar>

      <ListState
        what="proposals"
        loading={isLoading}
        failed={isError}
        onRetry={() => refetch()}
        count={rows.length}
        onClear={searchQuery || statusFilter !== "all" ? () => { setSearchQuery(""); setStatusFilter("all"); } : undefined}
        empty={{ icon: Handshake, title: "No proposals yet", description: "Collaboration requests sent from the member app will wait here for review." }}
      >
        <DataTable
          label="Collaboration proposals"
          rows={rows}
          rowKey={(collab) => collab.id}
          onOpen={(collab) => () => openCollaboration(collab)}
          columns={[
            {
              header: "Company",
              narrow: "title",
              className: "max-w-[300px]",
              cell: (collab) => (
                <RowLink onClick={() => openCollaboration(collab)}>
                  <CellStack primary={collab.company} secondary={collab.subject} />
                </RowLink>
              ),
            },
            {
              header: "Contact",
              narrow: "wide",
              className: "max-w-[260px]",
              cell: (collab) => (
                <div className="flex items-center gap-3">
                  <Initials name={collab.name} />
                  <CellStack primary={collab.name} secondary={collab.email} />
                </div>
              ),
            },
            { header: "Type", cell: (collab) => <Tag>{getTypeLabel(collab.collaboration_type)}</Tag> },
            { header: "Received", className: "whitespace-nowrap", cell: (collab) => formatDate(collab.created_at) },
            { header: "Status", narrow: "badge", cell: (collab) => <StatusTag status={collab.status} /> },
          ]}
          actions={(collab) => (
            <>
              <RowAction icon={Eye} label="View" target={collab.company} onClick={() => openCollaboration(collab)} />
              {collab.status !== "approved" && (
                <RowAction icon={CheckCircle2} label="Approve" tone="gain" target={collab.company} onClick={() => setStatus(collab.id, "approved")} />
              )}
              {collab.status !== "rejected" && (
                <RowAction icon={XCircle} label="Reject" tone="loss" target={collab.company} onClick={() => setStatus(collab.id, "rejected")} />
              )}
            </>
          )}
        />
      </ListState>

      <AdminDialog
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        wide
        title={selectedCollaboration?.subject}
        description={`Received ${formatDate(selectedCollaboration?.created_at, "d MMM yyyy, HH:mm")}`}
      >
        {selectedCollaboration && (
          <>
            <DetailList
              items={[
                ["Company", selectedCollaboration.company],
                ["Type", getTypeLabel(selectedCollaboration.collaboration_type)],
                ["Name", selectedCollaboration.name],
                ["Email", <a href={`mailto:${selectedCollaboration.email}`} className="text-primary hover:underline">{selectedCollaboration.email}</a>],
                ["Phone", selectedCollaboration.phone && <a href={`tel:${selectedCollaboration.phone}`} className="text-primary hover:underline">{selectedCollaboration.phone}</a>],
                ...(selectedCollaboration.user_id ? [["Account", <UserLink id={selectedCollaboration.user_id} />] as [string, React.ReactNode]] : []),
                [
                  "Website",
                  website ? (
                    <a href={website} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                      {website.replace(/^https?:\/\//i, "")}
                      <ExternalLink aria-hidden="true" className="ml-1 inline h-3.5 w-3.5" />
                    </a>
                  ) : (
                    selectedCollaboration.website
                  ),
                ],
              ]}
            />
            <MessageBody>{selectedCollaboration.message}</MessageBody>
            <div className="mt-6 flex flex-wrap items-end justify-between gap-3 border-t border-border pt-5">
              <div className="space-y-1.5">
                <label htmlFor="collaboration-status" className="type-label block">Status</label>
                <AdminSelect
                  id="collaboration-status"
                  className="h-10 w-44"
                  options={statusOptions}
                  value={selectedCollaboration.status}
                  disabled={updateStatusMutation.isPending}
                  onChange={(value) => setStatus(selectedCollaboration.id, value as Collaboration["status"])}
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

export default AdminCollaborations;
