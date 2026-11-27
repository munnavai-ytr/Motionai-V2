"use client";

import { FileVideo, Image as ImageIcon, Paperclip, X } from "lucide-react";
import type { AttachmentItem } from "@/lib/types";

interface AttachmentTrayProps {
  attachments: AttachmentItem[];
  onRemove: (id: string) => void;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(0)} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}

export function AttachmentTray({ attachments, onRemove }: AttachmentTrayProps) {
  if (attachments.length === 0) return null;

  return (
    <div
      aria-label="Pending attachments"
      className="flex flex-wrap items-center gap-2 border-b border-[var(--border-hairline)] px-3 py-2.5"
    >
      {attachments.map((file) => {
        const isImage = file.type.startsWith("image/");
        const isVideo = file.type.startsWith("video/");

        return (
          <div
            key={file.id}
            className="group flex max-w-[210px] items-center gap-2 rounded-[10px] border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] py-1.5 pr-1.5 pl-2"
          >
            {isImage && file.previewUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={file.previewUrl}
                alt={file.name}
                referrerPolicy="no-referrer"
                className="h-7 w-7 shrink-0 rounded-[6px] object-cover"
              />
            ) : (
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] bg-[var(--bg-surface)] text-[var(--text-secondary)]">
                {isImage ? (
                  <ImageIcon className="h-3.5 w-3.5" />
                ) : isVideo ? (
                  <FileVideo className="h-3.5 w-3.5" />
                ) : (
                  <Paperclip className="h-3.5 w-3.5" />
                )}
              </div>
            )}

            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-medium text-[var(--text-primary)]">
                {file.name}
              </p>
              <p className="font-mono text-[10px] tabular-nums text-[var(--text-muted)]">
                {formatBytes(file.size)}
              </p>
            </div>

            <button
              type="button"
              onClick={() => onRemove(file.id)}
              aria-label={`Remove ${file.name}`}
              className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
