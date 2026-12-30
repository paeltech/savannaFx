import type { MouseEvent, ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useSupabaseSession } from "@/components/auth/SupabaseSessionProvider";
import { cn } from "@/lib/utils";
import { CTA_LABEL, type ActId } from "./content";
import { setDestination } from "./learning-path";
import { jumpTo } from "./scroll";

const isPlainClick = (e: MouseEvent) => e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;

/** The page's single call to action. */
export const StartLearning = ({
  onStart,
  size = "lg",
  className,
}: {
  onStart: () => void;
  size?: "sm" | "lg";
  className?: string;
}) => (
  <Link
    to="/signup"
    onClick={(e) => {
      if (!isPlainClick(e)) return;
      e.preventDefault();
      onStart();
    }}
    className={cn(
      "inline-flex items-center justify-center whitespace-nowrap rounded-[10px] bg-primary font-bold text-primary-foreground transition-colors duration-fast hover:bg-primary-hover",
      size === "lg" ? "min-h-[52px] px-7 text-base md:min-h-[58px] md:px-9 md:text-lg" : "min-h-[44px] px-5 text-[15px]",
      className,
    )}
  >
    {CTA_LABEL}
  </Link>
);

/** Jumps within the landing page, or opens that act from another page. */
export const ActLink = ({
  to,
  className,
  children,
  onJump,
  ...rest
}: {
  to: ActId;
  className?: string;
  children: ReactNode;
  onJump?: () => void;
  "aria-current"?: "step";
  "aria-label"?: string;
}) => {
  const { pathname } = useLocation();
  if (pathname !== "/") {
    return (
      <Link to={`/#${to}`} className={className} onClick={onJump} {...rest}>
        {children}
      </Link>
    );
  }
  return (
    <a
      href={`#${to}`}
      className={className}
      onClick={(e) => {
        if (!isPlainClick(e)) return;
        e.preventDefault();
        onJump?.();
        jumpTo(to);
      }}
      {...rest}
    >
      {children}
    </a>
  );
};

/** Opens a member page, routing signed-out visitors through login with the full path kept. */
export const MemberLink = ({ to, className, children }: { to: string; className?: string; children: ReactNode }) => {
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
        navigate("/login");
      }}
    >
      {children}
    </Link>
  );
};
