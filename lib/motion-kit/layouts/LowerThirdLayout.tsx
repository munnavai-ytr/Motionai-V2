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
import type { LowerThirdSlots } from "@/lib/motion-kit/types";

export function LowerThirdLayout({
  slots,
  variant,
  palette,
  mood,
  aspectRatio,
  durationInFrames,
}: LayoutComponentProps<LowerThirdSlots>) {
  const { width, height } = useVideoConfig();
  const scale = resolveFontScale(width, height);

  const name = (slots.name ?? "").trim() || "Maya Rahman";
  const title = (slots.title ?? "").trim() || "Lead Motion Designer";
  const context = (slots.context ?? "").trim();

  const p0 = useEntranceProgress(0, mood.defaultEasing);
  const p1 = useEntranceProgress(5, mood.defaultEasing);

  const nameSize = clampFontSize(
    Math.round(54 * scale),
    name,
    28,
    Math.round(32 * scale)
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
          flexDirection: "column",
          justifyContent: "flex-end",
          alignItems: variant === "a" ? "flex-start" : "center",
          paddingBottom: Math.round(24 * scale),
        }}
      >
        <div
          data-audit-role="box"
          style={{
            ...getEntranceTransform(p0, "wipe-reveal", 28),
            display: "flex",
            alignItems: "stretch",
            maxWidth: variant === "a" ? "82%" : "92%",
            borderRadius: safeRadius(18, mood),
            backgroundColor: palette.surface,
            border: `2px solid ${mixHex(palette.surface, palette.accent, 0.4)}`,
            overflow: "hidden",
          }}
        >
          <div
            style={{
              width: Math.round(14 * scale),
              backgroundColor: palette.accent,
              flexShrink: 0,
            }}
          />

          <div
            style={{
              padding: `${Math.round(26 * scale)}px ${Math.round(34 * scale)}px`,
              display: "flex",
              flexDirection: "column",
              gap: Math.round(8 * scale),
            }}
          >
            {context ? (
              <span
                data-audit-role="text"
                data-audit-bg={palette.surface}
                dir="auto"
                style={{
                  fontSize: Math.round(22 * scale),
                  fontWeight: mood.titleWeight,
                  color: palette.accent2,
                  lineHeight: 1.2,
                  fontFamily: MOTION_BODY_FONT,
                }}
              >
                {context}
              </span>
            ) : null}

            <h2
              data-audit-role="text"
              data-audit-bg={palette.surface}
              dir="auto"
              style={{
                ...TEXT_SAFE_STYLE,
                ...getEntranceTransform(p1, mood.defaultEntrance, 12),
                margin: 0,
                fontSize: nameSize,
                fontWeight: mood.titleWeight,
                letterSpacing: mood.letterTracking,
                lineHeight: 1.18,
                color: palette.text,
              }}
            >
              {name}
            </h2>

            <p
              data-audit-role="text"
              data-audit-bg={palette.surface}
              dir="auto"
              style={{
                margin: 0,
                fontSize: clampFontSize(
                  Math.round(28 * scale),
                  title,
                  48,
                  Math.round(22 * scale)
                ),
                fontWeight: mood.bodyWeight,
                lineHeight: 1.3,
                color: palette.muted,
                fontFamily: MOTION_BODY_FONT,
                overflowWrap: "anywhere",
                wordBreak: "break-word",
              }}
            >
              {title}
            </p>
          </div>
        </div>
      </div>
    </SceneFrame>
  );
}
