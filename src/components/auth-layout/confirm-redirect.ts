import { clearDestination, restoreDestination } from "@/components/landing/learning-path";

// The signup confirmation link opens /dashboard, usually in a new tab with
// empty sessionStorage. Seed the remembered destination before the session
// provider handles SIGNED_IN.
const hash = new URLSearchParams(window.location.hash.slice(1));
if (hash.get("type") === "signup" && hash.get("access_token")) {
  restoreDestination();
  clearDestination();
}
