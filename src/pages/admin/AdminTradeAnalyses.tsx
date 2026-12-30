import React, { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { queryOptions, useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { queryClient as cache } from "@/lib/query-client";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { format } from "date-fns";
import { ImageOff, LineChart, Plus } from "lucide-react";
import supabase from "@/integrations/supabase/client";
import { showSuccess, showError } from "@/utils/toast";
import { useSupabaseSession } from "@/components/auth/SupabaseSessionProvider";
import { Button } from "@/components/ui/button";
import { RiskTag, SearchField, Tag } from "@/components/dashboard/ui";
import { AdminDialog, AdminPage, CellStack, DataTable, DetailActions, EditDeleteActions, ListState, RowLink, Toolbar } from "@/components/admin/ui";
import { AdminAnalysisDetail } from "@/components/admin/details";
import { AnalysisTags } from "@/components/dashboard/AnalysisPage";
import { DetailState } from "@/components/dashboard/detail";
import { AdminForm, AreaField, ChoiceField, Columns, ImageField, InputField, NumberField } from "@/components/admin/fields";
import { useCreateShortcut } from "@/hooks/use-create-shortcut";
import { adminLinks, formatUsd, toOptions } from "@/utils/admin";
import { analysisHref, analysisTitle, formatDate, formatPair, pluralize } from "@/utils/dashboard";

interface TradeAnalysis {
  id: string;
  trading_pair: string;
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
  updated_at: string;
  created_by: string | null;
}

const tradeAnalysisSchema = z.object({
  trading_pair: z.string().min(1, "Trading pair is required"),
  analysis_date: z.string().min(1, "Analysis date is required"),
  title: z.string().min(5, "Title must be at least 5 characters"),
  content: z.string().min(20, "Content must be at least 20 characters"),
  summary: z.string().optional(),
  price: z.number().min(0, "Price must be positive"),
  risk_level: z.enum(["low", "medium", "high"]).optional().nullable(),
  chart_image_url: z.string().optional().nullable(),
});

type TradeAnalysisFormValues = z.infer<typeof tradeAnalysisSchema>;

const TRADING_PAIRS = [
  "XAUUSD",
  "EURUSD",
  "GBPUSD",
  "USDJPY",
  "AUDUSD",
  "USDCAD",
  "EURGBP",
  "NZDUSD",
  "USDCHF",
  "BTCUSD",
];

const BACK = { to: "/admin/trade-analyses", label: "All analyses" };

const adminTradeAnalysesQuery = queryOptions<TradeAnalysis[]>({
  queryKey: ["admin-trade-analyses"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("trade_analyses")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) throw error;
    return data || [];
  },
});

/** Starts loading this page's data before it opens. */
export const prefetch = () => {
  cache.prefetchQuery(adminTradeAnalysesQuery);
};

const AdminTradeAnalyses: React.FC = () => {
  const { analysisId } = useParams<{ analysisId: string }>();
  const navigate = useNavigate();
  const { session } = useSupabaseSession();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedAnalysis, setSelectedAnalysis] = useState<TradeAnalysis | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const queryClient = useQueryClient();

  const form = useForm<TradeAnalysisFormValues>({
    resolver: zodResolver(tradeAnalysisSchema),
    defaultValues: {
      trading_pair: "",
      analysis_date: format(new Date(), "yyyy-MM-dd"),
      title: "",
      content: "",
      summary: "",
      price: 25.0,
      risk_level: null,
      chart_image_url: null,
    },
  });

  const uploadImage = async (file: File): Promise<string | null> => {
    try {
      setUploadingImage(true);
      const fileExt = file.name.split('.').pop();
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
      const filePath = `trade-analysis-charts/${fileName}`;

      const { error: uploadError, data } = await supabase.storage
        .from('trade-analysis-charts')
        .upload(filePath, file, {
          // Each upload has a unique name, so it can be cached for a year.
          cacheControl: '31536000',
          upsert: false
        });

      if (uploadError) {
        throw uploadError;
      }

      const { data: { publicUrl } } = supabase.storage
        .from('trade-analysis-charts')
        .getPublicUrl(filePath);

      return publicUrl;
    } catch (error: any) {
      console.error('Error uploading image:', error);
      showError(error.message || 'Failed to upload image');
      return null;
    } finally {
      setUploadingImage(false);
    }
  };

  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      showError('Please select an image file');
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      showError('Image size must be less than 5MB');
      return;
    }

    setImageFile(file);
    
    // Create preview
    const reader = new FileReader();
    reader.onloadend = () => {
      setImagePreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const removeImage = () => {
    setImageFile(null);
    setImagePreview(null);
    form.setValue('chart_image_url', null);
  };

  const { data: analyses, isLoading, isError, refetch } = useQuery(adminTradeAnalysesQuery);

  const createMutation = useMutation({
    mutationFn: async (values: TradeAnalysisFormValues) => {
      let chartImageUrl = values.chart_image_url;

      // Upload image if a new file is selected
      if (imageFile) {
        const uploadedUrl = await uploadImage(imageFile);
        if (uploadedUrl) {
          chartImageUrl = uploadedUrl;
        } else {
          throw new Error('Failed to upload chart image');
        }
      }

      const { error } = await supabase.from("trade_analyses").insert({
        trading_pair: values.trading_pair,
        analysis_date: values.analysis_date,
        title: values.title,
        content: values.content,
        summary: values.summary || null,
        price: values.price,
        risk_level: values.risk_level,
        chart_image_url: chartImageUrl,
        created_by: session?.user?.id || null,
      });

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-trade-analyses"] });
      showSuccess("Trade analysis created successfully");
      setIsDialogOpen(false);
      form.reset();
      setImageFile(null);
      setImagePreview(null);
    },
    onError: (error: any) => {
      showError(error.message || "Failed to create analysis");
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, values }: { id: string; values: TradeAnalysisFormValues }) => {
      let chartImageUrl = values.chart_image_url;

      // Upload image if a new file is selected
      if (imageFile) {
        const uploadedUrl = await uploadImage(imageFile);
        if (uploadedUrl) {
          chartImageUrl = uploadedUrl;
        } else {
          throw new Error('Failed to upload chart image');
        }
      }

      const { error } = await supabase
        .from("trade_analyses")
        .update({
          trading_pair: values.trading_pair,
          analysis_date: values.analysis_date,
          title: values.title,
          content: values.content,
          summary: values.summary || null,
          price: values.price,
          risk_level: values.risk_level,
          chart_image_url: chartImageUrl,
        })
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-trade-analyses"] });
      showSuccess("Trade analysis updated successfully");
      setIsDialogOpen(false);
      setIsEditMode(false);
      setSelectedAnalysis(null);
      form.reset();
      setImageFile(null);
      setImagePreview(null);
    },
    onError: (error: any) => {
      showError(error.message || "Failed to update analysis");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("trade_analyses").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-trade-analyses"] });
      showSuccess("Trade analysis deleted successfully");
      if (analysisId) navigate(BACK.to, { replace: true });
    },
    onError: (error: any) => {
      showError(error.message || "Failed to delete analysis");
    },
  });

  const filteredAnalyses = analyses?.filter((analysis) => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      analysis.trading_pair.toLowerCase().includes(query) ||
      analysis.title.toLowerCase().includes(query) ||
      analysis.content.toLowerCase().includes(query)
    );
  });

  const handleEdit = (analysis: TradeAnalysis) => {
    setSelectedAnalysis(analysis);
    setIsEditMode(true);
    form.reset({
      trading_pair: analysis.trading_pair,
      analysis_date: analysis.analysis_date,
      title: analysis.title,
      content: analysis.content,
      summary: analysis.summary || "",
      price: analysis.price,
      risk_level: analysis.risk_level,
      chart_image_url: analysis.chart_image_url || null,
    });
    setImagePreview(analysis.chart_image_url || null);
    setImageFile(null);
    setIsDialogOpen(true);
  };

  const handleCreate = () => {
    setIsEditMode(false);
    setSelectedAnalysis(null);
    form.reset({
      trading_pair: "",
      analysis_date: format(new Date(), "yyyy-MM-dd"),
      title: "",
      content: "",
      summary: "",
      price: 25.0,
      risk_level: null,
      chart_image_url: null,
    });
    setImageFile(null);
    setImagePreview(null);
    setIsDialogOpen(true);
  };

  const onSubmit = (values: TradeAnalysisFormValues) => {
    if (isEditMode && selectedAnalysis) {
      updateMutation.mutate({ id: selectedAnalysis.id, values });
    } else {
      createMutation.mutate(values);
    }
  };

  useCreateShortcut(handleCreate);
  const rows = filteredAnalyses ?? [];
  const current = analysisId ? analyses?.find((analysis) => analysis.id === analysisId) : undefined;
  const handleDelete = (id: string) => {
    if (confirm("Are you sure you want to delete this analysis?")) deleteMutation.mutate(id);
  };

  const list = (
    <>
      <Toolbar>
        <SearchField value={searchQuery} onChange={setSearchQuery} placeholder="Search pair, title or content" className="md:w-80" />
        {analyses && analyses.length > 0 && (
          <p className="type-body-small text-muted-foreground md:ml-auto">{pluralize(rows.length, "analysis", "analyses")}</p>
        )}
      </Toolbar>

      <ListState
        what="analyses"
        loading={isLoading}
        failed={isError}
        onRetry={() => refetch()}
        count={rows.length}
        onClear={searchQuery ? () => setSearchQuery("") : undefined}
        empty={{
          icon: LineChart,
          title: "No analysis published",
          description: "Write up a market view with its risk level and an optional chart. It will be listed here.",
          action: <Button variant="outline" onClick={handleCreate}>Write the first analysis</Button>,
        }}
      >
        <DataTable
          label="Trade analyses"
          dense
          rows={rows}
          rowKey={(analysis) => analysis.id}
          onOpen={(analysis) => adminLinks.analysis(analysis.id)}
          columns={[
            {
              header: "Analysis",
              narrow: "title",
              className: "max-w-[460px]",
              cell: (analysis) => (
                <RowLink to={adminLinks.analysis(analysis.id)}>
                  <div className="flex items-center gap-4">
                    <div className="hidden h-12 w-20 shrink-0 items-center justify-center overflow-hidden rounded-md border border-border bg-background sm:flex">
                      {analysis.chart_image_url ? (
                        <img src={analysis.chart_image_url} alt="Chart" loading="lazy" decoding="async" className="h-full w-full object-cover" />
                      ) : (
                        <ImageOff aria-label="No chart" className="h-4 w-4 text-foreground-subtle" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="mb-1.5 flex items-center gap-2">
                        <Tag tone="brand">{formatPair(analysis.trading_pair)}</Tag>
                        <span className="type-caption text-foreground-subtle sm:hidden">{analysis.chart_image_url ? "With chart" : "No chart"}</span>
                      </div>
                      <CellStack primary={analysis.title} secondary={analysis.summary} />
                    </div>
                  </div>
                </RowLink>
              ),
            },
            {
              header: "Date",
              className: "whitespace-nowrap",
              cell: (analysis) => <CellStack primary={formatDate(analysis.analysis_date)} secondary={`Added ${formatDate(analysis.created_at)}`} />,
            },
            { header: "Risk", cell: (analysis) => (analysis.risk_level ? <RiskTag level={analysis.risk_level} /> : <span className="text-foreground-subtle">—</span>) },
            { header: "Price", align: "right", className: "text-foreground", cell: (analysis) => formatUsd(analysis.price) },
          ]}
          actions={(analysis) => (
            <EditDeleteActions
              target={analysis.title}
              viewHref={adminLinks.analysis(analysis.id)}
              onEdit={() => handleEdit(analysis)}
              onDelete={() => handleDelete(analysis.id)}
            />
          )}
        />
      </ListState>
    </>
  );

  return (
    <AdminPage
      back={analysisId ? BACK : undefined}
      title={analysisId ? (current ? analysisTitle(current) : "Trade analysis") : "Trade analyses"}
      description={analysisId ? undefined : "Write and manage the market analysis members read."}
      tags={current && <AnalysisTags analysis={current} />}
      actions={
        analysisId ? (
          current && (
            <DetailActions
              memberHref={analysisHref(current.id)}
              onEdit={() => handleEdit(current)}
              onDelete={() => handleDelete(current.id)}
              deleting={deleteMutation.isPending}
            />
          )
        ) : (
          <Button onClick={handleCreate} className="font-bold">
            <Plus aria-hidden="true" /> New analysis
          </Button>
        )
      }
    >
      {analysisId ? (
        <DetailState
          what="analysis"
          icon={LineChart}
          back={BACK}
          loading={isLoading}
          failed={isError}
          onRetry={() => refetch()}
          record={current}
        >
          {(analysis) => <AdminAnalysisDetail key={analysis.id} analysis={analysis} all={analyses} />}
        </DetailState>
      ) : (
        list
      )}

      <AdminDialog
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        wide
        title={isEditMode ? "Edit analysis" : "New analysis"}
        description={isEditMode ? "Update the details of this analysis." : "Publish a market view for one instrument and date."}
      >
        <AdminForm
          form={form}
          onSubmit={form.handleSubmit(onSubmit)}
          submitLabel={isEditMode ? "Save changes" : "Publish analysis"}
          pending={createMutation.isPending || updateMutation.isPending}
          onCancel={() => {
            setIsDialogOpen(false);
            setIsEditMode(false);
            setSelectedAnalysis(null);
            form.reset();
          }}
        >
          <Columns>
            <ChoiceField name="trading_pair" label="Instrument" placeholder="Choose an instrument" options={TRADING_PAIRS.map((pair) => ({ value: pair, label: formatPair(pair) }))} />
            <InputField name="analysis_date" label="Analysis date" type="date" />
          </Columns>
          <InputField name="title" label="Title" placeholder="What is happening in this market?" />
          <AreaField name="summary" label="Summary" optional rows={2} placeholder="One or two sentences for the listing" />
          <AreaField name="content" label="Content" rows={8} placeholder="The full analysis" />
          <Columns>
            <NumberField name="price" label="Price ($)" step="0.01" />
            <ChoiceField name="risk_level" label="Risk level" noneLabel="None" options={toOptions(["low", "medium", "high"])} />
          </Columns>
          <ImageField label="Chart image" preview={imagePreview} uploading={uploadingImage} onChange={handleImageChange} onRemove={removeImage} />
        </AdminForm>
      </AdminDialog>
    </AdminPage>
  );
};

export default AdminTradeAnalyses;
