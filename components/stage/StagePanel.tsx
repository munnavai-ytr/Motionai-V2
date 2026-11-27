"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Player, type PlayerRef } from "@remotion/player";
import {
  AlertTriangle,
  CheckCircle2,
  Clapperboard,
  Download,
  Film,
  Layers,
  Loader2,
  ShieldCheck,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  exportVideoWithFallback,
  type ExportProgressState,
} from "@/lib/export/mp4Export";
import {
  VideoFromSpec,
  getCompositionTiming,
} from "@/lib/motion-kit/render";
import type {
  AspectRatio,
  AuditReport,
  AutoFixChange,
  VideoSpec,
} from "@/lib/motion-kit/types";
import { cn } from "@/lib/utils";

interface StagePanelProps {
  threadId: string | null;
  messageCount: number;
  spec: VideoSpec | null;
  auditReport: AuditReport | null;
  autoFixChanges: AutoFixChange[];
  isGenerating?: boolean;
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
  spec,
  auditReport,
  autoFixChanges,
  isGenerating = false,
  className,
}: StagePanelProps) {
  const [placeholderAspect, setPlaceholderAspect] =
    useState<AspectRatio>("16:9");
  const [selectedSceneIdx, setSelectedSceneIdx] = useState<number>(0);
  const [showQaDetails, setShowQaDetails] = useState(false);

  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] =
    useState<ExportProgressState | null>(null);
  const [exportStatus, setExportStatus] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  const playerRef = useRef<PlayerRef | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const activeAspect = spec?.aspectRatio ?? placeholderAspect;
  const timing = useMemo(() => (spec ? getCompositionTiming(spec) : null), [spec]);

  useEffect(() => {
    setSelectedSceneIdx(0);
    setExportStatus(null);
    setExportError(null);
  }, [spec]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const frameAspectClass = {
    "16:9": "aspect-video w-full max-w-[640px]",
    "9:16": "aspect-[9/16] h-[420px] max-h-[60vh]",
    "1:1": "aspect-square w-full max-w-[380px]",
  }[activeAspect];

  const handleSeekToScene = useCallback(
    (sceneIdx: number, startFrame: number) => {
      setSelectedSceneIdx(sceneIdx);
      playerRef.current?.seekTo(startFrame);
    },
    []
  );

  const handleExport = useCallback(async () => {
    if (!spec || isExporting) return;

    const controller = new AbortController();
    abortRef.current = controller;
    setIsExporting(true);
    setExportError(null);
    setExportStatus(null);
    setExportProgress({
      progress: 0,
      renderedFrames: 0,
      encodedFrames: 0,
      stageLabel: "Preparing renderer…",
    });

    try {
      const result = await exportVideoWithFallback({
        spec,
        signal: controller.signal,
        onProgress: (prog) => setExportProgress(prog),
      });

      const url = URL.createObjectURL(result.blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = result.filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 10_000);

      const mbps = (result.bitrateBps / 1_000_000).toFixed(1);
      setExportStatus(
        result.note ??
          `Downloaded ${result.filename} (${result.codec.toUpperCase()} · ${mbps} Mbps)`
      );
    } catch (err) {
      setExportError(
        err instanceof Error ? err.message : "Could not export video."
      );
    } finally {
      setIsExporting(false);
      setExportProgress(null);
      abortRef.current = null;
    }
  }, [spec, isExporting]);

  const handleCancelExport = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  return (
    <aside
      aria-label="Video Stage"
      className={cn(
        "flex h-full min-h-0 flex-col bg-[var(--bg-canvas)]",
        className
      )}
    >
      {/* Stage Toolbar */}
      <div className="flex h-12 shrink-0 items-center justify-between gap-2 border-b border-[var(--border-hairline)] px-4">
        <div className="flex min-w-0 items-center gap-2 text-xs font-medium text-[var(--text-secondary)]">
          <Clapperboard className="h-3.5 w-3.5 shrink-0 text-[var(--accent-primary)]" />
          <span className="whitespace-nowrap">Stage</span>
          {spec && timing ? (
            <>
              <span aria-hidden="true" className="text-[var(--text-muted)]">
                ·
              </span>
              <span className="truncate font-mono tabular-nums text-[var(--text-muted)]">
                {spec.scenes.length} {spec.scenes.length === 1 ? "scene" : "scenes"}
                {" · "}
                {(timing.totalFrames / timing.fps).toFixed(1)}s
              </span>
            </>
          ) : threadId ? (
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

        <div className="flex items-center gap-2 shrink-0">
          {spec && auditReport ? (
            <button
              type="button"
              onClick={() => setShowQaDetails((prev) => !prev)}
              className="cursor-pointer"
              title="Inspect automated visual QA report"
            >
              {auditReport.errorCount > 0 ? (
                <Badge variant="warning">
                  <AlertTriangle className="h-3 w-3" />
                  <span>
                    {auditReport.errorCount} QA{" "}
                    {auditReport.errorCount === 1 ? "issue" : "issues"}
                  </span>
                </Badge>
              ) : (
                <Badge variant="success">
                  <ShieldCheck className="h-3 w-3" />
                  <span>
                    QA verified
                    {autoFixChanges.length > 0
                      ? ` · ${autoFixChanges.length} fixed`
                      : ""}
                  </span>
                </Badge>
              )}
            </button>
          ) : null}

          {spec ? (
            isExporting ? (
              <Button
                variant="secondary"
                size="sm"
                onClick={handleCancelExport}
              >
                <X className="h-3.5 w-3.5" />
                <span>Cancel</span>
              </Button>
            ) : (
              <Button
                variant="primary"
                size="sm"
                onClick={() => void handleExport()}
              >
                <Download className="h-3.5 w-3.5" />
                <span>Export MP4</span>
              </Button>
            )
          ) : (
            <div
              role="group"
              aria-label="Canvas aspect ratio"
              className="flex items-center gap-0.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-0.5"
            >
              {ASPECT_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setPlaceholderAspect(option.value)}
                  className={cn(
                    "whitespace-nowrap shrink-0 rounded-md px-2 py-1 font-mono text-[11px] tabular-nums transition-colors duration-150 cursor-pointer",
                    placeholderAspect === option.value
                      ? "bg-[var(--bg-surface-elevated)] font-medium text-[var(--text-primary)]"
                      : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  )}
                >
                  {option.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* QA Issues / Auto-Fix Details Drawer */}
      {showQaDetails && auditReport ? (
        <div className="border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-3 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-[var(--text-primary)]">
              Automated Visual QA Report
            </span>
            <button
              type="button"
              onClick={() => setShowQaDetails(false)}
              aria-label="Close QA report"
              className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          {auditReport.issues.length > 0 ? (
            <ul className="mt-2 space-y-1 text-[var(--text-secondary)]">
              {auditReport.issues.map((issue) => (
                <li key={issue.id} className="flex items-start gap-1.5">
                  <AlertTriangle
                    className={cn(
                      "mt-0.5 h-3.5 w-3.5 shrink-0",
                      issue.severity === "error"
                        ? "text-red-500"
                        : "text-amber-500"
                    )}
                  />
                  <span>{issue.message}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-1.5 flex items-center gap-1.5 text-emerald-500">
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>All scenes passed safe-area, contrast, overflow, and pacing checks.</span>
            </p>
          )}

          {autoFixChanges.length > 0 ? (
            <div className="mt-2.5 border-t border-[var(--border-hairline)] pt-2">
              <p className="font-medium text-[var(--text-secondary)]">
                Auto-fixes applied ({autoFixChanges.length}):
              </p>
              <ul className="mt-1 space-y-0.5 text-[var(--text-muted)]">
                {autoFixChanges.slice(0, 6).map((ch, idx) => (
                  <li key={`${ch.code}-${idx}`}>• {ch.description}</li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      ) : null}

      {/* Export Progress / Status Bar */}
      {exportProgress || exportStatus || exportError ? (
        <div className="border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-2 text-xs">
          {exportProgress ? (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-[var(--text-secondary)]">
                <span className="flex items-center gap-1.5">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--accent-primary)]" />
                  <span>{exportProgress.stageLabel}</span>
                </span>
                <span className="font-mono tabular-nums text-[var(--text-primary)]">
                  {Math.round(exportProgress.progress * 100)}%
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-surface-elevated)]">
                <div
                  className="h-full bg-[var(--accent-primary)] transition-all duration-150"
                  style={{
                    width: `${Math.max(4, Math.round(exportProgress.progress * 100))}%`,
                  }}
                />
              </div>
            </div>
          ) : exportError ? (
            <p className="text-red-500">{exportError}</p>
          ) : exportStatus ? (
            <p className="text-emerald-500">{exportStatus}</p>
          ) : null}
        </div>
      ) : null}

      {/* Main Stage Viewport */}
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center p-5">
        {isGenerating ? (
          <div
            className={cn(
              "relative flex flex-col items-center justify-center rounded-[14px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 text-center",
              frameAspectClass
            )}
          >
            <Loader2 className="mb-3 h-7 w-7 animate-spin text-[var(--accent-primary)]" />
            <p className="text-sm font-medium text-[var(--text-primary)]">
              Directing & auditing scenes…
            </p>
            <p className="mt-1 max-w-[30ch] text-xs leading-relaxed text-[var(--text-muted)]">
              Building layouts and running visual QA checks before preview.
            </p>
          </div>
        ) : spec && timing ? (
          <div
            className={cn(
              "relative overflow-hidden rounded-[14px] border border-[var(--border-hairline)] bg-black shadow-lg",
              frameAspectClass
            )}
          >
            <Player
              ref={playerRef}
              component={VideoFromSpec}
              inputProps={{ spec }}
              durationInFrames={timing.totalFrames}
              compositionWidth={timing.width}
              compositionHeight={timing.height}
              fps={timing.fps}
              controls
              loop
              clickToPlay
              acknowledgeRemotionLicense
              style={{
                width: "100%",
                height: "100%",
              }}
            />
          </div>
        ) : (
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
              Frame {placeholderAspect}
            </p>
          </div>
        )}
      </div>

      {/* Bottom Timeline Strip */}
      <div className="flex min-h-12 shrink-0 items-center gap-3 border-t border-[var(--border-hairline)] px-4 py-2 text-xs text-[var(--text-muted)]">
        <div className="flex items-center gap-1.5 shrink-0">
          <Layers className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Scenes</span>
        </div>

        {spec && timing ? (
          <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto">
            {timing.scenes.map((entry) => {
              const isSelected = selectedSceneIdx === entry.index;
              return (
                <button
                  key={entry.scene.id}
                  type="button"
                  onClick={() =>
                    handleSeekToScene(entry.index, entry.startFrame)
                  }
                  className={cn(
                    "whitespace-nowrap shrink-0 rounded-[8px] border px-2.5 py-1 font-mono text-[11px] tabular-nums transition-colors cursor-pointer",
                    isSelected
                      ? "border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--text-primary)]"
                      : "border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-surface-elevated)]"
                  )}
                >
                  {entry.index + 1}. {entry.scene.layout} ·{" "}
                  {entry.scene.durationSeconds.toFixed(1)}s
                </button>
              );
            })}
          </div>
        ) : (
          <div className="flex flex-1 items-center justify-between">
            <span>Scene timeline</span>
            <span className="font-mono text-[11px] tabular-nums">
              00:00 / 00:00
            </span>
          </div>
        )}
      </div>
    </aside>
  );
}
