"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useApp } from "@/lib/app-provider";
import type { Repository } from "@/lib/data/repository";
import { onDataChange } from "@/lib/data/events";

/**
 * Loads data from the active repository and reloads whenever data changes
 * (order placed, wishlist toggled, demo reset...) or the deps change.
 */
export function useData<T>(fetcher: (repo: Repository) => Promise<T>, deps: unknown[] = []) {
  const { repo, ready, user, mode } = useApp();
  const [state, setState] = useState<{ key: string; data?: T; error: Error | null }>({ key: "", error: null });
  const [tick, setTick] = useState(0);
  const fetchRef = useRef(fetcher);
  useLayoutEffect(() => {
    fetchRef.current = fetcher;
  });

  useEffect(() => onDataChange(() => setTick((t) => t + 1)), []);

  const key = JSON.stringify([mode, user?.id ?? null, ...deps]);

  useEffect(() => {
    if (!ready) return;
    let alive = true;
    fetchRef
      .current(repo)
      .then((d) => alive && setState({ key, data: d, error: null }))
      .catch((e) => alive && setState((s) => ({ key, data: s.data, error: e instanceof Error ? e : new Error(String(e)) })));
    return () => {
      alive = false;
    };
  }, [ready, repo, key, tick]);

  const current = state.key === key;
  return {
    data: current ? state.data : undefined,
    error: current ? state.error : null,
    loading: !ready || !current,
    reload: () => setTick((t) => t + 1),
  };
}
