import type {
  AuditReport,
  AutoFixChange,
  VideoPlanSummary,
  VideoSpec,
} from "@/lib/motion-kit/types";

export type MessageRole = "user" | "assistant";

export interface AttachmentItem {
  id: string;
  name: string;
  size: number;
  type: string;
  previewUrl?: string;
}

export interface MessageMetadata {
  kind?: "clarify" | "video";
  spec?: VideoSpec;
  auditReport?: AuditReport;
  autoFixChanges?: AutoFixChange[];
  summary?: VideoPlanSummary;
}

export interface Thread {
  id: string;
  user_id: string | null;
  title: string;
  created_at: string;
  updated_at: string;
}

export interface Message {
  id: string;
  thread_id: string;
  role: MessageRole;
  content: string;
  attachments: AttachmentItem[] | null;
  metadata?: MessageMetadata | null;
  created_at: string;
}

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      threads: {
        Row: {
          id: string;
          user_id: string | null;
          title: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string | null;
          title: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string | null;
          title?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      messages: {
        Row: {
          id: string;
          thread_id: string;
          role: MessageRole;
          content: string;
          attachments: AttachmentItem[] | null;
          metadata: MessageMetadata | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          thread_id: string;
          role: MessageRole;
          content: string;
          attachments?: AttachmentItem[] | null;
          metadata?: MessageMetadata | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          thread_id?: string;
          role?: MessageRole;
          content?: string;
          attachments?: AttachmentItem[] | null;
          metadata?: MessageMetadata | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "messages_thread_id_fkey";
            columns: ["thread_id"];
            isOneToOne: false;
            referencedRelation: "threads";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
