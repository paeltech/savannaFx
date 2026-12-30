import type { ComponentType, ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";

export interface PageHeaderProps {
  title: ReactNode;
  description?: ReactNode;
  /** Short label above the title, such as the navigation group. */
  eyebrow?: ReactNode;
  icon?: ComponentType<{ className?: string }>;
  /** Buttons or status shown beside the title; wraps below it on small screens. */
  actions?: ReactNode;
  back?: { to: string; label: string };
  /** Extra content under the header row, such as tabs or filters. */
  children?: ReactNode;
  className?: string;
}

const PageHeader = ({ title, description, eyebrow, icon: Icon, actions, back, children, className }: PageHeaderProps) => (
  <header className={cn("mb-6 space-y-4 md:mb-8", className)}>
    {back && (
      <Link
        to={back.to}
        className="type-label inline-flex items-center gap-2 rounded-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        {back.label}
      </Link>
    )}
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex min-w-0 items-start gap-3">
        {Icon && (
          <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary-muted text-primary">
            <Icon className="h-5 w-5" />
          </span>
        )}
        <div className="min-w-0 space-y-1.5">
          {eyebrow && <p className="type-overline text-primary">{eyebrow}</p>}
          <h1 className="type-h2 text-foreground md:type-h1">{title}</h1>
          {description && <p className="type-body max-w-2xl text-muted-foreground">{description}</p>}
        </div>
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
    {children}
  </header>
);

export default PageHeader;
