"use client";

import React from "react";
import { useVideoConfig } from "remotion";
import {
  SceneFrame,
  TEXT_SAFE_STYLE,
  clampFontSize,
  getEntranceTransform,
  resolveFontScale,
  safeRadius,
  useEntranceProgress,
  type LayoutComponentProps,
} from "@/lib/motion-kit/layouts/SceneFrame";
import { MOTION_BODY_FONT, mixHex } from "@/lib/motion-kit/tokens";
import type { StatSlots } from "@/lib/motion-kit/types";

export function StatLayout({
  slots,
  variant,
  palette,
  mood,
  aspectRatio,
  durationInFrames,
}: LayoutComponentProps<StatSlots>) {
  const { width, height } = useVideoConfig();
  const scale = resolveFontScale(width, height);
  const isPortrait = height > width;

  const value = (slots.value ?? "").trim() || "10x";
  const label = (slots.label ?? "").trim() || "Faster turnaround";
  const caption = (slots.caption ?? "").trim();

  const p0 = useEntranceProgress(0, mood.defaultEasing);
  const p1 = useEntranceProgress(6, mood.defaultEasing);
  const p2 = useEntranceProgress(11, mood.defaultEasing);

  const valueSize = clampFontSize(
    Math.round((isPortrait ? 148 : 168) * scale),
    value,
    8,
    Math.round(76 * scale)
  );
  const labelSize = clampFontSize(
    Math.round(46 * scale),
    label,
    36,
    Math.round(28 * scale)
  );

  return (
    <SceneFrame
      palette={palette}
      mood={mood}
      aspectRatio={aspectRatio}
      durationInFrames={durationInFrames}
    >
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: variant === "b" && !isPortrait ? "row" : "column",
          justifyContent: "center",
          alignItems: variant === "a" ? "center" : "center",
          textAlign: variant === "a" ? "center" : "left",
          gap: Math.round(36 * scale),
        }}
      >
        <div
          data-audit-role="box"
          style={{
            ...getEntranceTransform(p0, "pop-spring", 24),
            padding: `${Math.round(36 * scale)}px ${Math.round(52 * scale)}px`,
            borderRadius: safeRadius(26, mood),
            backgroundColor: variant === "a" ? palette.surface : palette.accent,
            border:
              variant === "a"
                ? `2px solid ${mixHex(palette.surface, palette.accent, 0.45)}`
                : "none",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
          }}
        >
          <span
            data-audit-role="text"
            data-audit-bg={variant === "a" ? palette.surface : palette.accent}
            dir="auto"
            style={{
              ...TEXT_SAFE_STYLE,
              fontSize: valueSize,
              fontWeight: 700,
              lineHeight: 1.1,
              fontVariantNumeric: "tabular-nums",
              color: variant === "a" ? palette.accent : palette.onAccent,
            }}
          >
            {value}
          </span>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: Math.round(14 * scale),
            alignItems: variant === "a" ? "center" : "flex-start",
            maxWidth: variant === "a" ? "88%" : "56%",
          }}
        >
          <h2
            data-audit-role="text"
            data-audit-bg={palette.background}
            dir="auto"
            style={{
              ...TEXT_SAFE_STYLE,
              ...getEntranceTransform(p1, mood.defaultEntrance, 18),
              margin: 0,
              fontSize: labelSize,
              fontWeight: mood.titleWeight,
              letterSpacing: mood.letterTracking,
              lineHeight: 1.2,
              color: palette.text,
            }}
          >
            {label}
          </h2>

          {caption ? (
            <p
              data-audit-role="text"
              data-audit-bg={palette.background}
              dir="auto"
              style={{
                ...getEntranceTransform(p2, mood.defaultEntrance, 14),
                margin: 0,
                fontSize: Math.round(28 * scale),
                fontWeight: mood.bodyWeight,
                lineHeight: 1.35,
                color: palette.muted,
                fontFamily: MOTION_BODY_FONT,
                overflowWrap: "anywhere",
                wordBreak: "break-word",
              }}
            >
              {caption}
            </p>
          ) : null}
        </div>
      </div>
    </SceneFrame>
  );
}
