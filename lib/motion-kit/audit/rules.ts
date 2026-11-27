import { getLayoutDefinition, isValidLayoutId } from "@/lib/motion-kit/layouts/registry";
import {
  COLOR_PALETTES,
  ensureContrast,
  getContrastRatio,
  getPalette,
} from "@/lib/motion-kit/tokens";
import type {
  AuditIssue,
  AuditReport,
  AutoFixChange,
  LayoutId,
  SceneSpec,
  TransitionType,
  VideoSpec,
} from "@/lib/motion-kit/types";

const TRANSITION_POOL: TransitionType[] = [
  "fade",
  "push-left",
  "wipe",
  "push-right",
  "zoom-through",
  "cut",
];

const DIVERSITY_LAYOUT_POOL: LayoutId[] = [
  "feature",
  "stat",
  "list",
  "quote",
  "bars",
  "compare",
  "hook",
];

export function trimAtWordBoundary(value: string, maxLength: number): string {
  const cleaned = value.trim();
  if (cleaned.length <= maxLength) return cleaned;
  const slice = cleaned.slice(0, Math.max(1, maxLength - 1));
  const lastSpace = slice.lastIndexOf(" ");
  if (lastSpace > Math.floor(maxLength * 0.45)) {
    return `${slice.slice(0, lastSpace).trimEnd()}…`;
  }
  return `${slice.trimEnd()}…`;
}

export function computeTotalDurationSeconds(scenes: SceneSpec[]): number {
  return Number(
    scenes.reduce((acc, s) => acc + Math.max(1, s.durationSeconds), 0).toFixed(2)
  );
}

export function runStructuralAuditChecks(spec: VideoSpec): AuditIssue[] {
  const issues: AuditIssue[] = [];
  const palette = ensureContrast(getPalette(spec.palette));

  // Palette WCAG contrast check
  const textBgRatio = getContrastRatio(palette.text, palette.background);
  const textSurfaceRatio = getContrastRatio(palette.text, palette.surface);
  if (textBgRatio < 4.5 || textSurfaceRatio < 4.5) {
    issues.push({
      id: "palette-text-contrast",
      code: "wcag-contrast",
      severity: "error",
      sceneIndex: null,
      message: `Palette "${palette.name}" primary text contrast is below WCAG AA (${Math.min(textBgRatio, textSurfaceRatio).toFixed(2)}:1).`,
      autoFixable: true,
    });
  }

  const mutedBgRatio = getContrastRatio(palette.muted, palette.background);
  const mutedSurfaceRatio = getContrastRatio(palette.muted, palette.surface);
  if (mutedBgRatio < 4.5 || mutedSurfaceRatio < 4.5) {
    issues.push({
      id: "palette-muted-contrast",
      code: "wcag-contrast",
      severity: "error",
      sceneIndex: null,
      message: `Palette "${palette.name}" muted text contrast is below WCAG AA (${Math.min(mutedBgRatio, mutedSurfaceRatio).toFixed(2)}:1).`,
      autoFixable: true,
    });
  }

  // Per-scene slot schema & adjacency checks
  spec.scenes.forEach((scene, idx) => {
    if (!isValidLayoutId(scene.layout)) {
      issues.push({
        id: `scene-${idx}-invalid-layout`,
        code: "invalid-slot",
        severity: "error",
        sceneIndex: idx,
        sceneId: scene.id,
        message: `Scene ${idx + 1} uses unknown layout "${String(scene.layout)}".`,
        autoFixable: true,
      });
      return;
    }

    const def = getLayoutDefinition(scene.layout);
    for (const field of def.schema) {
      const raw = scene.slots?.[field.key];
      if (field.type === "string") {
        const str = typeof raw === "string" ? raw.trim() : "";
        if (field.required && !str) {
          issues.push({
            id: `scene-${idx}-missing-${field.key}`,
            code: "invalid-slot",
            severity: "error",
            sceneIndex: idx,
            sceneId: scene.id,
            message: `Scene ${idx + 1} (${def.id}) is missing required slot "${field.key}".`,
            autoFixable: true,
          });
        } else if (field.maxLength && str.length > field.maxLength) {
          issues.push({
            id: `scene-${idx}-long-${field.key}`,
            code: "text-overflow",
            severity: "warning",
            sceneIndex: idx,
            sceneId: scene.id,
            message: `Scene ${idx + 1} slot "${field.key}" (${str.length} chars) exceeds max ${field.maxLength} chars.`,
            autoFixable: true,
          });
        }
      } else if (field.type === "string[]") {
        const arr = Array.isArray(raw) ? raw : [];
        if (field.required && arr.length === 0) {
          issues.push({
            id: `scene-${idx}-missing-${field.key}`,
            code: "invalid-slot",
            severity: "error",
            sceneIndex: idx,
            sceneId: scene.id,
            message: `Scene ${idx + 1} (${def.id}) requires items in "${field.key}".`,
            autoFixable: true,
          });
        }
        if (field.maxItems && arr.length > field.maxItems) {
          issues.push({
            id: `scene-${idx}-many-${field.key}`,
            code: "text-overflow",
            severity: "warning",
            sceneIndex: idx,
            sceneId: scene.id,
            message: `Scene ${idx + 1} slot "${field.key}" has ${arr.length} items (max ${field.maxItems}).`,
            autoFixable: true,
          });
        }
        if (field.maxLength) {
          const tooLong = arr.some(
            (item) => String(item ?? "").trim().length > field.maxLength!
          );
          if (tooLong) {
            issues.push({
              id: `scene-${idx}-long-item-${field.key}`,
              code: "text-overflow",
              severity: "warning",
              sceneIndex: idx,
              sceneId: scene.id,
              message: `Scene ${idx + 1} has an item in "${field.key}" exceeding ${field.maxLength} chars.`,
              autoFixable: true,
            });
          }
        }
      } else if (field.type === "bars") {
        const arr = Array.isArray(raw) ? raw : [];
        if (field.required && arr.length === 0) {
          issues.push({
            id: `scene-${idx}-missing-${field.key}`,
            code: "invalid-slot",
            severity: "error",
            sceneIndex: idx,
            sceneId: scene.id,
            message: `Scene ${idx + 1} (bars) requires data items.`,
            autoFixable: true,
          });
        }
        if (field.maxItems && arr.length > field.maxItems) {
          issues.push({
            id: `scene-${idx}-many-bars`,
            code: "text-overflow",
            severity: "warning",
            sceneIndex: idx,
            sceneId: scene.id,
            message: `Scene ${idx + 1} has ${arr.length} bars (max ${field.maxItems}).`,
            autoFixable: true,
          });
        }
      }
    }

    // Adjacent layout + variant repetition check
    if (idx > 0) {
      const prev = spec.scenes[idx - 1];
      if (prev.layout === scene.layout && prev.variant === scene.variant) {
        issues.push({
          id: `scene-${idx}-repeat-layout-variant`,
          code: "repeated-layout-variant",
          severity: "warning",
          sceneIndex: idx,
          sceneId: scene.id,
          message: `Scenes ${idx} and ${idx + 1} repeat the identical layout+variant (${scene.layout}:${scene.variant}).`,
          autoFixable: true,
        });
      }
    }

    // 3 transitions in a row check (j)
    if (idx >= 2) {
      const t1 = spec.scenes[idx - 2].transition;
      const t2 = spec.scenes[idx - 1].transition;
      const t3 = scene.transition;
      if (t1 === t2 && t2 === t3) {
        issues.push({
          id: `scene-${idx}-repeat-transition`,
          code: "repeated-transition",
          severity: "warning",
          sceneIndex: idx,
          sceneId: scene.id,
          message: `Scenes ${idx - 1}–${idx + 1} repeat "${t3}" transition 3 times in a row.`,
          autoFixable: true,
        });
      }
    }
  });

  // Scene duration rhythm check (i)
  if (spec.scenes.length > 5) {
    const durations = spec.scenes.map((s) => s.durationSeconds);
    const minD = Math.min(...durations);
    const maxD = Math.max(...durations);
    if (maxD - minD <= 0.4) {
      issues.push({
        id: "monotonous-pacing",
        code: "monotonous-pacing",
        severity: "warning",
        sceneIndex: null,
        message: `All ${spec.scenes.length} scenes share near-identical durations (${minD.toFixed(1)}s–${maxD.toFixed(1)}s).`,
        autoFixable: true,
      });
    }
  }

  // Total duration tolerance check (k)
  const totalDuration = computeTotalDurationSeconds(spec.scenes);
  if (
    typeof spec.targetDurationSeconds === "number" &&
    spec.targetDurationSeconds > 0
  ) {
    const diff = Math.abs(totalDuration - spec.targetDurationSeconds);
    if (diff > 1.0) {
      issues.push({
        id: "duration-out-of-range",
        code: "duration-out-of-range",
        severity: "warning",
        sceneIndex: null,
        message: `Total duration ${totalDuration.toFixed(1)}s differs from target ${spec.targetDurationSeconds}s by ${diff.toFixed(1)}s.`,
        autoFixable: true,
      });
    }
  }

  return issues;
}

export function buildAuditReport(
  spec: VideoSpec,
  issues: AuditIssue[]
): AuditReport {
  const errorCount = issues.filter((i) => i.severity === "error").length;
  const warningCount = issues.filter((i) => i.severity === "warning").length;
  return {
    passed: errorCount === 0,
    errorCount,
    warningCount,
    totalDurationSeconds: computeTotalDurationSeconds(spec.scenes),
    issues,
    auditedAt: new Date().toISOString(),
  };
}

export function applyAutoFixPass(
  spec: VideoSpec,
  report: AuditReport
): { spec: VideoSpec; changes: AutoFixChange[] } {
  const changes: AutoFixChange[] = [];
  let nextSpec: VideoSpec = {
    ...spec,
    scenes: spec.scenes.map((s) => ({
      ...s,
      slots: { ...s.slots },
    })),
  };

  // Fix 1: Palette contrast fallback if needed
  if (report.issues.some((i) => i.code === "wcag-contrast")) {
    const safePalette = ensureContrast(getPalette(nextSpec.palette));
    const minRatio = Math.min(
      getContrastRatio(safePalette.text, safePalette.background),
      getContrastRatio(safePalette.text, safePalette.surface)
    );
    if (minRatio < 4.5 && nextSpec.palette !== "ember") {
      nextSpec = { ...nextSpec, palette: "ember" };
      changes.push({
        sceneIndex: null,
        code: "wcag-contrast",
        description: `Switched palette to high-contrast "${COLOR_PALETTES.ember.name}" to satisfy WCAG AA.`,
      });
    }
  }

  // Fix 2: Invalid layouts, missing required slots, overlong text, and DOM text overflow
  nextSpec.scenes = nextSpec.scenes.map((scene, idx) => {
    const nextScene: SceneSpec = {
      ...scene,
      slots: { ...scene.slots },
    };

    if (!isValidLayoutId(nextScene.layout)) {
      const fallbackLayout = DIVERSITY_LAYOUT_POOL[idx % DIVERSITY_LAYOUT_POOL.length];
      changes.push({
        sceneIndex: idx,
        code: "invalid-slot",
        description: `Replaced unknown layout with "${fallbackLayout}" on scene ${idx + 1}.`,
      });
      nextScene.layout = fallbackLayout;
    }

    const def = getLayoutDefinition(nextScene.layout);
    const hasDomOverflow = report.issues.some(
      (i) =>
        i.sceneIndex === idx &&
        (i.code === "text-overflow" ||
          i.code === "clipped-by-ancestor" ||
          i.code === "overlapping-boxes")
    );

    for (const field of def.schema) {
      const currentVal = nextScene.slots[field.key];
      if (field.type === "string") {
        let str = typeof currentVal === "string" ? currentVal.trim() : "";
        if (field.required && !str) {
          str = String(field.defaultValue ?? "");
          nextScene.slots[field.key] = str;
          changes.push({
            sceneIndex: idx,
            code: "invalid-slot",
            description: `Filled empty required slot "${field.key}" on scene ${idx + 1}.`,
          });
        }

        const effectiveMax = hasDomOverflow && field.maxLength
          ? Math.max(14, Math.floor(field.maxLength * 0.78))
          : field.maxLength;

        if (effectiveMax && str.length > effectiveMax) {
          nextScene.slots[field.key] = trimAtWordBoundary(str, effectiveMax);
          changes.push({
            sceneIndex: idx,
            code: "text-overflow",
            description: `Trimmed "${field.key}" at word boundary on scene ${idx + 1}.`,
          });
        }
      } else if (field.type === "string[]") {
        let arr = Array.isArray(currentVal)
          ? currentVal.map((item) => String(item ?? "").trim()).filter(Boolean)
          : [];
        if (field.required && arr.length === 0) {
          arr = Array.isArray(field.defaultValue)
            ? [...(field.defaultValue as string[])]
            : ["Key highlight"];
          changes.push({
            sceneIndex: idx,
            code: "invalid-slot",
            description: `Populated default items for "${field.key}" on scene ${idx + 1}.`,
          });
        }
        if (field.maxItems && arr.length > field.maxItems) {
          arr = arr.slice(0, field.maxItems);
          changes.push({
            sceneIndex: idx,
            code: "text-overflow",
            description: `Capped "${field.key}" to ${field.maxItems} items on scene ${idx + 1}.`,
          });
        }
        const effectiveMax = hasDomOverflow && field.maxLength
          ? Math.max(16, Math.floor(field.maxLength * 0.8))
          : field.maxLength;
        if (effectiveMax) {
          let trimmedAny = false;
          arr = arr.map((item) => {
            if (item.length > effectiveMax) {
              trimmedAny = true;
              return trimAtWordBoundary(item, effectiveMax);
            }
            return item;
          });
          if (trimmedAny) {
            changes.push({
              sceneIndex: idx,
              code: "text-overflow",
              description: `Shortened list items in "${field.key}" on scene ${idx + 1}.`,
            });
          }
        }
        nextScene.slots[field.key] = arr;
      } else if (field.type === "bars") {
        let arr = Array.isArray(currentVal) ? [...currentVal] : [];
        if (field.required && arr.length === 0) {
          arr = Array.isArray(field.defaultValue)
            ? [...(field.defaultValue as unknown[])]
            : [{ label: "Score", value: 85 }];
          changes.push({
            sceneIndex: idx,
            code: "invalid-slot",
            description: `Populated default bar metrics on scene ${idx + 1}.`,
          });
        }
        if (field.maxItems && arr.length > field.maxItems) {
          arr = arr.slice(0, field.maxItems);
          changes.push({
            sceneIndex: idx,
            code: "text-overflow",
            description: `Capped bar chart to ${field.maxItems} bars on scene ${idx + 1}.`,
          });
        }
        nextScene.slots[field.key] = arr;
      }
    }

    return nextScene;
  });

  // Fix 3: Break up adjacent identical layout+variant
  for (let i = 1; i < nextSpec.scenes.length; i++) {
    const prev = nextSpec.scenes[i - 1];
    const curr = nextSpec.scenes[i];
    if (prev.layout === curr.layout && prev.variant === curr.variant) {
      const nextVariant = curr.variant === "a" ? "b" : "a";
      nextSpec.scenes[i] = { ...curr, variant: nextVariant };
      changes.push({
        sceneIndex: i,
        code: "repeated-layout-variant",
        description: `Switched scene ${i + 1} (${curr.layout}) to variant "${nextVariant}" to avoid consecutive repetition.`,
      });
    }
  }

  // Fix 4: Break up 3 identical transitions in a row
  for (let i = 2; i < nextSpec.scenes.length; i++) {
    const t1 = nextSpec.scenes[i - 2].transition;
    const t2 = nextSpec.scenes[i - 1].transition;
    const t3 = nextSpec.scenes[i].transition;
    if (t1 === t2 && t2 === t3) {
      const replacement =
        TRANSITION_POOL.find((candidate) => candidate !== t3) ?? "fade";
      nextSpec.scenes[i] = { ...nextSpec.scenes[i], transition: replacement };
      changes.push({
        sceneIndex: i,
        code: "repeated-transition",
        description: `Changed scene ${i + 1} transition from "${t3}" to "${replacement}".`,
      });
    }
  }

  // Fix 5: Monotonous pacing across > 5 scenes
  if (report.issues.some((i) => i.code === "monotonous-pacing") && nextSpec.scenes.length > 5) {
    nextSpec.scenes = nextSpec.scenes.map((scene, idx) => {
      const delta = idx % 2 === 0 ? 0.5 : -0.5;
      const adjusted = Math.max(2.0, Number((scene.durationSeconds + delta).toFixed(1)));
      return { ...scene, durationSeconds: adjusted };
    });
    changes.push({
      sceneIndex: null,
      code: "monotonous-pacing",
      description: "Varied alternating scene durations by ±0.5s for natural rhythm.",
    });
  }

  // Fix 6: Rebalance total duration toward targetDurationSeconds if outside ±1s
  if (
    typeof nextSpec.targetDurationSeconds === "number" &&
    nextSpec.targetDurationSeconds > 0 &&
    nextSpec.scenes.length > 0
  ) {
    const currentTotal = computeTotalDurationSeconds(nextSpec.scenes);
    if (Math.abs(currentTotal - nextSpec.targetDurationSeconds) > 1.0) {
      const factor = nextSpec.targetDurationSeconds / Math.max(1, currentTotal);
      nextSpec.scenes = nextSpec.scenes.map((scene) => ({
        ...scene,
        durationSeconds: Math.max(
          2.0,
          Math.min(15.0, Number((scene.durationSeconds * factor).toFixed(1)))
        ),
      }));
      // Nudge last scene slightly to land right on target if clamping left a remainder
      const rebalancedTotal = computeTotalDurationSeconds(nextSpec.scenes);
      const remainder = Number((nextSpec.targetDurationSeconds - rebalancedTotal).toFixed(1));
      if (Math.abs(remainder) > 0.2) {
        const lastIdx = nextSpec.scenes.length - 1;
        nextSpec.scenes[lastIdx] = {
          ...nextSpec.scenes[lastIdx],
          durationSeconds: Math.max(
            2.0,
            Number((nextSpec.scenes[lastIdx].durationSeconds + remainder).toFixed(1))
          ),
        };
      }
      changes.push({
        sceneIndex: null,
        code: "duration-out-of-range",
        description: `Rebalanced scene durations to ${computeTotalDurationSeconds(nextSpec.scenes).toFixed(1)}s (target ${nextSpec.targetDurationSeconds}s).`,
      });
    }
  }

  return { spec: nextSpec, changes };
}
