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
import type { QuoteSlots } from "@/lib/motion-kit/types";

export function QuoteLayout({
  slots,
  variant,
  palette,
  mood,
  aspectRatio,
  durationInFrames,
}: LayoutComponentProps<QuoteSlots>) {
  const { width, height } = useVideoConfig();
  const scale = resolveFontScale(width, height);
  const isPortrait = height > width;

  const quote =
    (slots.quote ?? "").trim() ||
    "Clarity in motion makes complex ideas feel effortless.";
  const author = (slots.author ?? "").trim() || "Creative Director";
  const role = (slots.role ?? "").trim();

  const p0 = useEntranceProgress(0, mood.defaultEasing);
  const p1 = useEntranceProgress(6, mood.defaultEasing);
  const p2 = useEntranceProgress(11, mood.defaultEasing);

  const quoteSize = clampFontSize(
    Math.round((isPortrait ? 50 : 54) * scale),
    quote,
    90,
    Math.round(30 * scale)
  );

  const containerBg = variant === "b" ? palette.surface : palette.background;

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
          alignItems: variant === "a" ? "center" : "flex-start",
        }}
      >
        <div
          data-audit-role="box"
          style={{
            ...getEntranceTransform(p0, mood.defaultEntrance, 20),
            width: "100%",
            maxWidth: variant === "a" ? "88%" : "100%",
            padding: variant === "b" ? Math.round(48 * scale) : Math.round(24 * scale),
            borderRadius: safeRadius(24, mood),
            backgroundColor: variant === "b" ? palette.surface : "transparent",
            border:
              variant === "b"
                ? `2px solid ${mixHex(palette.surface, palette.accent, 0.35)}`
                : "none",
            display: "flex",
            flexDirection: "column",
            alignItems: variant === "a" ? "center" : "flex-start",
            textAlign: variant === "a" ? "center" : "left",
            gap: Math.round(28 * scale),
          }}
        >
          <span
            aria-hidden="true"
            style={{
              fontSize: Math.round(72 * scale),
              lineHeight: 0.7,
              fontWeight: 700,
              color: palette.accent,
            }}
          >
            &ldquo;
          </span>

          <blockquote
            data-audit-role="text"
            data-audit-bg={containerBg}
            dir="auto"
            style={{
              ...TEXT_SAFE_STYLE,
              ...getEntranceTransform(p1, mood.defaultEntrance, 16),
              margin: 0,
              fontSize: quoteSize,
              fontWeight: mood.titleWeight,
              letterSpacing: mood.letterTracking,
              lineHeight: 1.25,
              color: palette.text,
            }}
          >
            {quote}
          </blockquote>

          <div
            style={{
              ...getEntranceTransform(p2, mood.defaultEntrance, 12),
              display: "flex",
              flexDirection: "column",
              gap: Math.round(4 * scale),
            }}
          >
            <span
              data-audit-role="text"
              data-audit-bg={containerBg}
              dir="auto"
              style={{
                fontSize: Math.round(28 * scale),
                fontWeight: mood.titleWeight,
                color: palette.accent2,
                lineHeight: 1.25,
                fontFamily: MOTION_BODY_FONT,
              }}
            >
              {author}
            </span>
            {role ? (
              <span
                data-audit-role="text"
                data-audit-bg={containerBg}
                dir="auto"
                style={{
                  fontSize: Math.round(24 * scale),
                  fontWeight: mood.bodyWeight,
                  color: palette.muted,
                  lineHeight: 1.3,
                  fontFamily: MOTION_BODY_FONT,
                }}
              >
                {role}
              </span>
            ) : null}
          </div>
        </div>
      </div>
    </SceneFrame>
  );
}
