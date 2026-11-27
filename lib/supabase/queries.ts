import { DEFAULT_THREAD_TITLE } from "@/lib/constants";
import { createClient as createBrowserSupabase } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import type {
  AttachmentItem,
  Message,
  MessageMetadata,
  Thread,
} from "@/lib/types";

const LOCAL_THREADS_KEY = "kinoframe-local-threads";
const LOCAL_MESSAGES_KEY = "kinoframe-local-messages";
const LOCAL_SPEC_CACHE_KEY = "kinoframe-thread-metadata-cache";

function generateUuid(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function deriveThreadTitle(firstMessage: string): string {
  const cleaned = firstMessage.trim().replace(/\s+/g, " ");
  if (!cleaned) return DEFAULT_THREAD_TITLE;
  return cleaned.length > 48 ? `${cleaned.slice(0, 48).trimEnd()}…` : cleaned;
}

function readLocalThreads(): Thread[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_THREADS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Thread[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalThreads(threads: Thread[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LOCAL_THREADS_KEY, JSON.stringify(threads));
  } catch {
    // Ignore storage quota errors
  }
}

function readLocalMessages(threadId: string): Message[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_MESSAGES_KEY);
    if (!raw) return [];
    const all = JSON.parse(raw) as Record<string, Message[]>;
    return Array.isArray(all[threadId]) ? all[threadId] : [];
  } catch {
    return [];
  }
}

function writeLocalMessages(threadId: string, messages: Message[]): void {
  if (typeof window === "undefined") return;
  try {
    const raw = window.localStorage.getItem(LOCAL_MESSAGES_KEY);
    const all: Record<string, Message[]> = raw ? JSON.parse(raw) : {};
    all[threadId] = messages;
    window.localStorage.setItem(LOCAL_MESSAGES_KEY, JSON.stringify(all));
  } catch {
    // Ignore storage quota errors
  }
}

export function cacheThreadMetadata(
  threadId: string,
  metadata: MessageMetadata | null | undefined
): void {
  if (typeof window === "undefined" || !metadata?.spec) return;
  try {
    const raw = window.localStorage.getItem(LOCAL_SPEC_CACHE_KEY);
    const cache: Record<string, MessageMetadata> = raw ? JSON.parse(raw) : {};
    cache[threadId] = metadata;
    window.localStorage.setItem(LOCAL_SPEC_CACHE_KEY, JSON.stringify(cache));
  } catch {
    // Ignore storage quota errors
  }
}

export function readCachedThreadMetadata(
  threadId: string
): MessageMetadata | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(LOCAL_SPEC_CACHE_KEY);
    if (!raw) return null;
    const cache = JSON.parse(raw) as Record<string, MessageMetadata>;
    return cache[threadId] ?? null;
  } catch {
    return null;
  }
}

function stripAttachmentBlobUrls(
  attachments?: AttachmentItem[] | null
): AttachmentItem[] | null {
  if (!attachments || attachments.length === 0) return null;
  return attachments.map(({ id, name, size, type }) => ({
    id,
    name,
    size,
    type,
  }));
}

export async function listThreadsClient(): Promise<Thread[]> {
  if (!isSupabaseConfigured()) {
    return readLocalThreads().sort(
      (a, b) =>
        new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
    );
  }

  const supabase = createBrowserSupabase();
  const { data, error } = await supabase
    .from("threads")
    .select("*")
    .order("updated_at", { ascending: false });

  if (error) {
    throw new Error(error.message);
  }
  return (data ?? []) as Thread[];
}

export async function getThreadWithMessagesClient(threadId: string): Promise<{
  thread: Thread | null;
  messages: Message[];
}> {
  if (!isSupabaseConfigured()) {
    const thread =
      readLocalThreads().find((item) => item.id === threadId) ?? null;
    const messages = readLocalMessages(threadId);
    return { thread, messages };
  }

  const supabase = createBrowserSupabase();
  const [{ data: threadData, error: threadError }, { data: messagesData, error: messagesError }] =
    await Promise.all([
      supabase.from("threads").select("*").eq("id", threadId).maybeSingle(),
      supabase
        .from("messages")
        .select("*")
        .eq("thread_id", threadId)
        .order("created_at", { ascending: true }),
    ]);

  if (threadError) {
    throw new Error(threadError.message);
  }
  if (messagesError) {
    throw new Error(messagesError.message);
  }

  return {
    thread: (threadData as Thread | null) ?? null,
    messages: (messagesData ?? []) as Message[],
  };
}

export async function createThreadClient(initialPrompt?: string): Promise<Thread> {
  const title = initialPrompt
    ? deriveThreadTitle(initialPrompt)
    : DEFAULT_THREAD_TITLE;

  if (!isSupabaseConfigured()) {
    const now = new Date().toISOString();
    const newThread: Thread = {
      id: generateUuid(),
      user_id: null,
      title,
      created_at: now,
      updated_at: now,
    };
    const existing = readLocalThreads();
    writeLocalThreads([newThread, ...existing]);
    return newThread;
  }

  const supabase = createBrowserSupabase();
  const { data, error } = await supabase
    .from("threads")
    .insert({ title })
    .select("*")
    .single();

  if (error) {
    throw new Error(error.message);
  }
  return data as Thread;
}

export async function sendMessagePairClient(params: {
  threadId: string;
  content: string;
  attachments?: AttachmentItem[];
  assistantContent: string;
  assistantMetadata?: MessageMetadata | null;
  threadTitleOverride?: string;
}): Promise<{ userMessage: Message; assistantMessage: Message }> {
  const sanitizedAttachments = stripAttachmentBlobUrls(params.attachments);
  const assistantText = params.assistantContent;
  const assistantMetadata = params.assistantMetadata ?? null;

  if (assistantMetadata?.spec) {
    cacheThreadMetadata(params.threadId, assistantMetadata);
  }

  if (!isSupabaseConfigured()) {
    const nowUser = new Date().toISOString();
    const userMessage: Message = {
      id: generateUuid(),
      thread_id: params.threadId,
      role: "user",
      content: params.content,
      attachments: sanitizedAttachments,
      metadata: null,
      created_at: nowUser,
    };
    const nowAssistant = new Date(Date.now() + 5).toISOString();
    const assistantMessage: Message = {
      id: generateUuid(),
      thread_id: params.threadId,
      role: "assistant",
      content: assistantText,
      attachments: null,
      metadata: assistantMetadata,
      created_at: nowAssistant,
    };

    const existingMessages = readLocalMessages(params.threadId);
    writeLocalMessages(params.threadId, [
      ...existingMessages,
      userMessage,
      assistantMessage,
    ]);

    const threads = readLocalThreads();
    const updatedThreads = threads.map((t) =>
      t.id === params.threadId
        ? {
            ...t,
            title:
              params.threadTitleOverride ??
              (t.title === DEFAULT_THREAD_TITLE
                ? deriveThreadTitle(params.content)
                : t.title),
            updated_at: nowAssistant,
          }
        : t
    );
    writeLocalThreads(updatedThreads);

    return { userMessage, assistantMessage };
  }

  const supabase = createBrowserSupabase();

  const { data: userMessageData, error: userError } = await supabase
    .from("messages")
    .insert({
      thread_id: params.threadId,
      role: "user",
      content: params.content,
      attachments: sanitizedAttachments,
    })
    .select("*")
    .single();

  if (userError) {
    throw new Error(userError.message);
  }

  let assistantMessageData: Message | null = null;
  const { data: withMeta, error: assistantError } = await supabase
    .from("messages")
    .insert({
      thread_id: params.threadId,
      role: "assistant",
      content: assistantText,
      attachments: null,
      metadata: assistantMetadata,
    })
    .select("*")
    .single();

  if (assistantError) {
    // Graceful fallback if 0002_add_message_metadata.sql has not been applied yet
    if (assistantError.message.toLowerCase().includes("metadata")) {
      const { data: withoutMeta, error: retryError } = await supabase
        .from("messages")
        .insert({
          thread_id: params.threadId,
          role: "assistant",
          content: assistantText,
          attachments: null,
        })
        .select("*")
        .single();
      if (retryError) {
        throw new Error(retryError.message);
      }
      assistantMessageData = {
        ...(withoutMeta as Message),
        metadata: assistantMetadata,
      };
    } else {
      throw new Error(assistantError.message);
    }
  } else {
    assistantMessageData = withMeta as Message;
  }

  if (params.threadTitleOverride) {
    await supabase
      .from("threads")
      .update({
        title: params.threadTitleOverride,
        updated_at: new Date().toISOString(),
      })
      .eq("id", params.threadId);
  } else {
    await supabase
      .from("threads")
      .update({
        title: deriveThreadTitle(params.content),
        updated_at: new Date().toISOString(),
      })
      .eq("id", params.threadId)
      .eq("title", DEFAULT_THREAD_TITLE);
  }

  return {
    userMessage: userMessageData as Message,
    assistantMessage: assistantMessageData,
  };
}

export async function deleteThreadClient(threadId: string): Promise<void> {
  if (!isSupabaseConfigured()) {
    const remaining = readLocalThreads().filter((t) => t.id !== threadId);
    writeLocalThreads(remaining);
    if (typeof window !== "undefined") {
      try {
        const raw = window.localStorage.getItem(LOCAL_MESSAGES_KEY);
        if (raw) {
          const all = JSON.parse(raw) as Record<string, Message[]>;
          delete all[threadId];
          window.localStorage.setItem(LOCAL_MESSAGES_KEY, JSON.stringify(all));
        }
      } catch {
        // Ignore storage errors
      }
    }
    return;
  }

  const supabase = createBrowserSupabase();
  const { error } = await supabase.from("threads").delete().eq("id", threadId);
  if (error) {
    throw new Error(error.message);
  }
}
