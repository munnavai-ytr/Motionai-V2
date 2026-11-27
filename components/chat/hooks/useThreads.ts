"use client";

import { useCallback, useEffect, useState } from "react";
import {
  deleteThreadClient,
  listThreadsClient,
} from "@/lib/supabase/queries";
import type { Thread } from "@/lib/types";

export function useThreads(initialThreads?: Thread[]) {
  const [threads, setThreads] = useState<Thread[]>(initialThreads ?? []);
  const [isLoadingThreads, setIsLoadingThreads] = useState<boolean>(
    initialThreads === undefined
  );
  const [threadsError, setThreadsError] = useState<string | null>(null);

  const refreshThreads = useCallback(async () => {
    try {
      setThreadsError(null);
      const list = await listThreadsClient();
      setThreads(list);
    } catch (err) {
      setThreadsError(
        err instanceof Error ? err.message : "Failed to load threads"
      );
    } finally {
      setIsLoadingThreads(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadInitial() {
      try {
        const list = await listThreadsClient();
        if (cancelled) return;
        setThreads(list);
        setThreadsError(null);
      } catch (err) {
        if (cancelled) return;
        setThreadsError(
          err instanceof Error ? err.message : "Failed to load threads"
        );
      } finally {
        if (!cancelled) setIsLoadingThreads(false);
      }
    }

    void loadInitial();

    return () => {
      cancelled = true;
    };
  }, []);

  const upsertThread = useCallback((thread: Thread) => {
    setThreads((prev) => {
      const without = prev.filter((item) => item.id !== thread.id);
      return [thread, ...without];
    });
  }, []);

  const removeThread = useCallback(async (threadId: string) => {
    setThreads((prev) => prev.filter((item) => item.id !== threadId));
    try {
      await deleteThreadClient(threadId);
    } catch (err) {
      setThreadsError(
        err instanceof Error ? err.message : "Failed to delete thread"
      );
    }
  }, []);

  return {
    threads,
    isLoadingThreads,
    threadsError,
    refreshThreads,
    upsertThread,
    removeThread,
  };
}
