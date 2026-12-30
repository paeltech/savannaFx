import { Fragment, type MouseEvent, type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { useSupabaseSession } from "@/components/auth/SupabaseSessionProvider";
import { cn } from "@/lib/utils";
import { CTA_LABEL, DEFAULT_DESTINATION } from "./content";
import { pendingDestination, setDestination } from "./learning-path";
import { jumpTo } from "./scroll";

const isPlainClick = (e: MouseEvent) => e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;

const buttonClass = (size: "sm" | "lg" = "lg") =>
  cn(
    "inline-flex items-center justify-center whitespace-nowrap rounded-[10px] bg-primary text-center font-bold text-primary-foreground transition-colors duration-fast hover:bg-primary-hover",
    size === "lg" ? "min-h-[52px] px-7 text-base md:min-h-[56px] md:px-8 md:text-[17px]" : "min-h-[44px] px-5 text-[15px]",
  );

/** Opens signup. A destination chosen earlier on the site is kept. */
export const GetStarted = ({ size = "lg", className }: { size?: "sm" | "lg"; className?: string }) => (
  <Link
    to="/signup"
    onClick={(e) => {
      if (isPlainClick(e) && !pendingDestination()) setDestination(DEFAULT_DESTINATION);
    }}
    className={cn(buttonClass(size), className)}
  >
    {CTA_LABEL}
  </Link>
);

interface LinkProps {
  className?: string;
  children: ReactNode;
  onJump?: () => void;
  "aria-current"?: "step" | "page" | "location";
  "aria-label"?: string;
}

/** Jumps to an element on this page. */
export const JumpLink = ({ to, onJump, children, ...rest }: LinkProps & { to: string }) => (
  <a
    href={`#${to}`}
    onClick={(e) => {
      if (!isPlainClick(e)) return;
      e.preventDefault();
      onJump?.();
      jumpTo(to);
      const el = document.getElementById(to);
      if (el?.hasAttribute("tabindex")) el.focus({ preventScroll: true });
    }}
    {...rest}
  >
    {children}
  </a>
);

/** Jumps within the homepage, or opens that section from another page. */
export const ActLink = ({ to, onJump, children, ...rest }: LinkProps & { to: string }) => {
  const { pathname } = useLocation();
  if (pathname === "/") {
    return (
      <JumpLink to={to} onJump={onJump} {...rest}>
        {children}
      </JumpLink>
    );
  }
  return (
    <Link to={`/#${to}`} onClick={onJump} {...rest}>
      {children}
    </Link>
  );
};

/** "#id" targets this page. Anything else is a route. */
export const SiteLink = ({ to, onJump, children, ...rest }: LinkProps & { to: string }) =>
  to.startsWith("#") ? (
    <JumpLink to={to.slice(1)} onJump={onJump} {...rest}>
      {children}
    </JumpLink>
  ) : (
    <Link to={to} onClick={onJump} {...rest}>
      {children}
    </Link>
  );

/** Opens a member page, routing signed-out visitors through auth with the full path kept. */
export const MemberLink = ({
  to,
  via = "login",
  className,
  children,
}: {
  to: string;
  via?: "login" | "signup";
  className?: string;
  children: ReactNode;
}) => {
  const { session } = useSupabaseSession();
  const navigate = useNavigate();
  return (
    <Link
      to={to}
      className={className}
      onClick={(e) => {
        if (session || !isPlainClick(e)) return;
        e.preventDefault();
        setDestination(to);
        navigate(`/${via}`);
      }}
    >
      {children}
    </Link>
  );
};

/** The filled primary action of a section. */
export const PrimaryAction = ({ to, member, children }: { to: string; member?: boolean; children: ReactNode }) => {
  const className = cn(buttonClass(), "lp-action");
  if (member) {
    return (
      <MemberLink to={to} via="signup" className={className}>
        {children}
      </MemberLink>
    );
  }
  return (
    <SiteLink to={to} className={className}>
      {children}
    </SiteLink>
  );
};

/** Understated secondary action. */
export const TextAction = ({ to, children }: { to: string; children: ReactNode }) => (
  <SiteLink to={to} className="lp-textaction">
    <span>{children}</span>
    <ArrowRight aria-hidden="true" size={18} />
  </SiteLink>
);

/** Renders a headline with its authored line breaks. */
export const Lines = ({ lines }: { lines: string[] }) => (
  <>
    {lines.map((line, i) => (
      <Fragment key={line}>
        {i > 0 && (
          <>
            {" "}
            <br />
          </>
        )}
        {line.split(/(\S+-\S+)/).map((part, j) => (j % 2 ? <span key={j} className="whitespace-nowrap">{part}</span> : part))}
      </Fragment>
    ))}
  </>
);
