import { useEffect, useState } from "react";

import { api } from "../services/api";

/** Quantidade de alertas ainda nao resolvidos (GET /alerts?resolved=false). */
export default function useOpenAlertsCount() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let cancelled = false;
    api
      .get("/alerts", { params: { resolved: false } })
      .then(({ data }) => {
        if (!cancelled) setCount(Array.isArray(data) ? data.length : 0);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  return count;
}
