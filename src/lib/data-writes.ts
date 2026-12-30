let onWrite: (() => void) | undefined;

export const setWriteListener = (fn: () => void) => {
  onWrite = fn;
};

/** fetch for the Supabase client that reports every write, wherever it was made. */
export const observedFetch: typeof fetch = async (input, init) => {
  const response = await fetch(input, init);
  const method = (init?.method ?? (input instanceof Request ? input.method : "GET")).toUpperCase();
  if (onWrite && method !== "GET" && method !== "HEAD") {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    const write = url.includes("/functions/v1/") || (url.includes("/rest/v1/") && !url.includes("/rpc/get_"));
    if (write) onWrite();
  }
  return response;
};
