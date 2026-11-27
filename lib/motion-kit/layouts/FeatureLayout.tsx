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
import type { FeatureSlots } from "@/lib/motion-kit/types";

export function FeatureLayout({
  slots,
  variant,
  palette,
  mood,
  aspectRatio,
  durationInFrames,
}: LayoutComponentProps<FeatureSlots>) {
  const { width, height } = useVideoConfig();
  const scale = resolveFontScale(width, height);
  const isPortrait = height > width;

  const kicker = (slots.kicker ?? "").trim() || "Key Feature";
  const title = (slots.title ?? "").trim() || "Built for speed";
  const description =
    (slots.description ?? "").trim() ||
    "Streamlined workflow designed to ship faster.";
  const highlight = (slots.highlight ?? "").trim();

  const p0 = useEntranceProgress(0, mood.defaultEasing);
  const p1 = useEntranceProgress(5, mood.defaultEasing);
  const p2 = useEntranceProgress(10, mood.defaultEasing);

  const titleSize = clampFontSize(
    Math.round((isPortrait ? 64 : 70) * scale),
    title,
    42,
    Math.round(36 * scale)
  );
  const descSize = clampFontSize(
    Math.round(32 * scale),
    description,
    110,
    Math.round(24 * scale)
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
          alignItems: variant === "a" ? "stretch" : "center",
          gap: Math.round(32 * scale),
        }}
      >
        <div
          data-audit-role="box"
          style={{
            ...getEntranceTransform(p0, mood.defaultEntrance, 22),
            flex: 1,
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            gap: Math.round(20 * scale),
            padding: Math.round(44 * scale),
            borderRadius: safeRadius(24, mood),
            backgroundColor: palette.surface,
            border: `2px solid ${mixHex(palette.surface, palette.muted, 0.25)}`,
          }}
        >
          <span
            data-audit-role="text"
            data-audit-bg={palette.surface}
            dir="auto"
            style={{
              fontSize: Math.round(24 * scale),
              fontWeight: mood.titleWeight,
              color: palette.accent,
              lineHeight: 1.25,
              fontFamily: MOTION_BODY_FONT,
            }}
          >
            {kicker}
          </span>

          <h2
            data-audit-role="text"
            data-audit-bg={palette.surface}
            dir="auto"
            style={{
              ...TEXT_SAFE_STYLE,
              ...getEntranceTransform(p1, mood.defaultEntrance, 18),
              margin: 0,
              fontSize: titleSize,
              fontWeight: mood.titleWeight,
              letterSpacing: mood.letterTracking,
              lineHeight: 1.18,
              color: palette.text,
            }}
          >
            {title}
          </h2>

          <p
            data-audit-role="text"
            data-audit-bg={palette.surface}
            dir="auto"
            style={{
              ...getEntranceTransform(p2, mood.defaultEntrance, 16),
              margin: 0,
              fontSize: descSize,
              fontWeight: mood.bodyWeight,
              lineHeight: 1.38,
              color: palette.muted,
              fontFamily: MOTION_BODY_FONT,
              overflowWrap: "anywhere",
              wordBreak: "break-word",
            }}
          >
            {description}
          </p>
        </div>

        {highlight ? (
          <div
            data-audit-role="box"
            style={{
              ...getEntranceTransform(p2, "pop-spring", 20),
              width: variant === "b" && !isPortrait ? Math.round(340 * scale) : "100%",
              padding: Math.round(32 * scale),
              borderRadius: safeRadius(20, mood),
              backgroundColor: palette.accent,
              color: palette.onAccent,
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            <p
              data-audit-role="text"
              data-audit-bg={palette.accent}
              dir="auto"
              style={{
                ...TEXT_SAFE_STYLE,
                margin: 0,
                fontSize: clampFontSize(
                  Math.round(34 * scale),
                  highlight,
                  40,
                  Math.round(24 * scale)
                ),
                fontWeight: mood.titleWeight,
                lineHeight: 1.25,
                color: palette.onAccent,
              }}
            >
              {highlight}
            </p>
          </div>
        ) : null}
      </div>
    </SceneFrame>
  );
}
