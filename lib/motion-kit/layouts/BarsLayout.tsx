"use client";

import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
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
import type { BarDatum, BarsSlots } from "@/lib/motion-kit/types";

export function BarsLayout({
  slots,
  variant,
  palette,
  mood,
  aspectRatio,
  durationInFrames,
}: LayoutComponentProps<BarsSlots>) {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const scale = resolveFontScale(width, height);
  const isPortrait = height > width;

  const title = (slots.title ?? "").trim() || "Performance Comparison";
  const unit = (slots.unit ?? "").trim();
  const rawItems = Array.isArray(slots.items) ? slots.items : [];
  const items: BarDatum[] = rawItems
    .filter((item) => item && typeof item.label === "string")
    .map((item) => ({
      label: item.label.trim() || "Metric",
      value: Number.isFinite(Number(item.value)) ? Math.max(0, Number(item.value)) : 50,
    }))
    .slice(0, 5);

  const safeItems: BarDatum[] =
    items.length > 0
      ? items
      : [
          { label: "Speed", value: 92 },
          { label: "Clarity", value: 86 },
          { label: "Retention", value: 78 },
        ];

  const maxValue = Math.max(1, ...safeItems.map((i) => i.value));
  const pTitle = useEntranceProgress(0, mood.defaultEasing);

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
          gap: Math.round(30 * scale),
        }}
      >
        <h2
          data-audit-role="text"
          data-audit-bg={palette.background}
          dir="auto"
          style={{
            ...TEXT_SAFE_STYLE,
            ...getEntranceTransform(pTitle, mood.defaultEntrance, 18),
            margin: 0,
            fontSize: clampFontSize(
              Math.round((isPortrait ? 52 : 58) * scale),
              title,
              38,
              Math.round(32 * scale)
            ),
            fontWeight: mood.titleWeight,
            letterSpacing: mood.letterTracking,
            lineHeight: 1.2,
            color: palette.text,
          }}
        >
          {title}
        </h2>

        <div
          data-audit-role="box"
          style={{
            padding: Math.round(32 * scale),
            borderRadius: safeRadius(22, mood),
            backgroundColor: palette.surface,
            border: `2px solid ${mixHex(palette.surface, palette.muted, 0.22)}`,
            display: "flex",
            flexDirection: "column",
            gap: Math.round(22 * scale),
          }}
        >
          {safeItems.map((item, idx) => {
            const pBar = spring({
              frame: Math.max(0, frame - (4 + idx * 4)),
              fps,
              config: resolveSpringConfig(mood.defaultEasing),
              durationInFrames: Math.max(14, Math.round(fps * 0.55)),
            });
            const pct = Math.max(8, Math.round((item.value / maxValue) * 100));
            const animatedWidth = interpolate(pBar, [0, 1], [12, pct]);
            const barColor =
              variant === "b" && idx === 0
                ? palette.accent
                : idx % 2 === 0
                  ? palette.accent
                  : palette.accent2;

            return (
              <div
                key={`${idx}-${item.label}`}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: Math.round(8 * scale),
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "baseline",
                    gap: Math.round(16 * scale),
                  }}
                >
                  <span
                    data-audit-role="text"
                    data-audit-bg={palette.surface}
                    dir="auto"
                    style={{
                      fontSize: Math.round(26 * scale),
                      fontWeight: mood.bodyWeight,
                      color: palette.text,
                      lineHeight: 1.25,
                      fontFamily: MOTION_BODY_FONT,
                    }}
                  >
                    {item.label}
                  </span>
                  <span
                    data-audit-role="text"
                    data-audit-bg={palette.surface}
                    style={{
                      fontSize: Math.round(26 * scale),
                      fontWeight: 700,
                      color: barColor,
                      lineHeight: 1.25,
                      fontVariantNumeric: "tabular-nums",
                      flexShrink: 0,
                    }}
                  >
                    {item.value}
                    {unit}
                  </span>
                </div>

                <div
                  style={{
                    width: "100%",
                    height: Math.round(20 * scale),
                    borderRadius: safeRadius(10, mood),
                    backgroundColor: mixHex(palette.surface, palette.background, 0.65),
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      width: `${animatedWidth}%`,
                      height: "100%",
                      borderRadius: safeRadius(10, mood),
                      backgroundColor: barColor,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </SceneFrame>
  );
}
