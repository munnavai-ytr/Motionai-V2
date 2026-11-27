"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { runAuditAndAutoFix } from "@/lib/motion-kit/audit";
import { computeTotalDurationSeconds } from "@/lib/motion-kit/audit/rules";
import type {
  AuditReport,
  AutoFixChange,
  DirectorResult,
  VideoPlanSummary,
  VideoSpec,
} from "@/lib/motion-kit/types";
import {
  createThreadClient,
  getThreadWithMessagesClient,
  readCachedThreadMetadata,
  sendMessagePairClient,
} from "@/lib/supabase/queries";
import type {
  AttachmentItem,
  Message,
  MessageMetadata,
  Thread,
} from "@/lib/types";

interface UseActiveThreadOptions {
  threadId: string | null;
  initialThread?: Thread | null;
  initialMessages?: Message[];
  onThreadCreated?: (thread: Thread) => void;
  onThreadUpdated?: () => void;
}

export function useActiveThread({
  threadId,
  initialThread = null,
  initialMessages,
  onThreadCreated,
  onThreadUpdated,
}: UseActiveThreadOptions) {
  const [activeThread, setActiveThread] = useState<Thread | null>(initialThread);
  const [messages, setMessages] = useState<Message[]>(initialMessages ?? []);
  const [isLoadingMessages, setIsLoadingMessages] = useState<boolean>(
    Boolean(threadId && initialMessages === undefined)
  );
  const [isSending, setIsSending] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function syncThread() {
      if (!threadId) {
        await Promise.resolve();
        if (cancelled) return;
        setActiveThread(null);
        setMessages([]);
        setIsLoadingMessages(false);
        setError(null);
        return;
      }

      try {
        const result = await getThreadWithMessagesClient(threadId);
        if (cancelled) return;
        setActiveThread(result.thread);
        setMessages(result.messages);
        setError(null);
      } catch (err) {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Failed to load chat");
      } finally {
        if (!cancelled) setIsLoadingMessages(false);
      }
    }

    void syncThread();

    return () => {
      cancelled = true;
    };
  }, [threadId]);

  // Derive the active video spec + QA state from the latest assistant video message
  const latestVideoState = useMemo<{
    spec: VideoSpec | null;
    auditReport: AuditReport | null;
    autoFixChanges: AutoFixChange[];
  }>(() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      const meta = messages[i]?.metadata;
      if (meta?.spec) {
        return {
          spec: meta.spec,
          auditReport: meta.auditReport ?? null,
          autoFixChanges: meta.autoFixChanges ?? [],
        };
      }
    }
    if (threadId) {
      const cached = readCachedThreadMetadata(threadId);
      if (cached?.spec) {
        return {
          spec: cached.spec,
          auditReport: cached.auditReport ?? null,
          autoFixChanges: cached.autoFixChanges ?? [],
        };
      }
    }
    return { spec: null, auditReport: null, autoFixChanges: [] };
  }, [messages, threadId]);

  const sendMessage = useCallback(
    async (content: string, attachments: AttachmentItem[] = []) => {
      const trimmed = content.trim();
      if (!trimmed && attachments.length === 0) return;

      setIsSending(true);
      setError(null);

      let targetThreadId = threadId;
      const optimisticUserId = `optimistic-user-${Date.now()}`;

      try {
        if (!targetThreadId) {
          const created = await createThreadClient(
            trimmed || attachments[0]?.name
          );
          targetThreadId = created.id;
          setActiveThread(created);
          onThreadCreated?.(created);
        }

        // Optimistically show the user's message immediately
        const optimisticUser: Message = {
          id: optimisticUserId,
          thread_id: targetThreadId,
          role: "user",
          content: trimmed,
          attachments: attachments.length > 0 ? attachments : null,
          metadata: null,
          created_at: new Date().toISOString(),
        };

        setMessages((prev) => [...prev, optimisticUser]);

        // Call server-side Director AI planner
        const history = messages
          .slice(-8)
          .map((m) => ({ role: m.role, content: m.content }));

        const response = await fetch("/api/director", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: trimmed,
            history,
            currentSpec: latestVideoState.spec,
          }),
        });

        const payload = (await response.json()) as {
          result?: DirectorResult;
          error?: string;
        };

        if (!response.ok || !payload.result) {
          throw new Error(
            payload.error || "Director could not generate a video plan."
          );
        }

        const directorResult = payload.result;
        let assistantContent = directorResult.assistantMessage;
        let assistantMetadata: MessageMetadata | null = null;
        let threadTitleOverride: string | undefined = undefined;

        if (directorResult.kind === "video" && directorResult.spec) {
          // REQUIRED: Always run automated DOM + structural audit + autofix BEFORE displaying
          const audited = runAuditAndAutoFix(directorResult.spec);

          const summary: VideoPlanSummary = {
            title: audited.spec.title,
            aspectRatio: audited.spec.aspectRatio,
            totalDurationSeconds: computeTotalDurationSeconds(
              audited.spec.scenes
            ),
            sceneCount: audited.spec.scenes.length,
            palette: audited.spec.palette,
            mood: audited.spec.mood,
            layoutsUsed: Array.from(
              new Set(audited.spec.scenes.map((s) => s.layout))
            ),
            autoFixCount: audited.changes.length,
            errorCount: audited.report.errorCount,
            warningCount: audited.report.warningCount,
          };

          assistantMetadata = {
            kind: "video",
            spec: audited.spec,
            auditReport: audited.report,
            autoFixChanges: audited.changes,
            summary,
          };
          threadTitleOverride = audited.spec.title;
        } else {
          assistantMetadata = { kind: "clarify" };
        }

        const { userMessage, assistantMessage } = await sendMessagePairClient({
          threadId: targetThreadId,
          content: trimmed,
          attachments,
          assistantContent,
          assistantMetadata,
          threadTitleOverride,
        });

        setMessages((prev) => [
          ...prev.map((m) => (m.id === optimisticUserId ? userMessage : m)),
          assistantMessage,
        ]);

        onThreadUpdated?.();
        return targetThreadId;
      } catch (err) {
        setMessages((prev) => prev.filter((m) => m.id !== optimisticUserId));
        setError(
          err instanceof Error ? err.message : "Could not send message"
        );
        return null;
      } finally {
        setIsSending(false);
      }
    },
    [
      threadId,
      messages,
      latestVideoState.spec,
      onThreadCreated,
      onThreadUpdated,
    ]
  );

  return {
    activeThread,
    messages,
    isLoadingMessages,
    isSending,
    error,
    activeSpec: latestVideoState.spec,
    activeAuditReport: latestVideoState.auditReport,
    activeAutoFixChanges: latestVideoState.autoFixChanges,
    sendMessage,
  };
}
