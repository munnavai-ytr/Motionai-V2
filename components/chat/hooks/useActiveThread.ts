"use client";

import { useCallback, useEffect, useState } from "react";
import { PLACEHOLDER_ASSISTANT_REPLY } from "@/lib/constants";
import {
  createThreadClient,
  getThreadWithMessagesClient,
  sendMessagePairClient,
} from "@/lib/supabase/queries";
import type { AttachmentItem, Message, Thread } from "@/lib/types";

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

  const sendMessage = useCallback(
    async (content: string, attachments: AttachmentItem[] = []) => {
      const trimmed = content.trim();
      if (!trimmed && attachments.length === 0) return;

      setIsSending(true);
      setError(null);

      let targetThreadId = threadId;

      try {
        if (!targetThreadId) {
          const created = await createThreadClient(
            trimmed || attachments[0]?.name
          );
          targetThreadId = created.id;
          setActiveThread(created);
          onThreadCreated?.(created);
        }

        // Optimistic user + placeholder assistant messages
        const optimisticUser: Message = {
          id: `optimistic-user-${Date.now()}`,
          thread_id: targetThreadId,
          role: "user",
          content: trimmed,
          attachments: attachments.length > 0 ? attachments : null,
          created_at: new Date().toISOString(),
        };

        const optimisticAssistant: Message = {
          id: `optimistic-assistant-${Date.now()}`,
          thread_id: targetThreadId,
          role: "assistant",
          content: PLACEHOLDER_ASSISTANT_REPLY,
          attachments: null,
          created_at: new Date(Date.now() + 10).toISOString(),
        };

        setMessages((prev) => [...prev, optimisticUser, optimisticAssistant]);

        const { userMessage, assistantMessage } = await sendMessagePairClient({
          threadId: targetThreadId,
          content: trimmed,
          attachments,
        });

        setMessages((prev) =>
          prev.map((msg) => {
            if (msg.id === optimisticUser.id) return userMessage;
            if (msg.id === optimisticAssistant.id) return assistantMessage;
            return msg;
          })
        );

        onThreadUpdated?.();
        return targetThreadId;
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Could not send message"
        );
        return null;
      } finally {
        setIsSending(false);
      }
    },
    [threadId, onThreadCreated, onThreadUpdated]
  );

  return {
    activeThread,
    messages,
    isLoadingMessages,
    isSending,
    error,
    sendMessage,
  };
}
