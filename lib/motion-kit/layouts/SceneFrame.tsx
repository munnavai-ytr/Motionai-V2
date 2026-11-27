"use client";

import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import {
  ASPECT_RATIO_DIMENSIONS,
  MOTION_BODY_FONT,
  MOTION_DISPLAY_FONT,
  mixHex,
} from "@/lib/motion-kit/tokens";
import type {
  AspectRatio,
  ColorPalette,
  EasingStyle,
  EntranceStyle,
  MoodPreset,
} from "@/lib/motion-kit/types";

export interface LayoutComponentProps<T = Record<string, unknown>> {
  slots: T;
  variant: "a" | "b";
  palette: ColorPalette;
  mood: MoodPreset;
  aspectRatio: AspectRatio;
  durationInFrames: number;
}

export function resolveSpringConfig(easing: EasingStyle) {
  switch (easing) {
    case "snappy":
      return { damping: 16, stiffness: 200, mass: 0.8 };
    case "elastic":
      return { damping: 11, stiffness: 180, mass: 0.9 };
    case "editorial":
      return { damping: 26, stiffness: 120, mass: 1.0 };
    case "smooth":
    default:
      return { damping: 22, stiffness: 140, mass: 0.95 };
  }
}

export function useEntranceProgress(
  delayFrames = 0,
  easing: EasingStyle = "smooth"
): number {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({
    frame: Math.max(0, frame - delayFrames),
    fps,
    config: resolveSpringConfig(easing),
    durationInFrames: Math.max(14, Math.round(fps * 0.55)),
  });
}

export function getEntranceTransform(
  progress: number,
  style: EntranceStyle,
  distancePx = 28
): React.CSSProperties {
  // Keep frame 0 subtly visible (>= 0.25 opacity) so frame 0 is never an empty canvas
  const opacity = interpolate(progress, [0, 1], [0.25, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  switch (style) {
    case "scale-fade": {
      const scale = interpolate(progress, [0, 1], [0.94, 1]);
      return { opacity, transform: `scale(${scale})` };
    }
    case "pop-spring": {
      const scale = interpolate(progress, [0, 1], [0.88, 1]);
      const y = interpolate(progress, [0, 1], [14, 0]);
      return { opacity, transform: `translateY(${y}px) scale(${scale})` };
    }
    case "wipe-reveal": {
      const x = interpolate(progress, [0, 1], [-distancePx, 0]);
      return { opacity, transform: `translateX(${x}px)` };
    }
    case "type-drift": {
      const y = interpolate(progress, [0, 1], [12, 0]);
      return { opacity, transform: `translateY(${y}px)` };
    }
    case "slide-up":
    default: {
      const y = interpolate(progress, [0, 1], [distancePx, 0]);
      return { opacity, transform: `translateY(${y}px)` };
    }
  }
}

export function clampFontSize(
  basePx: number,
  text: string,
  softLimit: number,
  minPx: number
): number {
  const len = text.trim().length;
  if (len <= softLimit) return basePx;
  const ratio = Math.max(0.55, softLimit / len);
  return Math.max(minPx, Math.round(basePx * Math.sqrt(ratio)));
}

export function resolveFontScale(width: number, height: number): number {
  const minDim = Math.min(width, height);
  return minDim / 1080;
}

export function safeRadius(basePx: number, mood: MoodPreset): number {
  return Math.round(basePx * mood.borderRadiusScale);
}

interface SceneFrameProps {
  palette: ColorPalette;
  mood: MoodPreset;
  aspectRatio: AspectRatio;
  durationInFrames: number;
  children: React.ReactNode;
}

export function SceneFrame({
  palette,
  mood,
  aspectRatio,
  durationInFrames,
  children,
}: SceneFrameProps) {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const safeArea = ASPECT_RATIO_DIMENSIONS[aspectRatio].safeArea;

  // Subtle exit fade over final 6 frames
  const exitStart = Math.max(1, durationInFrames - 6);
  const exitOpacity =
    durationInFrames > 12 && frame >= exitStart
      ? interpolate(frame, [exitStart, durationInFrames], [1, 0.85], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })
      : 1;

  const gridLineColor = mixHex(palette.background, palette.muted, 0.14);
  const glowColor = mixHex(palette.background, palette.accent, 0.22);
  const gradEnd = mixHex(palette.background, palette.surface, 0.85);

  let backgroundImage = "none";
  let backgroundSize: string | undefined = undefined;

  if (mood.backgroundTreatment === "gradient") {
    backgroundImage = `linear-gradient(135deg, ${palette.background} 0%, ${gradEnd} 55%, ${mixHex(palette.background, palette.accent2, 0.14)} 100%)`;
  } else if (mood.backgroundTreatment === "radial-glow") {
    backgroundImage = `radial-gradient(circle at 78% 22%, ${glowColor} 0%, ${palette.background} 62%)`;
  } else if (mood.backgroundTreatment === "grid") {
    backgroundImage = `linear-gradient(to right, ${gridLineColor} 1px, transparent 1px), linear-gradient(to bottom, ${gridLineColor} 1px, transparent 1px)`;
    backgroundSize = `${Math.round(width / 16)}px ${Math.round(width / 16)}px`;
  } else if (mood.backgroundTreatment === "dots") {
    backgroundImage = `radial-gradient(${gridLineColor} 2px, transparent 2px)`;
    backgroundSize = `${Math.round(width / 24)}px ${Math.round(width / 24)}px`;
  }

  return (
    <AbsoluteFill
      data-scene-root="true"
      style={{
        backgroundColor: palette.background,
        backgroundImage,
        backgroundSize,
        color: palette.text,
        fontFamily: MOTION_BODY_FONT,
        opacity: exitOpacity,
      }}
    >
      <div
        data-safe-container="true"
        style={{
          position: "absolute",
          top: safeArea.top,
          right: safeArea.right,
          bottom: safeArea.bottom,
          left: safeArea.left,
          width: width - safeArea.left - safeArea.right,
          height: height - safeArea.top - safeArea.bottom,
          display: "flex",
          flexDirection: "column",
          boxSizing: "border-box",
          overflow: "hidden",
        }}
      >
        {children}
      </div>
    </AbsoluteFill>
  );
}

export const TEXT_SAFE_STYLE: React.CSSProperties = {
  overflowWrap: "anywhere",
  wordBreak: "break-word",
  fontFamily: MOTION_DISPLAY_FONT,
};
