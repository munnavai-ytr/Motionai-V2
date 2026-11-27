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
import type { CompareSlots } from "@/lib/motion-kit/types";

export function CompareLayout({
  slots,
  variant,
  palette,
  mood,
  aspectRatio,
  durationInFrames,
}: LayoutComponentProps<CompareSlots>) {
  const { width, height } = useVideoConfig();
  const scale = resolveFontScale(width, height);
  const isPortrait = height > width;

  const title = (slots.title ?? "").trim();
  const leftLabel = (slots.leftLabel ?? "").trim() || "Before";
  const rightLabel = (slots.rightLabel ?? "").trim() || "After";
  const leftPoints = (Array.isArray(slots.leftPoints) ? slots.leftPoints : [])
    .map((s) => String(s ?? "").trim())
    .filter(Boolean)
    .slice(0, 4);
  const rightPoints = (Array.isArray(slots.rightPoints) ? slots.rightPoints : [])
    .map((s) => String(s ?? "").trim())
    .filter(Boolean)
    .slice(0, 4);

  const safeLeft = leftPoints.length > 0 ? leftPoints : ["Manual timeline setup", "Slow revisions"];
  const safeRight = rightPoints.length > 0 ? rightPoints : ["Prompt-to-scene flow", "Consistent layout polish"];

  const p0 = useEntranceProgress(0, mood.defaultEasing);
  const pLeft = useEntranceProgress(4, mood.defaultEasing);
  const pRight = useEntranceProgress(8, mood.defaultEasing);

  const pointSize = Math.round((isPortrait ? 26 : 28) * scale);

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
          gap: Math.round(28 * scale),
        }}
      >
        {title ? (
          <h2
            data-audit-role="text"
            data-audit-bg={palette.background}
            dir="auto"
            style={{
              ...TEXT_SAFE_STYLE,
              ...getEntranceTransform(p0, mood.defaultEntrance, 16),
              margin: 0,
              fontSize: clampFontSize(
                Math.round(52 * scale),
                title,
                40,
                Math.round(32 * scale)
              ),
              fontWeight: mood.titleWeight,
              letterSpacing: mood.letterTracking,
              lineHeight: 1.2,
              color: palette.text,
              textAlign: variant === "a" ? "center" : "left",
            }}
          >
            {title}
          </h2>
        ) : null}

        <div
          style={{
            display: "flex",
            flexDirection: isPortrait ? "column" : "row",
            gap: Math.round(24 * scale),
            alignItems: "stretch",
          }}
        >
          {/* Left Column */}
          <div
            data-audit-role="box"
            style={{
              ...getEntranceTransform(pLeft, mood.defaultEntrance, 20),
              flex: 1,
              padding: Math.round(34 * scale),
              borderRadius: safeRadius(22, mood),
              backgroundColor: palette.surface,
              border: `2px solid ${mixHex(palette.surface, palette.muted, 0.25)}`,
              display: "flex",
              flexDirection: "column",
              gap: Math.round(18 * scale),
            }}
          >
            <div
              data-audit-role="text"
              data-audit-bg={palette.surface}
              dir="auto"
              style={{
                ...TEXT_SAFE_STYLE,
                fontSize: Math.round(32 * scale),
                fontWeight: mood.titleWeight,
                color: palette.muted,
                lineHeight: 1.2,
              }}
            >
              {leftLabel}
            </div>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: Math.round(12 * scale),
              }}
            >
              {safeLeft.map((pt, idx) => (
                <p
                  key={idx}
                  data-audit-role="text"
                  data-audit-bg={palette.surface}
                  dir="auto"
                  style={{
                    margin: 0,
                    fontSize: pointSize,
                    fontWeight: mood.bodyWeight,
                    color: palette.text,
                    lineHeight: 1.32,
                    fontFamily: MOTION_BODY_FONT,
                    overflowWrap: "anywhere",
                    wordBreak: "break-word",
                  }}
                >
                  • {pt}
                </p>
              ))}
            </div>
          </div>

          {/* Right Column */}
          <div
            data-audit-role="box"
            style={{
              ...getEntranceTransform(pRight, mood.defaultEntrance, 20),
              flex: 1,
              padding: Math.round(34 * scale),
              borderRadius: safeRadius(22, mood),
              backgroundColor:
                variant === "b" ? palette.accent : palette.surface,
              border:
                variant === "b"
                  ? "none"
                  : `2px solid ${palette.accent}`,
              display: "flex",
              flexDirection: "column",
              gap: Math.round(18 * scale),
            }}
          >
            <div
              data-audit-role="text"
              data-audit-bg={variant === "b" ? palette.accent : palette.surface}
              dir="auto"
              style={{
                ...TEXT_SAFE_STYLE,
                fontSize: Math.round(32 * scale),
                fontWeight: mood.titleWeight,
                color: variant === "b" ? palette.onAccent : palette.accent,
                lineHeight: 1.2,
              }}
            >
              {rightLabel}
            </div>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: Math.round(12 * scale),
              }}
            >
              {safeRight.map((pt, idx) => (
                <p
                  key={idx}
                  data-audit-role="text"
                  data-audit-bg={variant === "b" ? palette.accent : palette.surface}
                  dir="auto"
                  style={{
                    margin: 0,
                    fontSize: pointSize,
                    fontWeight: mood.bodyWeight,
                    color: variant === "b" ? palette.onAccent : palette.text,
                    lineHeight: 1.32,
                    fontFamily: MOTION_BODY_FONT,
                    overflowWrap: "anywhere",
                    wordBreak: "break-word",
                  }}
                >
                  • {pt}
                </p>
              ))}
            </div>
          </div>
        </div>
      </div>
    </SceneFrame>
  );
}
