import { lazy, Suspense, useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Bell, Menu, X } from "lucide-react";
import BrandLogo from "@/components/brand/BrandLogo";
import { useSupabaseSession } from "@/components/auth/SupabaseSessionProvider";
import { BROKERS_PATH, HEADER_LINKS, OFFERINGS, type NavLink } from "@/components/landing/content";
import { jumpTo, useMediaQuery } from "@/components/landing/scroll";
import { ActLink, GetStarted, SiteLink } from "@/components/landing/ui";
import type { ChromeState } from "@/components/landing/use-chrome";
import { cn } from "@/lib/utils";

const HeaderNotifications = lazy(() =>
  import("@/components/notifications/HeaderNotifications").catch(() => ({ default: () => null })),
);

// Holds the bell's place while the menu loads.
const bellPlaceholder = (
  <span aria-hidden="true" className="flex h-11 w-11 items-center justify-center text-muted-foreground">
    <Bell className="h-5 w-5" />
  </span>
);

type SiteHeaderProps = {
  /** Homepage state. Other pages get the plain header. */
  landing?: ChromeState;
  /** Keeps the trader signup action out of the bar, for pages with their own audience. */
  quietCta?: boolean;
};

const SiteHeader = ({ landing, quietCta }: SiteHeaderProps) => {
  const { session } = useSupabaseSession();
  const { pathname } = useLocation();
  const narrow = useMediaQuery("(max-width: 767px)");
  const [open, setOpen] = useState(false);

  const theme = landing?.headerTheme ?? "dark";
  const links = session ? HEADER_LINKS.filter((l) => !l.act) : HEADER_LINKS;
  const close = () => setOpen(false);

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const renderLink = (l: NavLink) => {
    const here = l.to === pathname;
    const near =
      (landing && l.covers?.includes(landing.current)) || (l.act === "start" && OFFERINGS.some((o) => o.page === pathname));
    const current = here ? "page" : near ? "location" : undefined;
    return l.act ? (
      <ActLink key={l.label} to={l.act} onJump={close} aria-current={current}>
        {l.label}
      </ActLink>
    ) : (
      <SiteLink key={l.label} to={l.to} onJump={close} aria-current={current}>
        {l.label}
      </SiteLink>
    );
  };

  return (
    <header
      className={cn("site-header", `theme-${theme}`)}
      data-solid={!landing || landing.solid || open}
      data-ground={landing?.headerGround ?? "default"}
    >
      <div className="site-header__bar">
        <Link
          to="/"
          className="site-header__logo"
          aria-label="SavannaFX home"
          onClick={(e) => {
            if (!landing) return;
            e.preventDefault();
            close();
            jumpTo("begin");
          }}
        >
          <BrandLogo background={theme} width={narrow ? 124 : 164} label="" />
        </Link>

        <nav className="site-header__nav" aria-label="Main">
          {links.map(renderLink)}
        </nav>

        <div className="site-header__actions">
          {session ? (
            <>
              <Suspense fallback={bellPlaceholder}>
                <HeaderNotifications />
              </Suspense>
              <Link to="/dashboard" className="site-header__login">
                Dashboard
              </Link>
            </>
          ) : (
            <>
              {pathname !== BROKERS_PATH && (
                <Link to={BROKERS_PATH} className="site-header__brokers">
                  For brokers
                </Link>
              )}
              <Link to="/login" className="site-header__login site-header__login--bar">
                Log in
              </Link>
              {!quietCta && (
                <span className="site-header__cta">
                  <GetStarted size="sm" />
                </span>
              )}
            </>
          )}
          <button
            type="button"
            className="site-header__menu"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="site-menu"
            onClick={() => setOpen((o) => !o)}
          >
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {open && (
        <nav id="site-menu" className="site-menu" aria-label="Menu">
          <ul>
            {links.map((l) => (
              <li key={l.label}>{renderLink(l)}</li>
            ))}
            {!session && (
              <li>
                <Link to="/login" onClick={close}>
                  Log in
                </Link>
              </li>
            )}
          </ul>
          {!session && <GetStarted className="mt-6 w-full" />}
        </nav>
      )}
    </header>
  );
};

export default SiteHeader;
