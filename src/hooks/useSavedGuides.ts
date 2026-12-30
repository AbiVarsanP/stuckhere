"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { backend } from "@/lib/backend";

export type SavedGuide = {
  id: string;
  title: string;
  active_version: number;
  created_at: string;
};

export function useSavedGuides(enabled: boolean) {
  const [guides, setGuides] = useState<SavedGuide[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const requestId = useRef(0);

  const refresh = useCallback(async () => {
    const currentRequest = ++requestId.current;

    if (!enabled) {
      setGuides([]);
      setError("");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const { data, error: queryError } = await backend()
        .from("guides")
        .select("id,title,active_version,created_at")
        .order("created_at", { ascending: false });

      if (queryError) {
        throw new Error(queryError.message);
      }

      if (currentRequest === requestId.current) {
        setGuides((data ?? []) as SavedGuide[]);
      }
    } catch (err) {
      if (currentRequest === requestId.current) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load your saved guides.",
        );
      }
    } finally {
      if (currentRequest === requestId.current) {
        setLoading(false);
      }
    }
  }, [enabled]);

  useEffect(() => {
    let active = true;

    // Defer the initial refresh until after the effect has completed.
    void Promise.resolve().then(() => {
      if (active) {
        void refresh();
      }
    });

    return () => {
      active = false;
      requestId.current += 1;
    };
  }, [refresh]);

  return {
    guides,
    loading,
    error,
    refresh,
  };
}
