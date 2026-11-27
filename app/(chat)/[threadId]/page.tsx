import { ChatWorkspace } from "@/components/chat/ChatWorkspace";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import type { Message, Thread } from "@/lib/types";

interface ThreadPageProps {
  params: Promise<{ threadId: string }>;
}

export default async function ThreadPage({ params }: ThreadPageProps) {
  const { threadId } = await params;

  let initialThread: Thread | null = null;
  let initialMessages: Message[] | undefined = undefined;

  if (isSupabaseConfigured()) {
    try {
      const supabase = await createClient();
      const [{ data: threadData }, { data: messagesData }] = await Promise.all([
        supabase.from("threads").select("*").eq("id", threadId).maybeSingle(),
        supabase
          .from("messages")
          .select("*")
          .eq("thread_id", threadId)
          .order("created_at", { ascending: true }),
      ]);

      initialThread = (threadData as Thread | null) ?? null;
      initialMessages = (messagesData ?? []) as Message[];
    } catch {
      // Client workspace will gracefully recover or show error state
    }
  }

  return (
    <ChatWorkspace
      threadId={threadId}
      initialThread={initialThread}
      initialMessages={initialMessages}
    />
  );
}
