let onWrite: (() => void) | undefined;
let inFlight = 0;
let finishedAt = 0;

export const setWriteListener = (fn: () => void) => {
  onWrite = fn;
};

/** True while a write is under way, including the gap between chained writes. */
export const isWriting = () => inFlight > 0 || Date.now() - finishedAt < 2000;

/** fetch for the Supabase client that reports every write, wherever it was made. */
export const observedFetch: typeof fetch = async (input, init) => {
  const method = (init?.method ?? (input instanceof Request ? input.method : "GET")).toUpperCase();
  if (method === "GET" || method === "HEAD") return fetch(input, init);
  const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
  if (url.includes("/rpc/get_")) return fetch(input, init);
  inFlight++;
  try {
    const response = await fetch(input, init);
    if (onWrite && (url.includes("/functions/v1/") || url.includes("/rest/v1/"))) onWrite();
    return response;
  } finally {
    inFlight--;
    finishedAt = Date.now();
  }
};
