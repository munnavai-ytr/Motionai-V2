"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { ChatThread } from "@/components/chat/ChatThread";
import { Composer } from "@/components/chat/Composer";
import { ThreadSidebar } from "@/components/chat/ThreadSidebar";
import { TopBar, type MobilePane } from "@/components/chat/TopBar";
import { useActiveThread } from "@/components/chat/hooks/useActiveThread";
import { useThreads } from "@/components/chat/hooks/useThreads";
import { StagePanel } from "@/components/stage/StagePanel";
import { Sheet } from "@/components/ui/sheet";
import type { AttachmentItem, Message, Thread } from "@/lib/types";
import { cn } from "@/lib/utils";

interface ChatWorkspaceProps {
  threadId: string | null;
  initialThread?: Thread | null;
  initialMessages?: Message[];
}

export function ChatWorkspace({
  threadId,
  initialThread = null,
  initialMessages,
}: ChatWorkspaceProps) {
  const router = useRouter();
  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState(true);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [mobilePane, setMobilePane] = useState<MobilePane>("chat");

  const {
    threads,
    isLoadingThreads,
    refreshThreads,
    upsertThread,
    removeThread,
  } = useThreads();

  const handleThreadCreated = useCallback(
    (created: Thread) => {
      upsertThread(created);
      router.push(`/${created.id}`);
    },
    [upsertThread, router]
  );

  const {
    activeThread,
    messages,
    isLoadingMessages,
    isSending,
    error,
    activeSpec,
    activeAuditReport,
    activeAutoFixChanges,
    sendMessage,
  } = useActiveThread({
    threadId,
    initialThread,
    initialMessages,
    onThreadCreated: handleThreadCreated,
    onThreadUpdated: () => {
      void refreshThreads();
    },
  });

  const handleToggleSidebar = useCallback(() => {
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      setMobileSidebarOpen((prev) => !prev);
    } else {
      setDesktopSidebarOpen((prev) => !prev);
    }
  }, []);

  const handleNewChat = useCallback(() => {
    setMobileSidebarOpen(false);
    setMobilePane("chat");
    router.push("/");
  }, [router]);

  const handleDeleteThread = useCallback(
    async (targetId: string) => {
      await removeThread(targetId);
      if (targetId === threadId) {
        router.push("/");
      }
    },
    [removeThread, threadId, router]
  );

  const handleSend = useCallback(
    async (content: string, attachments: AttachmentItem[]) => {
      await sendMessage(content, attachments);
    },
    [sendMessage]
  );

  const handleSelectStarter = useCallback(
    async (prompt: string) => {
      await sendMessage(prompt, []);
    },
    [sendMessage]
  );

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <TopBar
        onToggleSidebar={handleToggleSidebar}
        mobilePane={mobilePane}
        onChangeMobilePane={setMobilePane}
      />

      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* Desktop Collapsible Sidebar */}
        {desktopSidebarOpen ? (
          <aside
            aria-label="Thread history"
            className="hidden w-[268px] shrink-0 border-r border-[var(--border-hairline)] lg:block"
          >
            <ThreadSidebar
              threads={threads}
              activeThreadId={activeThread?.id ?? threadId}
              isLoading={isLoadingThreads}
              onNewChat={handleNewChat}
              onDeleteThread={(id) => void handleDeleteThread(id)}
            />
          </aside>
        ) : null}

        {/* Mobile Drawer Sidebar */}
        <Sheet
          open={mobileSidebarOpen}
          onClose={() => setMobileSidebarOpen(false)}
          side="left"
          title="Threads"
        >
          <ThreadSidebar
            threads={threads}
            activeThreadId={activeThread?.id ?? threadId}
            isLoading={isLoadingThreads}
            onNewChat={handleNewChat}
            onDeleteThread={(id) => void handleDeleteThread(id)}
            onSelectThread={() => setMobileSidebarOpen(false)}
          />
        </Sheet>

        {/* Left / Main Pane: Chat Thread + Composer */}
        <main
          className={cn(
            "flex min-h-0 min-w-0 flex-1 flex-col bg-[var(--bg-canvas)]",
            mobilePane === "stage" ? "hidden lg:flex" : "flex"
          )}
        >
          <ChatThread
            messages={messages}
            isLoading={isLoadingMessages}
            error={error}
            onSelectStarter={(prompt) => void handleSelectStarter(prompt)}
          />

          <Composer onSend={handleSend} disabled={isSending} />
        </main>

        {/* Right Pane (desktop) / Switchable Tab View (mobile): Video Stage */}
        <div
          className={cn(
            "min-h-0 flex-col border-[var(--border-hairline)] lg:flex lg:w-[44%] lg:min-w-[360px] lg:max-w-[580px] lg:border-l",
            mobilePane === "stage" ? "flex w-full" : "hidden"
          )}
        >
          <StagePanel
            threadId={activeThread?.id ?? threadId}
            messageCount={messages.length}
            spec={activeSpec}
            auditReport={activeAuditReport}
            autoFixChanges={activeAutoFixChanges}
            isGenerating={isSending}
          />
        </div>
      </div>
    </div>
  );
}
