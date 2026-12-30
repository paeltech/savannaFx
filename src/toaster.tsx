import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import { Toaster } from "@/components/ui/sonner";

let mounted = false;

/**
 * Toasts live outside the routed tree so they outlast the page that raised
 * them. Sonner drops anything sent before it mounts, so pages wait for this.
 */
export function mountToaster() {
  if (mounted) return;
  mounted = true;
  const host = document.createElement("div");
  document.body.prepend(host);
  const root = createRoot(host);
  flushSync(() => root.render(<Toaster />));
}
