"use client";

import { useState } from "react";
import { Clapperboard, Film, Layers } from "lucide-react";
import { cn } from "@/lib/utils";

type AspectRatio = "16:9" | "9:16" | "1:1";

interface StagePanelProps {
  threadId: string | null;
  messageCount: number;
  className?: string;
}

const ASPECT_OPTIONS: { value: AspectRatio; label: string }[] = [
  { value: "16:9", label: "16:9" },
  { value: "9:16", label: "9:16" },
  { value: "1:1", label: "1:1" },
];

export function StagePanel({
  threadId,
  messageCount,
  className,
}: StagePanelProps) {
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>("16:9");

  const frameAspectClass = {
    "16:9": "aspect-video w-full max-w-[640px]",
    "9:16": "aspect-[9/16] h-[360px] max-h-[55vh]",
    "1:1": "aspect-square w-full max-w-[360px]",
  }[aspectRatio];

  return (
    <aside
      aria-label="Video Stage"
      className={cn(
        "flex h-full min-h-0 flex-col bg-[var(--bg-canvas)]",
        className
      )}
    >
      {/* Stage Toolbar */}
      <div className="flex h-12 shrink-0 items-center justify-between border-b border-[var(--border-hairline)] px-4">
        <div className="flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)]">
          <Clapperboard className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
          <span>Stage</span>
          {threadId ? (
            <>
              <span aria-hidden="true" className="text-[var(--text-muted)]">
                ·
              </span>
              <span className="font-mono tabular-nums text-[var(--text-muted)]">
                {messageCount} {messageCount === 1 ? "message" : "messages"}
              </span>
            </>
          ) : null}
        </div>

        {/* Interactive aspect-ratio frame switcher (ready to bind to Phase 2 composition settings) */}
        <div
          role="group"
          aria-label="Canvas aspect ratio"
          className="flex items-center gap-0.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-0.5"
        >
          {ASPECT_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => setAspectRatio(option.value)}
              className={cn(
                "whitespace-nowrap shrink-0 rounded-md px-2 py-1 font-mono text-[11px] tabular-nums transition-colors duration-150 cursor-pointer",
                aspectRatio === option.value
                  ? "bg-[var(--bg-surface-elevated)] font-medium text-[var(--text-primary)]"
                  : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              )}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Stage Viewport */}
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center p-6">
        {/* TODO: Phase 2 — Replace placeholder frame with live motion-kit video preview player */}
        <div
          className={cn(
            "relative flex flex-col items-center justify-center rounded-[14px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 text-center transition-all duration-200",
            frameAspectClass
          )}
        >
          {/* Subtle corner registration marks */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-3 left-3 h-3 w-3 border-t border-l border-[var(--border-strong)]"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-3 right-3 h-3 w-3 border-t border-r border-[var(--border-strong)]"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-3 left-3 h-3 w-3 border-b border-l border-[var(--border-strong)]"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-3 right-3 h-3 w-3 border-b border-r border-[var(--border-strong)]"
          />

          <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-[12px] border border-[var(--border-hairline)] bg-[var(--bg-surface-elevated)] text-[var(--accent-primary)]">
            <Film className="h-5 w-5" />
          </div>

          <p className="text-sm font-medium text-[var(--text-primary)]">
            Video preview will appear here
          </p>
          <p className="mt-1 max-w-[28ch] text-xs leading-relaxed text-[var(--text-muted)]">
            Describe your scenes in the thread to plan layouts, pacing, and typography.
          </p>
          <p className="mt-3 font-mono text-[11px] tabular-nums text-[var(--text-muted)]">
            Frame {aspectRatio}
          </p>
        </div>
      </div>

      {/* Bottom Timeline & Export Entry Point */}
      {/* TODO: Phase 2 — Add scene timeline scrubber and video export controls here */}
      <div className="flex h-12 shrink-0 items-center justify-between border-t border-[var(--border-hairline)] px-4 text-xs text-[var(--text-muted)]">
        <div className="flex items-center gap-2">
          <Layers className="h-3.5 w-3.5" />
          <span>Scene timeline</span>
        </div>
        <span className="font-mono text-[11px] tabular-nums">00:00 / 00:00</span>
      </div>
    </aside>
  );
}
