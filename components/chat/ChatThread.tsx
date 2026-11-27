"use client";

import { useEffect, useRef } from "react";
import { ArrowUpRight, Film } from "lucide-react";
import { MessageBubble } from "@/components/chat/MessageBubble";
import { Skeleton } from "@/components/ui/skeleton";
import { APP_NAME, STARTER_PROMPTS } from "@/lib/constants";
import type { Message } from "@/lib/types";

interface ChatThreadProps {
  messages: Message[];
  isLoading: boolean;
  error?: string | null;
  onSelectStarter?: (prompt: string) => void;
}

export function ChatThread({
  messages,
  isLoading,
  error,
  onSelectStarter,
}: ChatThreadProps) {
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length]);

  if (isLoading) {
    return (
      <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-6">
        <div className="mx-auto max-w-[760px] space-y-6">
          <div className="flex justify-end">
            <Skeleton className="h-12 w-60 rounded-[14px]" />
          </div>
          <div className="flex items-start gap-3">
            <Skeleton className="h-7 w-7 rounded-[8px]" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
            </div>
          </div>
          <div className="flex justify-end">
            <Skeleton className="h-10 w-44 rounded-[14px]" />
          </div>
        </div>
      </div>
    );
  }

  if (messages.length === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center overflow-y-auto px-4 py-8 sm:px-6">
        <div className="w-full max-w-[640px]">
          <div className="mb-8">
            <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-[10px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--accent-primary)]">
              <Film className="h-5 w-5" />
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-[28px] [text-wrap:balance]">
              Start a new {APP_NAME} cut
            </h1>
            <p className="mt-2 max-w-[52ch] text-sm leading-relaxed text-[var(--text-secondary)]">
              Describe the short ad, product launch, or explainer you want to build.
              Your conversation stays synced here while the live preview takes shape on the stage.
            </p>
          </div>

          {error ? (
            <div
              role="alert"
              className="mb-6 rounded-[10px] border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-500"
            >
              {error}
            </div>
          ) : null}

          <div className="grid gap-3 sm:grid-cols-3">
            {STARTER_PROMPTS.map((item) => (
              <button
                key={item.title}
                type="button"
                onClick={() => onSelectStarter?.(item.prompt)}
                className="group flex flex-col justify-between rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 text-left transition-colors duration-150 hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-elevated)] cursor-pointer"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[var(--text-primary)]">
                      {item.title}
                    </span>
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--accent-primary)]" />
                  </div>
                  <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {item.prompt}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-6">
      <div className="mx-auto max-w-[760px] space-y-6">
        {error ? (
          <div
            role="alert"
            className="rounded-[10px] border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-500"
          >
            {error}
          </div>
        ) : null}

        {messages.map((message) => (
          <MessageBubble key={message.id} message={message} />
        ))}

        <div ref={bottomRef} className="h-1" />
      </div>
    </div>
  );
}
