import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Menu, X } from "lucide-react";
import type { ThemeName } from "@shared/constants/colors";
import BrandLogo from "@/components/brand/BrandLogo";
import { useSupabaseSession } from "@/components/auth/SupabaseSessionProvider";
import NotificationDropdown from "@/components/notifications/NotificationDropdown";
import { ACTS, HEADER_LINKS, type ActId } from "@/components/landing/content";
import { loadPath, setDestination, startFor } from "@/components/landing/learning-path";
import { jumpTo, useMediaQuery } from "@/components/landing/scroll";
import { ActLink, StartLearning } from "@/components/landing/ui";
import { cn } from "@/lib/utils";
import "@/components/landing/chrome.css";

type SiteHeaderProps = {
  onOpenMenu?: () => void;
  onOpenSignup?: () => void;
  onOpenLogin?: () => void;
  /** Landing page state. Other pages get the plain header. */
  landing?: {
    theme: ThemeName;
    ground: "inside" | "default";
    solid: boolean;
    hideCta: boolean;
    current: ActId;
    marked: ActId[];
  };
};

const SiteHeader = ({ onOpenMenu, onOpenSignup, onOpenLogin, landing }: SiteHeaderProps) => {
  const { session } = useSupabaseSession();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const narrow = useMediaQuery("(max-width: 767px)");
  const [open, setOpen] = useState(false);

  // Pages outside the landing route pass placeholder callbacks, so navigate directly there.
  const owned = pathname === "/" && !!landing;
  const theme = landing?.theme ?? "dark";

  const start = () => {
    if (owned && onOpenSignup) return onOpenSignup();
    setDestination(startFor(loadPath()).to);
    navigate("/signup");
  };
  const login = () => (owned && onOpenLogin ? onOpenLogin() : navigate("/login"));

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const menuLinks = owned ? ACTS : HEADER_LINKS;

  return (
    <header
      className={cn("site-header", `theme-${theme}`)}
      data-solid={!landing || landing.solid || open}
      data-ground={landing?.ground ?? "default"}
    >
      <div className="site-header__bar">
        <Link
          to="/"
          className="site-header__logo"
          aria-label="SavannaFX home"
          onClick={(e) => {
            if (!owned) return;
            e.preventDefault();
            setOpen(false);
            jumpTo("begin");
          }}
        >
          <BrandLogo background={theme} width={narrow ? 132 : 164} label="" />
        </Link>

        <nav className="site-header__nav" aria-label="Main">
          {session
            ? null
            : HEADER_LINKS.map((l) => (
                <ActLink key={l.id} to={l.id} aria-current={landing?.current === l.id ? "step" : undefined}>
                  {l.label}
                </ActLink>
              ))}
        </nav>

        <div className="site-header__actions">
          {session ? (
            <>
              <NotificationDropdown />
              <Link to="/dashboard" className="site-header__login">
                Dashboard
              </Link>
            </>
          ) : (
            <>
              <button type="button" className="site-header__login" onClick={login}>
                Log in
              </button>
              <span className="site-header__cta" data-hidden={!!landing?.hideCta}>
                <StartLearning onStart={start} size="sm" />
              </span>
            </>
          )}
          {!session && (
            <button
              type="button"
              className="site-header__menu"
              aria-label={open ? "Close menu" : "Open menu"}
              aria-expanded={open}
              aria-controls="site-menu"
              onClick={() => {
                if (owned) onOpenMenu?.();
                setOpen((o) => !o);
              }}
            >
              {open ? <X size={22} /> : <Menu size={22} />}
            </button>
          )}
        </div>
      </div>

      {owned && (
        <div className="site-header__progress" aria-hidden="true">
          <span data-sc-progress="" />
        </div>
      )}

      {open && (
        <nav id="site-menu" className="site-menu" aria-label="Sections">
          <ul>
            {menuLinks.map((l) => (
              <li key={l.id}>
                <ActLink to={l.id} onJump={() => setOpen(false)} aria-current={landing?.current === l.id ? "step" : undefined}>
                  {l.label}
                  {landing?.marked.includes(l.id) && <span className="site-menu__mark">Chosen</span>}
                </ActLink>
              </li>
            ))}
          </ul>
          <StartLearning onStart={start} className="mt-6 w-full" />
        </nav>
      )}
    </header>
  );
};

export default SiteHeader;
