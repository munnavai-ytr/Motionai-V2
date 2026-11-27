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
import type { CtaSlots } from "@/lib/motion-kit/types";

export function CtaLayout({
  slots,
  variant,
  palette,
  mood,
  aspectRatio,
  durationInFrames,
}: LayoutComponentProps<CtaSlots>) {
  const { width, height } = useVideoConfig();
  const scale = resolveFontScale(width, height);
  const isPortrait = height > width;

  const headline = (slots.headline ?? "").trim() || "Start creating today";
  const actionLabel = (slots.actionLabel ?? "").trim() || "Try it free";
  const subline = (slots.subline ?? "").trim();

  const p0 = useEntranceProgress(0, mood.defaultEasing);
  const p1 = useEntranceProgress(6, mood.defaultEasing);
  const p2 = useEntranceProgress(10, mood.defaultEasing);

  const headlineSize = clampFontSize(
    Math.round((isPortrait ? 68 : 76) * scale),
    headline,
    36,
    Math.round(38 * scale)
  );

  const cardBg = variant === "b" ? palette.surface : palette.background;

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
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <div
          data-audit-role="box"
          style={{
            width: "100%",
            maxWidth: variant === "b" ? "92%" : "86%",
            padding: variant === "b" ? Math.round(52 * scale) : Math.round(24 * scale),
            borderRadius: safeRadius(28, mood),
            backgroundColor: variant === "b" ? palette.surface : "transparent",
            border:
              variant === "b"
                ? `2px solid ${mixHex(palette.surface, palette.accent, 0.4)}`
                : "none",
            display: "flex",
            flexDirection: "column",
            alignItems: variant === "a" ? "center" : "flex-start",
            textAlign: variant === "a" ? "center" : "left",
            gap: Math.round(26 * scale),
          }}
        >
          <h2
            data-audit-role="text"
            data-audit-bg={cardBg}
            dir="auto"
            style={{
              ...TEXT_SAFE_STYLE,
              ...getEntranceTransform(p0, mood.defaultEntrance, 22),
              margin: 0,
              fontSize: headlineSize,
              fontWeight: mood.titleWeight,
              letterSpacing: mood.letterTracking,
              lineHeight: 1.15,
              color: palette.text,
            }}
          >
            {headline}
          </h2>

          {subline ? (
            <p
              data-audit-role="text"
              data-audit-bg={cardBg}
              dir="auto"
              style={{
                ...getEntranceTransform(p1, mood.defaultEntrance, 16),
                margin: 0,
                fontSize: Math.round(30 * scale),
                fontWeight: mood.bodyWeight,
                lineHeight: 1.35,
                color: palette.muted,
                fontFamily: MOTION_BODY_FONT,
                maxWidth: "84%",
                overflowWrap: "anywhere",
                wordBreak: "break-word",
              }}
            >
              {subline}
            </p>
          ) : null}

          <div
            data-audit-role="box"
            style={{
              ...getEntranceTransform(p2, "pop-spring", 16),
              marginTop: Math.round(8 * scale),
              padding: `${Math.round(20 * scale)}px ${Math.round(40 * scale)}px`,
              borderRadius: safeRadius(16, mood),
              backgroundColor: palette.accent,
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <span
              data-audit-role="text"
              data-audit-bg={palette.accent}
              dir="auto"
              style={{
                ...TEXT_SAFE_STYLE,
                fontSize: clampFontSize(
                  Math.round(32 * scale),
                  actionLabel,
                  24,
                  Math.round(24 * scale)
                ),
                fontWeight: 700,
                lineHeight: 1.2,
                color: palette.onAccent,
              }}
            >
              {actionLabel}
            </span>
          </div>
        </div>
      </div>
    </SceneFrame>
  );
}
