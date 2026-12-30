/** Registers the service worker after the first page has loaded, so precaching does not compete with it. */
export function registerServiceWorker() {
  if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return;
  const register = () => navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {});
  // Returning visitors check for updates straight away.
  const delay = navigator.serviceWorker.controller ? 0 : 4000;
  const later = () => setTimeout(register, delay);
  if (document.readyState === "complete") later();
  else window.addEventListener("load", later, { once: true });
}
