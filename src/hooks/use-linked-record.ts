import { useEffect, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import { showError } from "@/utils/toast";

/**
 * Opens one record when a list is reached with `?<param>=<id>`.
 * Pass `records` as undefined until they have loaded.
 */
export function useLinkedRecord<T>(
  param: string,
  records: T[] | undefined,
  idOf: (record: T) => string,
  open: (record: T) => void,
  what: string,
) {
  const [params, setParams] = useSearchParams();
  const id = params.get(param);
  const handlers = useRef({ idOf, open });
  handlers.current = { idOf, open };

  useEffect(() => {
    if (!id || !records) return;
    const record = records.find((candidate) => handlers.current.idOf(candidate) === id);
    if (record) handlers.current.open(record);
    else showError(`That ${what} could not be found.`);
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        next.delete(param);
        return next;
      },
      { replace: true },
    );
  }, [id, param, records, what, setParams]);
}
