import type { ReactNode } from "react";
import { AlertTriangle, Info, ShieldAlert } from "lucide-react";
import { cn } from "@/lib/utils";

/** Wording taken from the site's existing risk disclaimer. */
const DEFAULT_RISK_TEXT =
  "Trading in financial markets involves substantial risk of loss and is not suitable for all investors. Past performance is not indicative of future results.";

const tones = {
  neutral: { icon: ShieldAlert, box: "border-border bg-card", accent: "text-muted-foreground" },
  info: { icon: Info, box: "border-info/30 bg-info-muted", accent: "text-info" },
  warning: { icon: AlertTriangle, box: "border-warning/30 bg-warning-muted", accent: "text-warning" },
} as const;

export interface RiskNoteProps {
  /** Defaults to "Risk note". Pass null to hide the title. */
  title?: ReactNode;
  /** Defaults to the standard trading risk wording. */
  children?: ReactNode;
  tone?: keyof typeof tones;
  /** "inline" drops the box for use under forms, tables and footers. */
  variant?: "panel" | "inline";
  className?: string;
}

const RiskNote = ({
  title = "Risk note",
  children = DEFAULT_RISK_TEXT,
  tone = "neutral",
  variant = "panel",
  className,
}: RiskNoteProps) => {
  const { icon: Icon, box, accent } = tones[tone];
  const inline = variant === "inline";

  return (
    <aside
      role="note"
      className={cn(
        "flex items-start gap-3",
        inline ? "type-caption gap-2" : cn("type-body-small rounded-lg border p-4", box),
        className,
      )}
    >
      <Icon aria-hidden="true" className={cn("shrink-0", inline ? "h-4 w-4" : "mt-0.5 h-4 w-4", accent)} />
      <div className={cn("min-w-0", tone === "neutral" || inline ? "text-muted-foreground" : "text-foreground-secondary")}>
        {title != null && (
          <strong className={cn("font-bold", inline ? "mr-1" : "mb-1 block", tone === "neutral" ? "text-foreground" : accent)}>
            {title}
            {inline && ":"}
          </strong>
        )}
        {children}
      </div>
    </aside>
  );
};

export default RiskNote;
