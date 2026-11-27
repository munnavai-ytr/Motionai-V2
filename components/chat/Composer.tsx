"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowUp, Paperclip } from "lucide-react";
import { AttachmentTray } from "@/components/chat/AttachmentTray";
import type { AttachmentItem } from "@/lib/types";
import { cn } from "@/lib/utils";

interface ComposerProps {
  onSend: (content: string, attachments: AttachmentItem[]) => Promise<void> | void;
  disabled?: boolean;
  placeholder?: string;
}

export function Composer({
  onSend,
  disabled = false,
  placeholder = "Describe the motion video you want to create…",
}: ComposerProps) {
  const [text, setText] = useState("");
  const [attachments, setAttachments] = useState<AttachmentItem[]>([]);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const attachmentsRef = useRef<AttachmentItem[]>([]);

  useEffect(() => {
    attachmentsRef.current = attachments;
  }, [attachments]);

  useEffect(() => {
    return () => {
      attachmentsRef.current.forEach((item) => {
        if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
      });
    };
  }, []);

  const resizeTextarea = useCallback(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`;
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setText(e.target.value);
    resizeTextarea();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;

    // UI-only attachment state in Phase 1; upload & processing arrive in media-kit later.
    const nextItems: AttachmentItem[] = files.map((file) => ({
      id: `${file.name}-${file.size}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: file.name,
      size: file.size,
      type: file.type,
      previewUrl: file.type.startsWith("image/")
        ? URL.createObjectURL(file)
        : undefined,
    }));

    setAttachments((prev) => [...prev, ...nextItems]);
    e.target.value = "";
  };

  const handleRemoveAttachment = (id: string) => {
    setAttachments((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((item) => item.id !== id);
    });
  };

  const canSend =
    !disabled && (text.trim().length > 0 || attachments.length > 0);

  const handleSubmit = async () => {
    if (!canSend) return;
    const contentToSend = text;
    const attachmentsToSend = attachments;

    setText("");
    setAttachments([]);
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }

    await onSend(contentToSend, attachmentsToSend);

    attachmentsToSend.forEach((item) => {
      if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      void handleSubmit();
    }
  };

  return (
    <div className="border-t border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 py-3 sm:px-6">
      <div className="mx-auto max-w-[760px]">
        <div className="rounded-[14px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] transition-colors focus-within:border-[var(--border-strong)]">
          <AttachmentTray
            attachments={attachments}
            onRemove={handleRemoveAttachment}
          />

          <div className="flex items-end gap-2 p-2">
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/*,video/*"
              onChange={handleFileChange}
              className="hidden"
              aria-hidden="true"
              tabIndex={-1}
            />

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={disabled}
              aria-label="Attach media"
              title="Attach image or video clip"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-surface-elevated)] hover:text-[var(--text-primary)] disabled:opacity-40 cursor-pointer"
            >
              <Paperclip className="h-4 w-4" />
            </button>

            <textarea
              ref={textareaRef}
              rows={1}
              value={text}
              onChange={handleChange}
              onKeyDown={handleKeyDown}
              disabled={disabled}
              placeholder={placeholder}
              aria-label="Message composer"
              className="max-h-[180px] min-h-[38px] flex-1 resize-none bg-transparent py-2 text-[15px] leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none disabled:opacity-50"
            />

            <button
              type="button"
              onClick={() => void handleSubmit()}
              disabled={!canSend}
              aria-label="Send message"
              className={cn(
                "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] transition-colors duration-150 cursor-pointer",
                canSend
                  ? "bg-[var(--accent-primary)] text-[var(--accent-primary-fg)] hover:bg-[var(--accent-primary-hover)]"
                  : "bg-[var(--bg-surface-elevated)] text-[var(--text-muted)] cursor-not-allowed"
              )}
            >
              <ArrowUp className="h-4 w-4" />
            </button>
          </div>
        </div>

        <p className="mt-1.5 flex items-center justify-between px-1 text-[11px] text-[var(--text-muted)]">
          <span>Enter to send · Shift+Enter for new line</span>
          <span>Media upload activates in media-kit phase</span>
        </p>
      </div>
    </div>
  );
}
