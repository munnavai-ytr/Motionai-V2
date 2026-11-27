"use client";

import React from "react";
import { spring, useCurrentFrame, useVideoConfig } from "remotion";
import {
  SceneFrame,
  TEXT_SAFE_STYLE,
  clampFontSize,
  getEntranceTransform,
  resolveFontScale,
  resolveSpringConfig,
  safeRadius,
  useEntranceProgress,
  type LayoutComponentProps,
} from "@/lib/motion-kit/layouts/SceneFrame";
import { MOTION_BODY_FONT, mixHex } from "@/lib/motion-kit/tokens";
import type { ListSlots } from "@/lib/motion-kit/types";

export function ListLayout({
  slots,
  variant,
  palette,
  mood,
  aspectRatio,
  durationInFrames,
}: LayoutComponentProps<ListSlots>) {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = resolveFontScale(width, height);
  const isPortrait = height > width;

  const title = (slots.title ?? "").trim() || "What you get";
  const rawItems = Array.isArray(slots.items) ? slots.items : [];
  const items = rawItems
    .map((s) => String(s ?? "").trim())
    .filter(Boolean)
    .slice(0, 5);
  const safeItems =
    items.length > 0 ? items : ["Fast setup", "Consistent quality", "Instant export"];

  const pTitle = useEntranceProgress(0, mood.defaultEasing);
  const titleSize = clampFontSize(
    Math.round((isPortrait ? 56 : 62) * scale),
    title,
    34,
    Math.round(34 * scale)
  );
  const itemSize = clampFontSize(
    Math.round((isPortrait ? 30 : 32) * scale),
    safeItems.join(" "),
    140,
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
          alignItems: variant === "b" && !isPortrait ? "center" : "stretch",
          gap: Math.round(34 * scale),
        }}
      >
        <div
          style={{
            flex: variant === "b" && !isPortrait ? "0 0 36%" : "0 0 auto",
          }}
        >
          <h2
            data-audit-role="text"
            data-audit-bg={palette.background}
            dir="auto"
            style={{
              ...TEXT_SAFE_STYLE,
              ...getEntranceTransform(pTitle, mood.defaultEntrance, 20),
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
        </div>

        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            gap: Math.round(16 * scale),
          }}
        >
          {safeItems.map((item, idx) => {
            const pItem = spring({
              frame: Math.max(0, frame - (4 + idx * 4)),
              fps,
              config: resolveSpringConfig(mood.defaultEasing),
              durationInFrames: Math.max(14, Math.round(fps * 0.55)),
            });
            const rowBg = variant === "a" ? palette.surface : palette.background;

            return (
              <div
                key={`${idx}-${item}`}
                data-audit-role="box"
                style={{
                  ...getEntranceTransform(pItem, mood.defaultEntrance, 18),
                  display: "flex",
                  alignItems: "center",
                  gap: Math.round(18 * scale),
                  padding: `${Math.round(18 * scale)}px ${Math.round(24 * scale)}px`,
                  borderRadius: safeRadius(16, mood),
                  backgroundColor: variant === "a" ? palette.surface : "transparent",
                  border:
                    variant === "a"
                      ? `2px solid ${mixHex(palette.surface, palette.muted, 0.22)}`
                      : `2px solid ${mixHex(palette.background, palette.accent, 0.35)}`,
                }}
              >
                <span
                  data-audit-role="text"
                  data-audit-bg={palette.accent}
                  style={{
                    width: Math.round(40 * scale),
                    height: Math.round(40 * scale),
                    borderRadius: safeRadius(10, mood),
                    backgroundColor: palette.accent,
                    color: palette.onAccent,
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: Math.round(22 * scale),
                    fontWeight: 700,
                    fontVariantNumeric: "tabular-nums",
                    flexShrink: 0,
                  }}
                >
                  {idx + 1}
                </span>

                <span
                  data-audit-role="text"
                  data-audit-bg={rowBg}
                  dir="auto"
                  style={{
                    fontSize: itemSize,
                    fontWeight: mood.bodyWeight,
                    lineHeight: 1.3,
                    color: palette.text,
                    fontFamily: MOTION_BODY_FONT,
                    overflowWrap: "anywhere",
                    wordBreak: "break-word",
                  }}
                >
                  {item}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </SceneFrame>
  );
}
