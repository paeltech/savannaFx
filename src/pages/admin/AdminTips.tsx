import React, { useState } from "react";
import { queryOptions, useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { queryClient as cache } from "@/lib/query-client";
import { Eye, Lightbulb, Pencil, Plus, Quote } from "lucide-react";
import supabase from "@/integrations/supabase/client";
import { showSuccess, showError } from "@/utils/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Reveal } from "@/components/dashboard/motion";
import { GridSkeleton, SearchField, Tag } from "@/components/dashboard/ui";
import { AdminDialog, AdminPage, AdminSelect, DialogActions, EditDeleteActions, FilterTabs, ListState, MessageBody, RowAction, StatusTag, Toolbar } from "@/components/admin/ui";
import { Columns, SubmitActions, ToggleRow } from "@/components/admin/fields";
import { useCreateShortcut } from "@/hooks/use-create-shortcut";
import { cn } from "@/lib/utils";
import { toOptions, withAll } from "@/utils/admin";
import { formatDate, stretchedLink } from "@/utils/dashboard";

const kindOptions = toOptions(["tip", "quote"]);
const activeOptions = withAll(toOptions(["active", "inactive"]), "All statuses");

export type TradingTipContentKind = "tip" | "quote";

export interface TradingTip {
  id: string;
  title: string;
  body: string;
  content_kind: TradingTipContentKind;
  sort_order: number;
  active: boolean;
  created_at: string;
}

const emptyForm = {
  title: "",
  body: "",
  content_kind: "tip" as TradingTipContentKind,
  sort_order: 0,
  active: true,
};

const adminTradingTipsQuery = queryOptions<TradingTip[]>({
  queryKey: ["admin-trading-tips"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("trading_tips")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true });

    if (error) throw error;
    return (data || []) as TradingTip[];
  },
});

/** Starts loading this page's data before it opens. */
export const prefetch = () => {
  cache.prefetchQuery(adminTradingTipsQuery);
};

const AdminTips: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [kindFilter, setKindFilter] = useState<string>("all");
  const [activeFilter, setActiveFilter] = useState<string>("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<TradingTip | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [viewed, setViewed] = useState<TradingTip | null>(null);
  const [viewOpen, setViewOpen] = useState(false);
  const openView = (tip: TradingTip) => {
    setViewed(tip);
    setViewOpen(true);
  };
  const queryClient = useQueryClient();

  const { data: tips, isLoading, isError, refetch } = useQuery(adminTradingTipsQuery);

  const saveMutation = useMutation({
    mutationFn: async (payload: typeof form & { id?: string }) => {
      if (payload.id) {
        const { error } = await supabase
          .from("trading_tips")
          .update({
            title: payload.title.trim(),
            body: payload.body.trim(),
            content_kind: payload.content_kind,
            sort_order: payload.sort_order,
            active: payload.active,
          })
          .eq("id", payload.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("trading_tips").insert({
          title: payload.title.trim(),
          body: payload.body.trim(),
          content_kind: payload.content_kind,
          sort_order: payload.sort_order,
          active: payload.active,
        });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-trading-tips"] });
      showSuccess(editing ? "Tip updated" : "Tip created");
      setDialogOpen(false);
      setEditing(null);
      setForm(emptyForm);
    },
    onError: (error: Error) => {
      showError(error.message || "Save failed");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("trading_tips").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-trading-tips"] });
      showSuccess("Tip deleted");
    },
    onError: (error: Error) => {
      showError(
        error.message ||
          "Delete failed (tip may be referenced by a daily dispatch record — deactivate instead)"
      );
    },
  });

  const openCreate = () => {
    setEditing(null);
    const nextOrder = tips?.length ? Math.max(...tips.map((t) => t.sort_order)) + 1 : 0;
    setForm({ ...emptyForm, sort_order: nextOrder });
    setDialogOpen(true);
  };

  const openEdit = (tip: TradingTip) => {
    setEditing(tip);
    setForm({
      title: tip.title,
      body: tip.body,
      content_kind: tip.content_kind,
      sort_order: tip.sort_order,
      active: tip.active,
    });
    setDialogOpen(true);
  };

  const handleSave = () => {
    if (!form.title.trim() || !form.body.trim()) {
      showError("Title and body are required");
      return;
    }
    saveMutation.mutate(editing ? { ...form, id: editing.id } : form);
  };

  const filtered =
    tips?.filter((t) => {
      if (kindFilter !== "all" && t.content_kind !== kindFilter) return false;
      if (activeFilter === "active" && !t.active) return false;
      if (activeFilter === "inactive" && t.active) return false;
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return t.title.toLowerCase().includes(q) || t.body.toLowerCase().includes(q);
    }) ?? [];

  useCreateShortcut(openCreate, !isLoading);
  const rows = filtered ?? [];
  const kindFilters = [
    { value: "all", label: "All", count: tips?.length },
    { value: "tip", label: "Tips", count: tips?.filter((t) => t.content_kind === "tip").length },
    { value: "quote", label: "Quotes", count: tips?.filter((t) => t.content_kind === "quote").length },
  ];
  const closeDialog = () => {
    setDialogOpen(false);
    setEditing(null);
    setForm(emptyForm);
  };

  return (
    <AdminPage
      title="Tips & quotes"
      description="Short lessons shown in the app and rotated through daily tip notifications."
      actions={
        <Button onClick={openCreate} className="font-bold">
          <Plus aria-hidden="true" /> Add tip or quote
        </Button>
      }
    >
      <Toolbar>
        <FilterTabs label="Filter by kind" options={kindFilters} value={kindFilter} onChange={setKindFilter} />
        <AdminSelect label="Filter by status" options={activeOptions} value={activeFilter} onChange={setActiveFilter} className="h-[42px] w-full border-border bg-card md:w-40" />
        <SearchField value={searchQuery} onChange={setSearchQuery} placeholder="Search tips and quotes" className="md:ml-auto md:w-72" />
      </Toolbar>

      <ListState
        what="tips"
        loading={isLoading}
        failed={isError}
        onRetry={() => refetch()}
        count={rows.length}
        skeleton={<GridSkeleton />}
        onClear={searchQuery.trim() || kindFilter !== "all" || activeFilter !== "all" ? () => { setSearchQuery(""); setKindFilter("all"); setActiveFilter("all"); } : undefined}
        empty={{
          icon: Lightbulb,
          title: "No tips or quotes yet",
          description: "Add a short lesson or a quote worth remembering. Active ones rotate through the app.",
          action: <Button variant="outline" onClick={openCreate}>Add the first one</Button>,
        }}
      >
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {rows.map((tip, index) => {
            const isQuote = tip.content_kind === "quote";
            return (
              <Reveal key={tip.id} index={index}>
                <article className="group relative flex h-full flex-col rounded-xl border border-border bg-card transition-colors hover:border-border-strong">
                  <div className="flex-1 p-5">
                    <div className="flex items-center gap-2">
                      <Tag tone={isQuote ? "info" : "brand"} icon={isQuote ? Quote : Lightbulb}>{isQuote ? "Quote" : "Tip"}</Tag>
                      <StatusTag status={tip.active ? "active" : "inactive"} />
                      <span className="type-caption ml-auto tabular-nums text-foreground-subtle" title="Sort order">#{tip.sort_order}</span>
                    </div>
                    <div className={cn("mt-4", !tip.active && "opacity-60")}>
                      <h2 className="type-h4 break-words transition-colors group-hover:text-primary">
                        <button type="button" onClick={() => openView(tip)} className={cn("text-left", stretchedLink)}>{tip.title}</button>
                      </h2>
                      <p className={cn("type-body-small mt-2 line-clamp-5 whitespace-pre-line break-words text-foreground-secondary", isQuote && "border-l-2 border-border-strong pl-3")}>
                        {tip.body}
                      </p>
                    </div>
                  </div>
                  <div className="relative flex items-center justify-between gap-2 border-t border-border py-1.5 pl-5 pr-2">
                    <span className="type-caption hidden text-foreground-subtle xl:block">{formatDate(tip.created_at)}</span>
                    <div className="ml-auto flex">
                      <RowAction icon={Eye} label="View" target={tip.title} onClick={() => openView(tip)} />
                      <EditDeleteActions
                        target={tip.title}
                        onEdit={() => openEdit(tip)}
                        onDelete={() => {
                          if (window.confirm("Delete this tip? If it is linked to a dispatch log, delete may fail — prefer setting inactive.")) {
                            deleteMutation.mutate(tip.id);
                          }
                        }}
                      />
                    </div>
                  </div>
                </article>
              </Reveal>
            );
          })}
        </div>
      </ListState>

      <AdminDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        title={editing ? "Edit tip or quote" : "Add tip or quote"}
        description="Inactive items are hidden from the app but stay saved here."
      >
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="tip-title" className="type-label">Title</Label>
            <Input id="tip-title" className="h-11" value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} placeholder="Short headline" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="tip-body" className="type-label">Body</Label>
            <Textarea id="tip-body" rows={5} value={form.body} onChange={(e) => setForm((f) => ({ ...f, body: e.target.value }))} placeholder="Full tip or quote text" />
          </div>
          <Columns>
            <div className="space-y-1.5">
              <Label htmlFor="tip-kind" className="type-label">Kind</Label>
              <AdminSelect
                id="tip-kind"
                className="h-11 w-full"
                options={kindOptions}
                value={form.content_kind}
                onChange={(v) => setForm((f) => ({ ...f, content_kind: v as TradingTipContentKind }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="tip-order" className="type-label">Sort order</Label>
              <Input
                id="tip-order"
                type="number"
                className="h-11"
                value={form.sort_order}
                onChange={(e) => setForm((f) => ({ ...f, sort_order: parseInt(e.target.value, 10) || 0 }))}
              />
            </div>
          </Columns>
          <ToggleRow control={<Switch id="tip-active" checked={form.active} onCheckedChange={(c) => setForm((f) => ({ ...f, active: c }))} />}>
            <Label htmlFor="tip-active" className="type-label">Active</Label>
            <p className="type-caption text-muted-foreground">Visible in the app and eligible for daily rotation.</p>
          </ToggleRow>
        </div>
        <SubmitActions submitLabel="Save" pending={saveMutation.isPending} onCancel={closeDialog} onSubmit={handleSave} />
      </AdminDialog>

      <AdminDialog
        open={viewOpen}
        onOpenChange={setViewOpen}
        title={viewed?.title}
        description={viewed ? `${viewed.content_kind === "quote" ? "Quote" : "Tip"} · Added ${formatDate(viewed.created_at)} · Order #${viewed.sort_order}` : ""}
      >
        {viewed && (
          <>
            <StatusTag status={viewed.active ? "active" : "inactive"} />
            <MessageBody>{viewed.body}</MessageBody>
            <DialogActions>
              <Button variant="ghost" onClick={() => setViewOpen(false)}>Close</Button>
              <Button variant="outline" onClick={() => { setViewOpen(false); openEdit(viewed); }}>
                <Pencil aria-hidden="true" /> Edit
              </Button>
            </DialogActions>
          </>
        )}
      </AdminDialog>
    </AdminPage>
  );
};

export default AdminTips;
