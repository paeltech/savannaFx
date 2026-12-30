import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { BrowserRouter, Routes, Route, useLocation, useNavigationType } from "react-router-dom";
import PageLoadError from "@/components/common/PageLoadError";
import SupabaseSessionProvider, { useSupabaseSession } from "@/components/auth/SupabaseSessionProvider";
import { applyUpdateOnNavigation } from "@/lib/service-worker";
import { findRoute, loadRouteOrReload, prefetchGroup, prefetchRouteData, routes, watchLinks, type RouteEntry } from "@/lib/routes";

const Page = ({ entry, path }: { entry: RouteEntry; path: string }) => {
  const { Page: Content, Frame } = entry.loaded!;
  const content = <Content path={path} />;
  return Frame ? <Frame kind={entry.kind}>{content}</Frame> : content;
};

const elements = routes.map(({ path, entry }) => <Route key={path} path={path} element={<Page entry={entry} path={path} />} />);

/** Keeps the current page on screen until the next one's code has arrived. */
const AppRoutes = () => {
  const location = useLocation();
  const action = useNavigationType();
  const lastPath = useRef(location.pathname);
  const { session } = useSupabaseSession();
  const shown = useRef(location);
  const [, refresh] = useState(0);
  const [failed, setFailed] = useState<RouteEntry | null>(null);
  const { entry } = findRoute(location.pathname);
  if (entry.loaded) shown.current = location;
  const current = shown.current;
  const kind = findRoute(current.pathname).entry.kind;

  useLayoutEffect(() => {
    const left = lastPath.current;
    if (left === location.pathname) return;
    lastPath.current = location.pathname;
    // Leaving a page is a safe moment to pick up a newer build. Runs before
    // the next page's own effects, and skips moves within one page.
    if (findRoute(left).entry !== entry) applyUpdateOnNavigation(action);
  }, [location.pathname, action, entry]);

  useEffect(() => {
    if (entry.loaded) return;
    let active = true;
    prefetchRouteData(location.pathname);
    loadRouteOrReload(entry).then(
      () => active && refresh((n) => n + 1),
      (error) => {
        console.error(error);
        if (active) setFailed(entry);
      },
    );
    return () => {
      active = false;
    };
  }, [entry, location.pathname]);

  useEffect(() => watchLinks(), []);
  useEffect(() => prefetchGroup(kind), [kind]);

  if (failed === entry) return <PageLoadError />;
  if (!findRoute(current.pathname).entry.loaded) return null;
  // A page being left after signing out must not run its guard again.
  if (current !== location && !session && (kind === "member" || kind === "admin")) return null;
  return <Routes location={current}>{elements}</Routes>;
};

const App = () => (
  <BrowserRouter>
    <SupabaseSessionProvider>
      <AppRoutes />
    </SupabaseSessionProvider>
  </BrowserRouter>
);

export default App;
