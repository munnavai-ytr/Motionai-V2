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
import { MOTION_BODY_FONT } from "@/lib/motion-kit/tokens";
import type { HookSlots } from "@/lib/motion-kit/types";

export function HookLayout({
  slots,
  variant,
  palette,
  mood,
  aspectRatio,
  durationInFrames,
}: LayoutComponentProps<HookSlots>) {
  const { width, height } = useVideoConfig();
  const scale = resolveFontScale(width, height);
  const isPortrait = height > width;

  const eyebrow = (slots.eyebrow ?? "").trim();
  const statement =
    (slots.statement ?? "").trim() || "Stop losing viewers in the first three seconds.";
  const subtext = (slots.subtext ?? "").trim();

  const p0 = useEntranceProgress(0, mood.defaultEasing);
  const p1 = useEntranceProgress(4, mood.defaultEasing);
  const p2 = useEntranceProgress(9, mood.defaultEasing);

  const statementSize = clampFontSize(
    Math.round((isPortrait ? 74 : 84) * scale),
    statement,
    40,
    Math.round(40 * scale)
  );

  const isAccentBanner = variant === "b";
  const textBg = isAccentBanner ? palette.accent : palette.background;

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
          alignItems: variant === "a" ? "center" : "stretch",
        }}
      >
        <div
          data-audit-role="box"
          style={{
            padding: isAccentBanner ? Math.round(52 * scale) : Math.round(20 * scale),
            borderRadius: safeRadius(26, mood),
            backgroundColor: isAccentBanner ? palette.accent : "transparent",
            display: "flex",
            flexDirection: "column",
            alignItems: variant === "a" ? "center" : "flex-start",
            textAlign: variant === "a" ? "center" : "left",
            gap: Math.round(22 * scale),
          }}
        >
          {eyebrow ? (
            <span
              data-audit-role="text"
              data-audit-bg={isAccentBanner ? palette.accent : palette.background}
              dir="auto"
              style={{
                ...getEntranceTransform(p0, "pop-spring", 14),
                fontSize: Math.round(26 * scale),
                fontWeight: 700,
                lineHeight: 1.25,
                color: isAccentBanner ? palette.onAccent : palette.accent,
                fontFamily: MOTION_BODY_FONT,
              }}
            >
              {eyebrow}
            </span>
          ) : null}

          <h2
            data-audit-role="text"
            data-audit-bg={textBg}
            dir="auto"
            style={{
              ...TEXT_SAFE_STYLE,
              ...getEntranceTransform(p1, mood.defaultEntrance, 22),
              margin: 0,
              fontSize: statementSize,
              fontWeight: mood.titleWeight,
              letterSpacing: mood.letterTracking,
              lineHeight: 1.16,
              color: isAccentBanner ? palette.onAccent : palette.text,
              maxWidth: "96%",
            }}
          >
            {statement}
          </h2>

          {subtext ? (
            <p
              data-audit-role="text"
              data-audit-bg={textBg}
              dir="auto"
              style={{
                ...getEntranceTransform(p2, mood.defaultEntrance, 14),
                margin: 0,
                fontSize: Math.round(30 * scale),
                fontWeight: mood.bodyWeight,
                lineHeight: 1.35,
                color: isAccentBanner ? palette.onAccent : palette.muted,
                fontFamily: MOTION_BODY_FONT,
                maxWidth: "85%",
                overflowWrap: "anywhere",
                wordBreak: "break-word",
              }}
            >
              {subtext}
            </p>
          ) : null}
        </div>
      </div>
    </SceneFrame>
  );
}
