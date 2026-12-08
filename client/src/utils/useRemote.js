import { useEffect, useState } from "react";
import { getErrorMessage } from "../api/api";

/**
 * Runs `load()` and again whenever `key` (a string) changes.
 *   const { data, error, loading } = useRemote(() => getAdminStats(), "stats:0");
 * Same idea as the pages: the answer is stored with the key it belongs to,
 * so a stale answer is never shown for a new key.
 */
export function useRemote(load, key) {
  const [state, setState] = useState({ key: null, data: null, error: "" });

  useEffect(() => {
    let cancelled = false;
    load()
      .then((data) => {
        if (!cancelled) setState({ key, data, error: "" });
      })
      .catch((error) => {
        if (!cancelled) setState({ key, data: null, error: getErrorMessage(error) });
      });
    return () => {
      cancelled = true;
    };
    // `load` is a new function every render; `key` says when to reload.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const loading = state.key !== key;
  return {
    data: loading ? null : state.data,
    error: loading ? "" : state.error,
    loading,
  };
}
