import { useEffect, useRef, useState } from "react";
import type { MaybePromise } from "@/services/types";

export interface AdminData<T> {
  data: T | undefined;
  loading: boolean;
  error: unknown;
  reload: () => void;
}

/** Small service-backed resource with explicit loading, empty and error states. */
export function useAdminData<T>(key: string, load: () => MaybePromise<T>): AdminData<T> {
  const [data, setData] = useState<T>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [revision, setRevision] = useState(0);
  const loadRef = useRef(load);
  const keyRef = useRef(key);

  useEffect(() => {
    loadRef.current = load;
  }, [load]);

  useEffect(() => {
    let active = true;
    const keyChanged = keyRef.current !== key;
    keyRef.current = key;
    Promise.resolve()
      .then(() => {
        if (active) {
          // Keep rows mounted during a same-section reload so save feedback remains visible.
          if (keyChanged) setData(undefined);
          setLoading(true);
          setError(null);
        }
        return loadRef.current();
      })
      .then((value) => {
        if (!active) return;
        setData(value);
        setLoading(false);
      })
      .catch((reason: unknown) => {
        if (!active) return;
        setError(reason);
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [key, revision]);

  return { data, loading, error, reload: () => setRevision((value) => value + 1) };
}
