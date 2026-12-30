import React, { useEffect, useLayoutEffect, useState } from "react";
import { Link, useLocation, useNavigate, Navigate } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { ChevronRight, Clock, Menu } from "lucide-react";
import { MotionValues } from "@shared/constants/motion";
import { accessRemainingLabel, calendarDaysRemaining } from "@shared/utils/signal-payment";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import BrandLogo from "@/components/brand/BrandLogo";
import NotificationDropdown from "@/components/notifications/NotificationDropdown";
import { useAdmin } from "@/hooks/use-admin";
import { useSignalAccess } from "@/hooks/use-member-data";
import { CreateMenu, MemberAppCard } from "@/components/admin/AdminShell";
import { enterMemberView, isMemberView } from "@/lib/member-view";
import { spring, tween } from "@/lib/animations";
import { cn } from "@/lib/utils";
import AccountMenu from "./AccountMenu";
import { Tag } from "./ui";
import {
  adminBottomNav,
  adminNav,
  findNavLocation,
  isActivePath,
  memberBottomNav,
  memberNav,
  type NavGroup,
  type NavItem,
} from "./navigation";

// Each route mounts its own layout, so the last active item is kept here
// to let the indicator slide in from where it was.
let previousPath: string | null = null;

function useSlidingPath(pathname: string) {
  const [shown, setShown] = useState(previousPath ?? pathname);
  useEffect(() => {
    previousPath = pathname;
    const frame = requestAnimationFrame(() => setShown(pathname));
    return () => cancelAnimationFrame(frame);
  }, [pathname]);
  return shown;
}

const SidebarNav = ({
  groups,
  pathname,
  indicatorPath,
  indicatorId,
  adminShell,
  onNavigate,
}: {
  groups: NavGroup[];
  pathname: string;
  indicatorPath: string;
  indicatorId: string;
  adminShell: boolean;
  onNavigate?: () => void;
}) => (
  <div className="flex h-full flex-col">
    <div className="flex h-16 shrink-0 items-center gap-1 px-4">
      <Link to={adminShell ? "/admin" : "/dashboard"} onClick={onNavigate} aria-label="SavannaFX home" className="rounded-md">
        <BrandLogo width={128} label="" />
      </Link>
      {adminShell && <Tag tone="brand">Admin</Tag>}
    </div>
    <nav aria-label="Main" className="flex-1 space-y-5 overflow-y-auto px-3 pb-6 pt-3">
      {groups.map((group) => (
        <div key={group.label ?? "root"}>
          {group.label && <p className="type-overline mb-1.5 px-3 text-foreground-subtle">{group.label}</p>}
          <ul className="space-y-0.5">
            {group.items.map((item) => {
              const active = isActivePath(pathname, item.to);
              const Icon = item.icon;
              return (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "relative flex h-10 items-center gap-3 rounded-md px-3 text-sm transition-colors",
                      active ? "font-bold text-foreground" : "text-muted-foreground hover:bg-card hover:text-foreground",
                    )}
                  >
                    {isActivePath(indicatorPath, item.to) && (
                      <motion.span
                        layoutId={indicatorId}
                        transition={spring("snappy")}
                        className="absolute inset-0 rounded-md bg-surface-raised"
                      >
                        <span className="absolute inset-y-2.5 left-0 w-0.5 rounded-full bg-primary" />
                      </motion.span>
                    )}
                    <Icon aria-hidden="true" className={cn("relative h-[18px] w-[18px] shrink-0", active && "text-primary")} />
                    <span className="relative truncate">{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
    {adminShell && <MemberAppCard onNavigate={onNavigate} />}
  </div>
);

const MembershipBadge = () => {
  const { data: access } = useSignalAccess();
  if (!access?.active) return null;
  const endingSoon = access.endDate ? calendarDaysRemaining(access.endDate) <= 3 : false;
  return (
    <Link to="/dashboard/signals" className="mr-1 hidden rounded-sm sm:block">
      <Tag tone={endingSoon ? "warning" : "brand"} icon={Clock} className="h-7 px-2.5">
        {access.endDate ? `Signals: ${accessRemainingLabel(access.endDate)}` : "Signals active"}
      </Tag>
    </Link>
  );
};

const BottomNav = ({
  items,
  pathname,
  indicatorPath,
  onMenu,
}: {
  items: NavItem[];
  pathname: string;
  indicatorPath: string;
  onMenu: () => void;
}) => {
  const inMenu = !items.some((item) => isActivePath(pathname, item.to));
  const cell = "relative flex h-16 flex-1 flex-col items-center justify-center gap-1 text-[11px] transition-colors";
  const indicator = (
    <motion.span layoutId="bottom-nav" transition={spring("snappy")} className="absolute top-0 h-0.5 w-8 rounded-full bg-primary" />
  );

  return (
    <nav
      aria-label="Quick navigation"
      className="safe-area-inset-bottom fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background/95 backdrop-blur-md lg:hidden"
    >
      <div className="flex">
        {items.map((item) => {
          const active = isActivePath(pathname, item.to);
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              aria-current={active ? "page" : undefined}
              className={cn(cell, active ? "font-bold text-primary" : "text-muted-foreground")}
            >
              {isActivePath(indicatorPath, item.to) && indicator}
              <Icon aria-hidden="true" className="h-5 w-5" />
              {item.shortLabel || item.label}
            </Link>
          );
        })}
        <button type="button" onClick={onMenu} className={cn(cell, inMenu ? "font-bold text-primary" : "text-muted-foreground")}>
          {inMenu && indicator}
          <Menu aria-hidden="true" className="h-5 w-5" />
          More
        </button>
      </div>
    </nav>
  );
};

const DashboardLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();
  const { isAdmin, loading: adminLoading } = useAdmin();
  const [menuOpen, setMenuOpen] = useState(false);
  // Only the overview sends admins home. A link to a specific member page opens that page.
  if (isAdmin && location.pathname.startsWith("/dashboard/")) enterMemberView();
  const memberView = isMemberView();
  const onAdminPath = location.pathname.startsWith("/admin");
  // RequireAdmin already guards /admin, so the shell can render before useAdmin settles.
  const adminShell = onAdminPath && (isAdmin || adminLoading);
  const groups = adminShell ? adminNav : memberNav;
  const current = findNavLocation(groups, location.pathname);
  const indicatorPath = useSlidingPath(location.pathname);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get("view") !== "member") return;
    params.delete("view");
    const search = params.toString();
    navigate({ pathname: location.pathname, search: search ? `?${search}` : "" }, { replace: true });
  }, [location.pathname, location.search, navigate]);

  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [location.pathname]);

  if (!adminLoading && isAdmin && !memberView && location.pathname.startsWith("/dashboard")) {
    return <Navigate to="/admin" replace />;
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <a
        href="#main-content"
        className="sr-only z-50 rounded-md bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Skip to content
      </a>

      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-border bg-background lg:block">
        <SidebarNav
          groups={groups}
          pathname={location.pathname}
          indicatorPath={indicatorPath}
          indicatorId="side-nav"
          adminShell={adminShell}
        />
      </aside>

      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetContent side="left" className="w-72 p-0 data-[state=closed]:duration-fast data-[state=open]:duration-base">
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <SheetDescription className="sr-only">Move between sections of SavannaFX.</SheetDescription>
          <SidebarNav
            groups={groups}
            pathname={location.pathname}
            indicatorPath={location.pathname}
            indicatorId="drawer-nav"
            adminShell={adminShell}
            onNavigate={() => setMenuOpen(false)}
          />
        </SheetContent>
      </Sheet>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-border bg-background/90 px-3 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center lg:hidden">
            <Link to={adminShell ? "/admin" : "/dashboard"} aria-label="SavannaFX home" className="rounded-md">
              <BrandLogo width={120} label="" />
            </Link>
            {adminShell && <Tag tone="brand">Admin</Tag>}
          </div>
          <p className="hidden min-w-0 items-center gap-2 text-sm text-muted-foreground lg:flex">
            {adminShell && (
              <>
                <Link to="/admin" className="rounded-sm text-primary hover:text-primary-hover">Admin</Link>
                <ChevronRight aria-hidden="true" className="h-3.5 w-3.5" />
              </>
            )}
            {current?.group && (
              <>
                <span>{current.group}</span>
                <ChevronRight aria-hidden="true" className="h-3.5 w-3.5" />
              </>
            )}
            {current && current.to !== location.pathname ? (
              <>
                <Link to={current.to} className="shrink-0 rounded-sm hover:text-foreground">{current.label}</Link>
                <ChevronRight aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate text-foreground">Details</span>
              </>
            ) : (
              <span className="truncate text-foreground">{current?.label ?? "Dashboard"}</span>
            )}
          </p>
          <div className="flex items-center gap-1">
            {!adminShell && !["/dashboard", "/dashboard/signals"].includes(location.pathname) && <MembershipBadge />}
            {adminShell ? <CreateMenu /> : <NotificationDropdown />}
            <AccountMenu isAdmin={isAdmin} adminShell={adminShell} />
          </div>
        </header>

        <motion.main
          id="main-content"
          key={location.pathname}
          initial={reduceMotion ? false : { opacity: 0, y: MotionValues.distanceSmall }}
          animate={{ opacity: 1, y: 0 }}
          transition={tween("base")}
          className="mx-auto w-full max-w-[1280px] px-4 pb-28 pt-6 sm:px-6 lg:px-8 lg:pb-12 lg:pt-8"
        >
          {children}
        </motion.main>
      </div>

      <BottomNav
        items={adminShell ? adminBottomNav : memberBottomNav}
        pathname={location.pathname}
        indicatorPath={indicatorPath}
        onMenu={() => setMenuOpen(true)}
      />
    </div>
  );
};

export default DashboardLayout;
