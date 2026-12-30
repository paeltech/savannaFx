import { useEffect, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import BrandLogo from "@/components/brand/BrandLogo";
import ShieldContour from "@/components/brand/ShieldContour";
import RiskNote from "@/components/common/RiskNote";
import { BRAND_SIGNATURE, TRADER_PROPOSITION } from "@/components/landing/content";
import { cn } from "@/lib/utils";

interface AuthLayoutProps {
  title: string;
  description?: ReactNode;
  /** Brand line on the image side. */
  line?: string;
  back?: { to: string; label: string };
  wide?: boolean;
  footer?: ReactNode;
  children?: ReactNode;
}

/** Split-screen frame shared by the login, signup and password screens. */
const AuthLayout = ({
  title,
  description,
  line = BRAND_SIGNATURE,
  back = { to: "/", label: "Back to home" },
  wide,
  footer,
  children,
}: AuthLayoutProps) => {
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, []);

  return (
    <div className="grid min-h-screen bg-background text-foreground lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <aside className="sticky top-0 hidden h-screen overflow-hidden border-r border-border lg:flex lg:flex-col" aria-hidden="true">
        <div className="relative px-14 pb-12 pt-12 xl:px-20">
          <BrandLogo width={176} label="" className="-ml-2.5" />
          <p className="mt-[6vh] max-w-[12ch] text-[clamp(2.5rem,min(3.8vw,6.5vh),3.75rem)] font-extrabold leading-[1.04] tracking-[-0.03em]">{line}</p>
          <p className="mt-6 max-w-[34ch] text-lg text-primary">{TRADER_PROPOSITION}</p>
        </div>
        <div className="relative min-h-0 flex-1 overflow-hidden">
          {/* Only fetched where this panel is shown. */}
          <picture>
            <source media="(min-width: 1024px)" srcSet="/scenes/terrain.webp" />
            <img alt="" decoding="async" className="absolute inset-0 h-full w-full object-cover opacity-80" />
          </picture>
          <ShieldContour
            className="absolute inset-0"
            centerX={0.5}
            centerY={0.62}
            innerSize={170}
            spacing={64}
            strokeWidth={1.25}
            opacityRange={[0.9, 0.3]}
            reveal
          />
        </div>
      </aside>

      <div className="relative flex min-h-screen flex-col overflow-hidden">
        <div className="pointer-events-none absolute right-0 top-0 h-56 w-56 opacity-60 [mask-image:radial-gradient(circle_at_100%_0,black,transparent_70%)] lg:hidden">
          <ShieldContour centerX={1} centerY={0} innerSize={120} spacing={40} strokeWidth={1.25} opacityRange={[0.7, 0.2]} />
        </div>

        <header className="relative flex items-center justify-between gap-4 px-5 pt-4 sm:px-10 lg:justify-end lg:pt-8">
          <Link to="/" aria-label="SavannaFX home" className="-ml-2 inline-flex lg:hidden">
            <BrandLogo width={132} label="" />
          </Link>
          <Link
            to={back.to}
            className="inline-flex min-h-[44px] items-center gap-2 text-sm text-foreground-secondary transition-colors duration-fast hover:text-primary"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {back.label}
          </Link>
        </header>

        <main className="relative flex flex-1 items-start justify-center px-5 pb-10 pt-8 sm:px-10 lg:items-center lg:pt-4">
          <div className={cn("w-full", wide ? "max-w-[520px]" : "max-w-[420px]")}>
            <h1 className="text-[2rem] leading-tight tracking-[-0.025em] sm:text-[2.5rem]">{title}</h1>
            {description && <p className="mt-3 text-base text-foreground-secondary sm:text-lg">{description}</p>}
            {children && <div className="mt-8">{children}</div>}
            {footer && <div className="mt-6 text-[15px] text-foreground-secondary">{footer}</div>}
          </div>
        </main>

        <footer className="relative flex flex-col gap-3 border-t border-border px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-10">
          <RiskNote variant="inline" title={null} className="max-w-[60ch] text-[13px] leading-snug" />
          <Link to="/privacy" className="shrink-0 text-[13px] text-foreground-secondary underline underline-offset-4 hover:text-primary">
            Privacy Policy
          </Link>
        </footer>
      </div>
    </div>
  );
};

export const AuthLoading = ({ label = "Loading" }: { label?: string }) => (
  <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background" role="status">
    <div className="h-10 w-10 animate-spin rounded-full border-2 border-border border-t-primary" aria-hidden="true" />
    <p className="text-muted-foreground">{label}</p>
  </div>
);

export default AuthLayout;
