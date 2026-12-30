import { useState } from "react";
import { RiskTag, Tag } from "@/components/dashboard/ui";
import { analysisTitle, formatDate, formatPair } from "@/utils/dashboard";

type Structured = Record<string, unknown> | unknown[] | string | number | null | undefined;

export interface AnalysisContent {
  trading_pair: string;
  analysis_date: string;
  title: string;
  content: string;
  summary: string | null;
  technical_analysis: Structured;
  fundamental_analysis: Structured;
  entry_levels: Structured;
  exit_levels: Structured;
  risk_level: string | null;
  chart_image_url: string | null;
}

const humanize = (key: string) => {
  const text = key.replace(/[_-]+/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2").trim();
  return text.charAt(0).toUpperCase() + text.slice(1);
};

const show = (value: unknown): string => {
  if (value === null || value === undefined) return "—";
  if (Array.isArray(value)) return value.map(show).join(", ");
  if (typeof value === "object") {
    return Object.entries(value).map(([key, inner]) => `${humanize(key)}: ${show(inner)}`).join(" · ");
  }
  return String(value);
};

const hasContent = (value: Structured) =>
  value !== null && value !== undefined && value !== "" && (typeof value !== "object" || Object.keys(value).length > 0);

const StructuredSection = ({ title, value }: { title: string; value: Structured }) => {
  if (!hasContent(value)) return null;
  const entries = typeof value === "object" && !Array.isArray(value) ? Object.entries(value) : null;
  return (
    <section>
      <h3 className="type-h4 mb-3">{title}</h3>
      {entries ? (
        <dl className="divide-y divide-border rounded-lg bg-background px-4">
          {entries.map(([key, inner]) => (
            <div key={key} className="flex flex-col gap-1 py-3 text-sm sm:flex-row sm:justify-between sm:gap-6">
              <dt className="text-muted-foreground">{humanize(key)}</dt>
              <dd className="tabular-nums text-foreground sm:text-right">{show(inner)}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="type-body-small tabular-nums text-foreground-secondary">{show(value)}</p>
      )}
    </section>
  );
};

/** `hideHeader` is for pages that already show the title above the content. */
const AnalysisDetail = ({ analysis, hideHeader = false }: { analysis: AnalysisContent; hideHeader?: boolean }) => {
  const [chartFailed, setChartFailed] = useState(false);
  return (
    <article className="space-y-6 p-5 sm:p-7">
      {!hideHeader && (
        <header className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Tag tone="brand">{formatPair(analysis.trading_pair)}</Tag>
            <RiskTag level={analysis.risk_level} />
            <span className="type-caption ml-1 text-muted-foreground">{formatDate(analysis.analysis_date, "EEEE d MMMM yyyy")}</span>
          </div>
          <h2 className="type-h2">{analysisTitle(analysis)}</h2>
          {analysis.summary && <p className="type-body-large text-foreground-secondary">{analysis.summary}</p>}
        </header>
      )}

      {analysis.chart_image_url && !chartFailed && (
        <a href={analysis.chart_image_url} target="_blank" rel="noopener noreferrer" className="block overflow-hidden rounded-lg border border-border bg-background">
          <img
            src={analysis.chart_image_url}
            alt={`${formatPair(analysis.trading_pair)} chart. Opens full size in a new tab.`}
            decoding="async"
            className="h-auto w-full"
            onError={() => setChartFailed(true)}
          />
        </a>
      )}

      <section>
        <h3 className="type-h4 mb-3">Full analysis</h3>
        <p className="max-w-prose whitespace-pre-wrap break-words leading-7 text-foreground-secondary">{analysis.content || "No further detail was added to this analysis."}</p>
      </section>

      <StructuredSection title="Entry levels" value={analysis.entry_levels} />
      <StructuredSection title="Exit levels" value={analysis.exit_levels} />
      <StructuredSection title="Technical analysis" value={analysis.technical_analysis} />
      <StructuredSection title="Fundamental analysis" value={analysis.fundamental_analysis} />
    </article>
  );
};

export default AnalysisDetail;
