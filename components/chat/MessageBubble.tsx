"use client";

import Markdown from "react-markdown";
import { Clapperboard, Paperclip } from "lucide-react";
import type { Message } from "@/lib/types";
import { cn } from "@/lib/utils";

interface MessageBubbleProps {
  message: Message;
}

function formatMessageTime(isoDate: string): string {
  try {
    return new Intl.DateTimeFormat(undefined, {
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date(isoDate));
  } catch {
    return "";
  }
}

function isSafeHref(href?: string): boolean {
  if (!href) return false;
  return (
    href.startsWith("https://") ||
    href.startsWith("http://") ||
    href.startsWith("/")
  );
}

export function MessageBubble({ message }: MessageBubbleProps) {
  const isUser = message.role === "user";
  const timeLabel = formatMessageTime(message.created_at);

  if (isUser) {
    return (
      <div className="flex justify-end">
        <div className="flex max-w-[82%] flex-col items-end gap-1.5 sm:max-w-[74%]">
          <div className="rounded-[14px] rounded-br-[4px] border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] px-4 py-2.5 text-[15px] leading-relaxed text-[var(--text-primary)]">
            {message.attachments && message.attachments.length > 0 ? (
              <div className="mb-2 flex flex-wrap gap-1.5">
                {message.attachments.map((file) => (
                  <span
                    key={file.id}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-0.5 text-xs text-[var(--text-secondary)]"
                  >
                    <Paperclip className="h-3 w-3 shrink-0" />
                    <span className="max-w-[160px] truncate">{file.name}</span>
                  </span>
                ))}
              </div>
            ) : null}

            {message.content ? (
              <p className="whitespace-pre-wrap break-words">{message.content}</p>
            ) : null}
          </div>

          {timeLabel ? (
            <span className="px-1 font-mono text-[11px] tabular-nums text-[var(--text-muted)]">
              {timeLabel}
            </span>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-start gap-3">
      <div
        aria-hidden="true"
        className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--accent-primary)]"
      >
        <Clapperboard className="h-3.5 w-3.5" />
      </div>

      <div className="min-w-0 flex-1 space-y-1">
        <div className={cn("kf-markdown break-words")}>
          <Markdown
            components={{
              a: ({ href, children }) =>
                isSafeHref(href) ? (
                  <a href={href} target="_blank" rel="noopener noreferrer">
                    {children}
                  </a>
                ) : (
                  <span>{children}</span>
                ),
            }}
          >
            {message.content}
          </Markdown>
        </div>

        {timeLabel ? (
          <p className="font-mono text-[11px] tabular-nums text-[var(--text-muted)]">
            {timeLabel}
          </p>
        ) : null}
      </div>
    </div>
  );
}
