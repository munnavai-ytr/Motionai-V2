"use client";

import React from "react";
import { AbsoluteFill, Sequence, interpolate, useCurrentFrame } from "remotion";
import { getLayoutDefinition } from "@/lib/motion-kit/layouts/registry";
import {
  ASPECT_RATIO_DIMENSIONS,
  ensureContrast,
  getMood,
  getPalette,
} from "@/lib/motion-kit/tokens";
import type {
  SceneSpec,
  TransitionType,
  VideoSpec,
} from "@/lib/motion-kit/types";

export interface TimedSceneEntry {
  scene: SceneSpec;
  index: number;
  startFrame: number;
  durationInFrames: number;
  transitionFrames: number;
}

export interface CompositionTiming {
  width: number;
  height: number;
  fps: number;
  totalFrames: number;
  scenes: TimedSceneEntry[];
}

export function getCompositionTiming(spec: VideoSpec): CompositionTiming {
  const fps = spec.fps || 30;
  const dims = ASPECT_RATIO_DIMENSIONS[spec.aspectRatio] ?? ASPECT_RATIO_DIMENSIONS["16:9"];
  const entries: TimedSceneEntry[] = [];
  let cursor = 0;

  spec.scenes.forEach((scene, idx) => {
    const durationInFrames = Math.max(15, Math.round(scene.durationSeconds * fps));
    const maxOverlap = Math.min(10, Math.floor(durationInFrames / 4));
    const overlap = idx === 0 || scene.transition === "cut" ? 0 : maxOverlap;
    const startFrame = Math.max(0, cursor - overlap);

    entries.push({
      scene,
      index: idx,
      startFrame,
      durationInFrames,
      transitionFrames: overlap,
    });

    cursor = startFrame + durationInFrames;
  });

  return {
    width: dims.width,
    height: dims.height,
    fps,
    totalFrames: Math.max(30, cursor),
    scenes: entries,
  };
}

interface TransitionLayerProps {
  transition: TransitionType;
  transitionFrames: number;
  isFirst: boolean;
  children: React.ReactNode;
}

function TransitionLayer({
  transition,
  transitionFrames,
  isFirst,
  children,
}: TransitionLayerProps) {
  const frame = useCurrentFrame();

  if (isFirst || transition === "cut" || transitionFrames <= 0) {
    return <AbsoluteFill>{children}</AbsoluteFill>;
  }

  const progress = interpolate(frame, [0, transitionFrames], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  let style: React.CSSProperties = {};

  switch (transition) {
    case "push-left":
      style = {
        transform: `translateX(${(1 - progress) * 100}%)`,
      };
      break;
    case "push-right":
      style = {
        transform: `translateX(${-(1 - progress) * 100}%)`,
      };
      break;
    case "wipe": {
      const rightInset = Math.max(0, (1 - progress) * 100);
      style = {
        clipPath: `inset(0 ${rightInset}% 0 0)`,
      };
      break;
    }
    case "zoom-through":
      style = {
        opacity: progress,
        transform: `scale(${0.92 + progress * 0.08})`,
      };
      break;
    case "fade":
    default:
      style = {
        opacity: progress,
      };
      break;
  }

  return <AbsoluteFill style={style}>{children}</AbsoluteFill>;
}

export type VideoFromSpecProps = {
  spec: VideoSpec;
};

export const VideoFromSpec: React.FC<VideoFromSpecProps> = ({ spec }) => {
  const palette = ensureContrast(getPalette(spec.palette));
  const mood = getMood(spec.mood);
  const timing = getCompositionTiming(spec);

  return (
    <AbsoluteFill style={{ backgroundColor: palette.background }}>
      {timing.scenes.map((entry) => {
        const def = getLayoutDefinition(entry.scene.layout);
        const LayoutComponent = def.component;

        return (
          <Sequence
            key={entry.scene.id}
            from={entry.startFrame}
            durationInFrames={entry.durationInFrames}
          >
            <TransitionLayer
              transition={entry.scene.transition}
              transitionFrames={entry.transitionFrames}
              isFirst={entry.index === 0}
            >
              <LayoutComponent
                slots={entry.scene.slots}
                variant={entry.scene.variant}
                palette={palette}
                mood={mood}
                aspectRatio={spec.aspectRatio}
                durationInFrames={entry.durationInFrames}
              />
            </TransitionLayer>
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};
