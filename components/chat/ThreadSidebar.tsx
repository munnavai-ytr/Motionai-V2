"use client";

import Link from "next/link";
import { MessageSquare, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { Thread } from "@/lib/types";
import { cn } from "@/lib/utils";

interface ThreadSidebarProps {
  threads: Thread[];
  activeThreadId: string | null;
  isLoading: boolean;
  onNewChat: () => void;
  onDeleteThread: (threadId: string) => void;
  onSelectThread?: () => void;
}

function formatRelativeTime(isoDate: string): string {
  try {
    const diffMs = Date.now() - new Date(isoDate).getTime();
    const diffMins = Math.floor(diffMs / 60_000);
    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    const diffDays = Math.floor(diffHours / 24);
    if (diffDays < 7) return `${diffDays}d ago`;
    return new Intl.DateTimeFormat(undefined, {
      month: "short",
      day: "numeric",
    }).format(new Date(isoDate));
  } catch {
    return "";
  }
}

export function ThreadSidebar({
  threads,
  activeThreadId,
  isLoading,
  onNewChat,
  onDeleteThread,
  onSelectThread,
}: ThreadSidebarProps) {
  return (
    <div className="flex h-full flex-col bg-[var(--bg-surface)]">
      <div className="p-3">
        <Button
          variant="primary"
          size="md"
          onClick={onNewChat}
          className="w-full justify-start"
        >
          <Plus className="h-4 w-4" />
          <span>New chat</span>
        </Button>
      </div>

      <div className="px-4 pb-2">
        <p className="text-xs font-medium text-[var(--text-muted)]">
          Recent threads
        </p>
      </div>

      <nav
        aria-label="Chat threads"
        className="min-h-0 flex-1 overflow-y-auto px-2 pb-4"
      >
        {isLoading ? (
          <div className="space-y-1.5 px-2">
            <Skeleton className="h-12 w-full rounded-[10px]" />
            <Skeleton className="h-12 w-full rounded-[10px]" />
            <Skeleton className="h-12 w-full rounded-[10px]" />
          </div>
        ) : threads.length === 0 ? (
          <div className="px-3 py-6 text-xs leading-relaxed text-[var(--text-muted)]">
            No saved threads yet. Send a message to start your first motion project.
          </div>
        ) : (
          <ul className="space-y-1">
            {threads.map((thread) => {
              const isActive = thread.id === activeThreadId;
              return (
                <li key={thread.id} className="group relative">
                  <Link
                    href={`/${thread.id}`}
                    onClick={onSelectThread}
                    className={cn(
                      "flex items-start gap-2.5 rounded-[10px] px-2.5 py-2 pr-8 transition-colors duration-150",
                      isActive
                        ? "bg-[var(--bg-surface-elevated)] text-[var(--text-primary)]"
                        : "text-[var(--text-secondary)] hover:bg-[var(--bg-surface-elevated)]/60 hover:text-[var(--text-primary)]"
                    )}
                  >
                    <MessageSquare
                      className={cn(
                        "mt-0.5 h-3.5 w-3.5 shrink-0",
                        isActive
                          ? "text-[var(--accent-primary)]"
                          : "text-[var(--text-muted)]"
                      )}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-medium leading-snug">
                        {thread.title}
                      </p>
                      <p className="mt-0.5 font-mono text-[11px] tabular-nums text-[var(--text-muted)]">
                        {formatRelativeTime(thread.updated_at)}
                      </p>
                    </div>
                  </Link>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      onDeleteThread(thread.id);
                    }}
                    aria-label={`Delete ${thread.title}`}
                    className="absolute top-2.5 right-2 inline-flex h-6 w-6 items-center justify-center rounded-md text-[var(--text-muted)] opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100 hover:bg-[var(--bg-surface-hover)] hover:text-red-500 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </nav>
    </div>
  );
}
