import { createRoot } from "react-dom/client";
import "@/components/auth-layout/confirm-redirect";
import App from "./App.tsx";
import PageLoadError from "./components/common/PageLoadError";
import { mayHaveSession } from "./lib/auth-client";
import { findRoute, loadRouteOrReload, prefetchRoute, prefetchRouteData } from "./lib/routes";
import { registerServiceWorker } from "./lib/service-worker";
// Site styles come first so the global styles keep precedence.
import "./components/landing/chrome.css";
import "./components/landing/landing.css";
import "./fonts.css";
import "./globals.css";

const { pathname } = window.location;
const { entry } = findRoute(pathname);
// Signed-in visitors who open the homepage go straight to their dashboard.
if (entry.module === "src/pages/Index.tsx" && mayHaveSession()) prefetchRoute("/dashboard");
else prefetchRouteData(pathname);

// Render once the first page's code is here.
const root = createRoot(document.getElementById("root")!);
loadRouteOrReload(entry).then(
  () => root.render(<App />),
  (error) => {
    console.error(error);
    root.render(<PageLoadError />);
  },
);

document.documentElement.classList.add("dark");
registerServiceWorker();
