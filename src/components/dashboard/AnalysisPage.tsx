import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { Loader2, Lock, ShieldCheck } from "lucide-react";
import AnalysisDetail from "@/components/dashboard/AnalysisDetail";
import { DetailCard, DetailLayout, FactList, RelatedLinks } from "@/components/dashboard/detail";
import { ArrowLink, IconTile, RiskTag, Tag } from "@/components/dashboard/ui";
import { Button } from "@/components/ui/button";
import { useLatestAnalyses, type AnalysisPreview, type AnalysisRecord } from "@/hooks/use-member-data";
import { adminLinks } from "@/utils/admin";
import { analysisHref, analysisTitle, formatDate, formatPair } from "@/utils/dashboard";

export const AnalysisTags = ({ analysis }: { analysis: AnalysisPreview }) => (
  <div className="flex flex-wrap items-center gap-2">
    <Tag tone="brand">{formatPair(analysis.trading_pair)}</Tag>
    <RiskTag level={analysis.risk_level} />
    <span className="type-caption ml-1 text-muted-foreground">{formatDate(analysis.analysis_date, "EEEE d MMMM yyyy")}</span>
  </div>
);

export const AnalysisBody = ({ analysis }: { analysis: AnalysisRecord }) => (
  <div className="rounded-xl border border-border bg-card">
    {analysis.summary && (
      <p className="type-body-large mx-5 whitespace-pre-line break-words border-b border-border py-5 text-foreground-secondary sm:mx-7 sm:py-6">
        {analysis.summary.trim()}
      </p>
    )}
    <AnalysisDetail key={analysis.id} analysis={analysis} hideHeader />
  </div>
);

export const MoreAnalyses = ({
  current,
  items,
  href,
}: {
  current: string;
  items: AnalysisPreview[];
  href: (id: string) => string;
}) => {
  const others = items.filter((item) => item.id !== current).slice(0, 4);
  if (!others.length) return null;
  return (
    <DetailCard title="More analysis">
      <RelatedLinks
        items={others.map((item) => ({
          to: href(item.id),
          title: analysisTitle(item),
          meta: `${formatPair(item.trading_pair)} · ${formatDate(item.analysis_date)}`,
        }))}
      />
    </DetailCard>
  );
};

const usd = (value: number) => `$${Number(value).toFixed(2)}`;

/** One analysis in the member app. Full content shows only to buyers and admins. */
const AnalysisPage = ({
  analysis,
  purchase,
  isAdmin,
  purchasing,
  onPurchase,
}: {
  analysis: AnalysisRecord;
  purchase?: { purchased_at: string; amount_paid: number };
  isAdmin: boolean;
  purchasing: boolean;
  onPurchase: () => void;
}) => {
  const { data: latest } = useLatestAnalyses(6);
  const canRead = !!purchase || isAdmin;

  return (
    <DetailLayout
      aside={
        <>
          <DetailCard title="About this analysis">
            <FactList
              items={[
                ["Instrument", formatPair(analysis.trading_pair)],
                ["Date", formatDate(analysis.analysis_date)],
                ["Risk", analysis.risk_level && <RiskTag level={analysis.risk_level} />],
                ["Chart", analysis.chart_image_url ? "Included" : "Not included"],
                ["Price", isAdmin && !purchase && usd(analysis.price)],
                ["Purchased", purchase && formatDate(purchase.purchased_at)],
                ["Paid", purchase && usd(purchase.amount_paid)],
              ]}
            />
            {isAdmin && (
              <div className="mt-5 space-y-3 border-t border-border pt-4">
                {!purchase && (
                  <p className="type-caption flex items-start gap-2 text-muted-foreground">
                    <ShieldCheck aria-hidden="true" className="h-4 w-4 shrink-0 text-primary" />
                    You can read this as an admin. Members purchase it first.
                  </p>
                )}
                <ArrowLink to={adminLinks.analysis(analysis.id)}>Manage in admin</ArrowLink>
              </div>
            )}
          </DetailCard>
          <MoreAnalyses current={analysis.id} items={latest ?? []} href={analysisHref} />
        </>
      }
    >
      {canRead ? (
        <AnalysisBody analysis={analysis} />
      ) : (
        <DetailCard className="sm:p-8">
          {analysis.summary && (
            <p className="type-body-large mb-6 whitespace-pre-line break-words border-b border-border pb-6 text-foreground-secondary">
              {analysis.summary.trim()}
            </p>
          )}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
            <IconTile icon={Lock} />
            <div className="min-w-0 flex-1">
              <h2 className="type-h3">Unlock the full analysis</h2>
              <p className="type-body-small mt-1.5 max-w-md text-muted-foreground">
                {analysis.chart_image_url
                  ? "Your purchase opens the full write-up and its chart, and keeps them in My analyses."
                  : "Your purchase opens the full write-up and keeps it in My analyses."}
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-4">
                <span className="type-numeric-large">{usd(analysis.price)}</span>
                <Button size="lg" onClick={onPurchase} disabled={purchasing} className="font-bold">
                  {purchasing && <Loader2 aria-hidden="true" className="animate-spin" />}
                  {purchasing ? "Processing…" : "Purchase"}
                </Button>
                <Button asChild variant="ghost" className="text-muted-foreground">
                  <Link to="/dashboard/trade-analysis">Browse more</Link>
                </Button>
              </div>
            </div>
          </div>
        </DetailCard>
      )}
    </DetailLayout>
  );
};

export default AnalysisPage;
