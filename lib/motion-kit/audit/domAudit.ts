"use client";

import React from "react";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import { Thumbnail } from "@remotion/player";
import { getLayoutDefinition } from "@/lib/motion-kit/layouts/registry";
import {
  applyAutoFixPass,
  buildAuditReport,
  runStructuralAuditChecks,
} from "@/lib/motion-kit/audit/rules";
import {
  ASPECT_RATIO_DIMENSIONS,
  ensureContrast,
  getContrastRatio,
  getMood,
  getPalette,
  mixHex,
  normalizeHex,
} from "@/lib/motion-kit/tokens";
import type {
  AuditIssue,
  AuditReport,
  AutoFixChange,
  AutoFixResult,
  SceneSpec,
  VideoSpec,
} from "@/lib/motion-kit/types";

function parseCssColorToRgb(colorStr: string): {
  r: number;
  g: number;
  b: number;
  a: number;
} | null {
  const trimmed = colorStr.trim().toLowerCase();
  if (!trimmed || trimmed === "transparent" || trimmed === "none") return null;

  const rgbaMatch = trimmed.match(
    /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)$/
  );
  if (rgbaMatch) {
    return {
      r: Number(rgbaMatch[1]),
      g: Number(rgbaMatch[2]),
      b: Number(rgbaMatch[3]),
      a: rgbaMatch[4] !== undefined ? Number(rgbaMatch[4]) : 1,
    };
  }

  if (trimmed.startsWith("#")) {
    const hex = normalizeHex(trimmed).slice(1);
    return {
      r: parseInt(hex.slice(0, 2), 16),
      g: parseInt(hex.slice(2, 4), 16),
      b: parseInt(hex.slice(4, 6), 16),
      a: 1,
    };
  }

  return null;
}

function rgbToHexString(r: number, g: number, b: number): string {
  const toHex = (v: number) =>
    Math.max(0, Math.min(255, Math.round(v)))
      .toString(16)
      .padStart(2, "0")
      .toUpperCase();
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function compositeOver(
  fg: { r: number; g: number; b: number; a: number },
  bgHex: string
): string {
  if (fg.a >= 0.99) return rgbToHexString(fg.r, fg.g, fg.b);
  const bgRgb = parseCssColorToRgb(bgHex) ?? { r: 0, g: 0, b: 0, a: 1 };
  const alpha = Math.max(0, Math.min(1, fg.a));
  return rgbToHexString(
    fg.r * alpha + bgRgb.r * (1 - alpha),
    fg.g * alpha + bgRgb.g * (1 - alpha),
    fg.b * alpha + bgRgb.b * (1 - alpha)
  );
}

function resolveEffectiveBackgroundHex(
  el: HTMLElement,
  fallbackBgHex: string
): string {
  const layers: { r: number; g: number; b: number; a: number }[] = [];
  let cursor: HTMLElement | null = el;

  while (cursor) {
    const style = window.getComputedStyle(cursor);
    const parsed = parseCssColorToRgb(style.backgroundColor);
    if (parsed && parsed.a > 0.01) {
      layers.unshift(parsed);
      if (parsed.a >= 0.99) break;
    }
    if (cursor.getAttribute("data-scene-root") === "true") break;
    cursor = cursor.parentElement;
  }

  let current = normalizeHex(fallbackBgHex);
  for (const layer of layers) {
    current = compositeOver(layer, current);
  }
  return current;
}

function rectsOverlap(a: DOMRect, b: DOMRect, tolerance = 4): boolean {
  if (a.width <= 0 || a.height <= 0 || b.width <= 0 || b.height <= 0) {
    return false;
  }
  const xOverlap = Math.min(a.right, b.right) - Math.max(a.left, b.left);
  const yOverlap = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
  return xOverlap > tolerance && yOverlap > tolerance;
}

function auditMountedFrame(params: {
  mountRoot: HTMLElement;
  scene: SceneSpec;
  sceneIndex: number;
  spec: VideoSpec;
  frame: number;
  isFirstFrame: boolean;
}): AuditIssue[] {
  const { mountRoot, scene, sceneIndex, spec, frame, isFirstFrame } = params;
  const issues: AuditIssue[] = [];
  const { width, height, safeArea } = ASPECT_RATIO_DIMENSIONS[spec.aspectRatio];
  const palette = ensureContrast(getPalette(spec.palette));
  const minDim = Math.min(width, height);
  const minLegiblePx = Math.max(16, Math.round(18 * (minDim / 1080)));
  const rootRect = mountRoot.getBoundingClientRect();

  // (a) No empty first frame
  const sceneRoot = mountRoot.querySelector<HTMLElement>('[data-scene-root="true"]');
  if (isFirstFrame) {
    const textEls = Array.from(
      mountRoot.querySelectorAll<HTMLElement>('[data-audit-role="text"]')
    );
    const hasVisibleElement = textEls.some((el) => {
      const style = window.getComputedStyle(el);
      const rect = el.getBoundingClientRect();
      return (
        parseFloat(style.opacity || "1") > 0.05 &&
        rect.width > 1 &&
        rect.height > 1 &&
        (el.textContent ?? "").trim().length > 0
      );
    });

    if (!sceneRoot || !hasVisibleElement) {
      issues.push({
        id: `scene-${sceneIndex}-empty-first-frame`,
        code: "empty-first-frame",
        severity: "error",
        sceneIndex,
        sceneId: scene.id,
        message: `Scene ${sceneIndex + 1} renders an empty frame at frame 0.`,
        autoFixable: false,
      });
    }
  }

  // (h) Reasonable DOM/SVG node count per scene
  const totalNodes = mountRoot.querySelectorAll("*").length;
  if (totalNodes > 220) {
    issues.push({
      id: `scene-${sceneIndex}-excessive-nodes-${frame}`,
      code: "excessive-nodes",
      severity: "error",
      sceneIndex,
      sceneId: scene.id,
      message: `Scene ${sceneIndex + 1} has ${totalNodes} DOM nodes (exceeds clutter threshold).`,
      autoFixable: false,
    });
  } else if (totalNodes > 140) {
    issues.push({
      id: `scene-${sceneIndex}-high-nodes-${frame}`,
      code: "excessive-nodes",
      severity: "warning",
      sceneIndex,
      sceneId: scene.id,
      message: `Scene ${sceneIndex + 1} has ${totalNodes} DOM nodes.`,
      autoFixable: false,
    });
  }

  // Check all text elements at hold frame (and overflow/safe-area)
  const textEls = Array.from(
    mountRoot.querySelectorAll<HTMLElement>('[data-audit-role="text"]')
  );

  for (let tIdx = 0; tIdx < textEls.length; tIdx++) {
    const el = textEls[tIdx];
    const style = window.getComputedStyle(el);
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) continue;

    // Normalize coordinates relative to the composition root
    const scaleX = rootRect.width > 0 ? width / rootRect.width : 1;
    const scaleY = rootRect.height > 0 ? height / rootRect.height : 1;
    const relLeft = (rect.left - rootRect.left) * scaleX;
    const relRight = (rect.right - rootRect.left) * scaleX;
    const relTop = (rect.top - rootRect.top) * scaleY;
    const relBottom = (rect.bottom - rootRect.top) * scaleY;

    // (b) No text overflowing its container
    if (el.clientWidth > 0 && el.scrollWidth > el.clientWidth + 6) {
      issues.push({
        id: `scene-${sceneIndex}-overflow-x-${tIdx}-${frame}`,
        code: "text-overflow",
        severity: "error",
        sceneIndex,
        sceneId: scene.id,
        message: `Scene ${sceneIndex + 1} text overflows its horizontal bounds.`,
        autoFixable: true,
      });
    }

    // (c) No text clipped by an overflow:hidden ancestor
    let ancestor: HTMLElement | null = el.parentElement;
    while (ancestor && ancestor !== mountRoot) {
      const aStyle = window.getComputedStyle(ancestor);
      if (aStyle.overflowX === "hidden" || aStyle.overflowY === "hidden") {
        const aRect = ancestor.getBoundingClientRect();
        const clipped =
          rect.left < aRect.left - 3 ||
          rect.right > aRect.right + 3 ||
          rect.top < aRect.top - 3 ||
          rect.bottom > aRect.bottom + 3;
        if (clipped) {
          issues.push({
            id: `scene-${sceneIndex}-clipped-${tIdx}-${frame}`,
            code: "clipped-by-ancestor",
            severity: "error",
            sceneIndex,
            sceneId: scene.id,
            message: `Scene ${sceneIndex + 1} text is clipped by an overflow:hidden container.`,
            autoFixable: true,
          });
          break;
        }
      }
      ancestor = ancestor.parentElement;
    }

    // (d) Minimum legible font size relative to canvas size
    const fontSizePx = parseFloat(style.fontSize || "0") * scaleY;
    if (fontSizePx > 0 && fontSizePx < minLegiblePx) {
      issues.push({
        id: `scene-${sceneIndex}-min-font-${tIdx}-${frame}`,
        code: "min-font-size",
        severity: "warning",
        sceneIndex,
        sceneId: scene.id,
        message: `Scene ${sceneIndex + 1} font size (${Math.round(fontSizePx)}px) is below recommended ${minLegiblePx}px.`,
        autoFixable: false,
      });
    }

    // (e) WCAG contrast against real composited background
    const fgRgb = parseCssColorToRgb(style.color);
    const declaredBg = el.getAttribute("data-audit-bg") || palette.background;
    const realBgHex = resolveEffectiveBackgroundHex(el, declaredBg);
    const fgHex = fgRgb
      ? rgbToHexString(fgRgb.r, fgRgb.g, fgRgb.b)
      : palette.text;

    const fontWeight = parseInt(style.fontWeight || "400", 10);
    const isLargeBold =
      fontSizePx >= 32 * (minDim / 1080) ||
      (fontSizePx >= 24 * (minDim / 1080) && fontWeight >= 700);
    const requiredContrast = isLargeBold ? 3.0 : 4.5;

    // Also test against gradient blended surface for gradient/radial moods
    const compositedContrast = getContrastRatio(fgHex, realBgHex);
    const blendedBgContrast = getContrastRatio(
      fgHex,
      mixHex(realBgHex, palette.accent2, 0.14)
    );
    const worstContrast = Math.min(compositedContrast, blendedBgContrast);

    if (worstContrast < requiredContrast) {
      issues.push({
        id: `scene-${sceneIndex}-contrast-${tIdx}-${frame}`,
        code: "wcag-contrast",
        severity: "error",
        sceneIndex,
        sceneId: scene.id,
        message: `Scene ${sceneIndex + 1} text contrast (${worstContrast.toFixed(2)}:1) is below ${requiredContrast}:1.`,
        autoFixable: true,
      });
    }

    // (f) Safe-area margin compliance
    const outsideSafeArea =
      relLeft < safeArea.left - 4 ||
      relRight > width - safeArea.right + 4 ||
      relTop < safeArea.top - 4 ||
      relBottom > height - safeArea.bottom + 4;

    if (outsideSafeArea) {
      issues.push({
        id: `scene-${sceneIndex}-safe-area-${tIdx}-${frame}`,
        code: "safe-area-violation",
        severity: "error",
        sceneIndex,
        sceneId: scene.id,
        message: `Scene ${sceneIndex + 1} element extends outside ${spec.aspectRatio} safe-area insets.`,
        autoFixable: true,
      });
    }
  }

  // (g) Overlapping text/button bounding boxes (hold frame)
  if (!isFirstFrame) {
    for (let i = 0; i < textEls.length; i++) {
      for (let j = i + 1; j < textEls.length; j++) {
        const elA = textEls[i];
        const elB = textEls[j];
        if (elA.contains(elB) || elB.contains(elA)) continue;
        const rectA = elA.getBoundingClientRect();
        const rectB = elB.getBoundingClientRect();
        if (rectsOverlap(rectA, rectB, 6)) {
          issues.push({
            id: `scene-${sceneIndex}-overlap-${i}-${j}`,
            code: "overlapping-boxes",
            severity: "error",
            sceneIndex,
            sceneId: scene.id,
            message: `Scene ${sceneIndex + 1} has overlapping text elements.`,
            autoFixable: true,
          });
        }
      }
    }
  }

  return issues;
}

function dedupeIssues(issues: AuditIssue[]): AuditIssue[] {
  const seen = new Map<string, AuditIssue>();
  for (const issue of issues) {
    const key = `${issue.code}:${issue.sceneIndex ?? "global"}:${issue.message}`;
    if (!seen.has(key)) {
      seen.set(key, issue);
    }
  }
  return Array.from(seen.values());
}

export function runAudit(spec: VideoSpec): AuditReport {
  const structuralIssues = runStructuralAuditChecks(spec);

  // If invoked outside a browser DOM, return structural audit report
  if (typeof document === "undefined") {
    return buildAuditReport(spec, dedupeIssues(structuralIssues));
  }

  const { width, height } = ASPECT_RATIO_DIMENSIONS[spec.aspectRatio];
  const palette = ensureContrast(getPalette(spec.palette));
  const mood = getMood(spec.mood);
  const fps = spec.fps || 30;

  const host = document.createElement("div");
  host.setAttribute("data-kinoframe-audit-host", "true");
  host.style.position = "fixed";
  host.style.left = "-99999px";
  host.style.top = "0px";
  host.style.width = `${width}px`;
  host.style.height = `${height}px`;
  host.style.pointerEvents = "none";
  host.style.opacity = "0";
  host.style.overflow = "hidden";
  document.body.appendChild(host);

  const root = createRoot(host);
  const domIssues: AuditIssue[] = [];

  try {
    spec.scenes.forEach((scene, idx) => {
      const def = getLayoutDefinition(scene.layout);
      const LayoutComponent = def.component;
      const durationInFrames = Math.max(15, Math.round(scene.durationSeconds * fps));
      const framesToTest = [
        { frame: 0, isFirstFrame: true },
        { frame: Math.max(1, Math.round(durationInFrames * 0.7)), isFirstFrame: false },
      ];

      const AuditSceneHost = () =>
        React.createElement(LayoutComponent, {
          slots: scene.slots,
          variant: scene.variant,
          palette,
          mood,
          aspectRatio: spec.aspectRatio,
          durationInFrames,
        });

      for (const sample of framesToTest) {
        flushSync(() => {
          root.render(
            React.createElement(Thumbnail, {
              component: AuditSceneHost,
              inputProps: {},
              frameToDisplay: sample.frame,
              durationInFrames,
              compositionWidth: width,
              compositionHeight: height,
              fps,
              noSuspense: true,
              style: { width, height },
            })
          );
        });

        const mountedIssues = auditMountedFrame({
          mountRoot: host,
          scene,
          sceneIndex: idx,
          spec,
          frame: sample.frame,
          isFirstFrame: sample.isFirstFrame,
        });
        domIssues.push(...mountedIssues);
      }
    });
  } finally {
    root.unmount();
    host.remove();
  }

  return buildAuditReport(spec, dedupeIssues([...structuralIssues, ...domIssues]));
}

export function autoFix(
  initialSpec: VideoSpec,
  initialReport?: AuditReport
): AutoFixResult {
  let currentSpec = initialSpec;
  let currentReport = initialReport ?? runAudit(currentSpec);
  const allChanges: AutoFixChange[] = [];
  let passesRun = 0;

  for (let pass = 0; pass < 3; pass++) {
    const hasFixableIssues = currentReport.issues.some((i) => i.autoFixable);
    if (!hasFixableIssues) break;

    const fixed = applyAutoFixPass(currentSpec, currentReport);
    if (fixed.changes.length === 0) break;

    passesRun += 1;
    allChanges.push(...fixed.changes);
    currentSpec = fixed.spec;
    currentReport = runAudit(currentSpec);
  }

  return {
    spec: currentSpec,
    report: currentReport,
    changes: allChanges,
    passesRun,
  };
}

export function runAuditAndAutoFix(spec: VideoSpec): AutoFixResult {
  const initialReport = runAudit(spec);
  return autoFix(spec, initialReport);
}
