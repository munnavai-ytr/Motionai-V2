"use client";

import React from "react";
import { interpolate, useVideoConfig } from "remotion";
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
import type { TitleSlots } from "@/lib/motion-kit/types";

export function TitleLayout({
  slots,
  variant,
  palette,
  mood,
  aspectRatio,
  durationInFrames,
}: LayoutComponentProps<TitleSlots>) {
  const { width, height } = useVideoConfig();
  const scale = resolveFontScale(width, height);
  const headline = (slots.headline ?? "").trim() || "Untitled Story";
  const subline = (slots.subline ?? "").trim();
  const kicker = (slots.kicker ?? "").trim();

  const p0 = useEntranceProgress(0, mood.defaultEasing);
  const p1 = useEntranceProgress(5, mood.defaultEasing);
  const p2 = useEntranceProgress(9, mood.defaultEasing);

  const isPortrait = height > width;
  const headlineSize = clampFontSize(
    Math.round((isPortrait ? 84 : 96) * scale),
    headline,
    36,
    Math.round(44 * scale)
  );
  const sublineSize = clampFontSize(
    Math.round((isPortrait ? 34 : 36) * scale),
    subline,
    80,
    Math.round(24 * scale)
  );
  const kickerSize = Math.round(24 * scale);

  const barWidth = interpolate(p0, [0, 1], [36, Math.round(120 * scale)]);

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
          justifyContent: variant === "a" ? "center" : "center",
          alignItems: variant === "a" ? "center" : "flex-start",
          textAlign: variant === "a" ? "center" : "left",
          gap: Math.round(28 * scale),
        }}
      >
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            alignItems: variant === "a" ? "center" : "flex-start",
            gap: Math.round(22 * scale),
            maxWidth: variant === "a" ? "92%" : isPortrait ? "100%" : "72%",
          }}
        >
          {kicker ? (
            <div
              data-audit-role="text"
              data-audit-bg={palette.surface}
              dir="auto"
              style={{
                ...getEntranceTransform(p0, mood.defaultEntrance, 18),
                display: "inline-block",
                padding: `${Math.round(8 * scale)}px ${Math.round(18 * scale)}px`,
                borderRadius: safeRadius(10, mood),
                backgroundColor: palette.surface,
                border: `2px solid ${mixHex(palette.surface, palette.accent, 0.45)}`,
                color: palette.accent,
                fontSize: kickerSize,
                fontWeight: mood.titleWeight,
                lineHeight: 1.25,
                fontFamily: MOTION_BODY_FONT,
              }}
            >
              {kicker}
            </div>
          ) : (
            <div
              data-audit-role="box"
              style={{
                width: barWidth,
                height: Math.max(6, Math.round(8 * scale)),
                borderRadius: safeRadius(6, mood),
                backgroundColor: palette.accent,
              }}
            />
          )}

          <h1
            data-audit-role="text"
            data-audit-bg={palette.background}
            dir="auto"
            style={{
              ...TEXT_SAFE_STYLE,
              ...getEntranceTransform(p1, mood.defaultEntrance, 26),
              margin: 0,
              fontSize: headlineSize,
              fontWeight: mood.titleWeight,
              letterSpacing: mood.letterTracking,
              lineHeight: 1.15,
              color: palette.text,
            }}
          >
            {headline}
          </h1>

          {subline ? (
            <p
              data-audit-role="text"
              data-audit-bg={palette.background}
              dir="auto"
              style={{
                ...getEntranceTransform(p2, mood.defaultEntrance, 20),
                margin: 0,
                fontSize: sublineSize,
                fontWeight: mood.bodyWeight,
                lineHeight: 1.35,
                color: palette.muted,
                fontFamily: MOTION_BODY_FONT,
                maxWidth: "85%",
                overflowWrap: "anywhere",
                wordBreak: "break-word",
              }}
            >
              {subline}
            </p>
          ) : null}
        </div>

        {variant === "b" && !isPortrait ? (
          <div
            data-audit-role="box"
            style={{
              ...getEntranceTransform(p1, "scale-fade"),
              width: Math.round(280 * scale),
              height: Math.round(360 * scale),
              borderRadius: safeRadius(24, mood),
              backgroundColor: palette.surface,
              border: `2px solid ${mixHex(palette.surface, palette.accent, 0.35)}`,
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              padding: Math.round(28 * scale),
              flexShrink: 0,
            }}
          >
            <div
              style={{
                width: Math.round(52 * scale),
                height: Math.round(52 * scale),
                borderRadius: safeRadius(14, mood),
                backgroundColor: palette.accent,
              }}
            />
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: Math.round(12 * scale),
              }}
            >
              <div
                style={{
                  height: Math.round(12 * scale),
                  width: "80%",
                  borderRadius: 6,
                  backgroundColor: mixHex(palette.surface, palette.text, 0.25),
                }}
              />
              <div
                style={{
                  height: Math.round(12 * scale),
                  width: "55%",
                  borderRadius: 6,
                  backgroundColor: palette.accent2,
                }}
              />
            </div>
          </div>
        ) : null}
      </div>
    </SceneFrame>
  );
}
