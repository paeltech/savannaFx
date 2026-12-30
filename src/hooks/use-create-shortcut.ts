import { useEffect, useRef } from "react";
import { useSearchParams } from "react-router-dom";

/** Opens a page's create form when it is reached through `?new=1`. */
export function useCreateShortcut(open: () => void, ready = true) {
  const [params, setParams] = useSearchParams();
  const openRef = useRef(open);
  openRef.current = open;
  const requested = params.get("new") === "1";

  useEffect(() => {
    if (!requested || !ready) return;
    openRef.current();
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        next.delete("new");
        return next;
      },
      { replace: true },
    );
  }, [requested, ready, setParams]);
}
