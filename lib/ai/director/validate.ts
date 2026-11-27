import {
  getLayoutDefinition,
  isValidLayoutId,
} from "@/lib/motion-kit/layouts/registry";
import { COLOR_PALETTES, MOOD_PRESETS } from "@/lib/motion-kit/tokens";
import { computeTotalDurationSeconds } from "@/lib/motion-kit/audit/rules";
import type {
  AspectRatio,
  EditOperation,
  LayoutId,
  MoodId,
  PaletteId,
  SceneSpec,
  TransitionType,
  VideoSpec,
} from "@/lib/motion-kit/types";

const VALID_ASPECTS = new Set<AspectRatio>(["16:9", "9:16", "1:1"]);
const VALID_TRANSITIONS = new Set<TransitionType>([
  "fade",
  "push-left",
  "push-right",
  "wipe",
  "cut",
  "zoom-through",
]);
const TRANSITION_ORDER: TransitionType[] = [
  "fade",
  "push-left",
  "wipe",
  "push-right",
  "zoom-through",
  "cut",
];

export type ValidatedDirectorOutput =
  | {
      kind: "clarify";
      assistantMessage: string;
    }
  | {
      kind: "video";
      assistantMessage: string;
      spec: VideoSpec;
    }
  | {
      kind: "edit";
      assistantMessage: string;
      editOperations: EditOperation[];
      spec: VideoSpec;
    };

export function validateVideoSpec(rawSpec: unknown): {
  valid: boolean;
  errors: string[];
  spec?: VideoSpec;
} {
  const errors: string[] = [];
  if (!rawSpec || typeof rawSpec !== "object") {
    return { valid: false, errors: ["spec must be an object"] };
  }

  const candidate = rawSpec as Record<string, unknown>;
  const title =
    typeof candidate.title === "string" && candidate.title.trim()
      ? candidate.title.trim()
      : "Untitled Motion";

  const aspectRatio = String(candidate.aspectRatio ?? "") as AspectRatio;
  if (!VALID_ASPECTS.has(aspectRatio)) {
    errors.push(`Invalid aspectRatio "${String(candidate.aspectRatio)}". Must be 16:9, 9:16, or 1:1.`);
  }

  const palette = String(candidate.palette ?? "") as PaletteId;
  if (!Object.prototype.hasOwnProperty.call(COLOR_PALETTES, palette)) {
    errors.push(`Unknown palette "${String(candidate.palette)}".`);
  }

  const mood = String(candidate.mood ?? "") as MoodId;
  if (!Object.prototype.hasOwnProperty.call(MOOD_PRESETS, mood)) {
    errors.push(`Unknown mood "${String(candidate.mood)}".`);
  }

  const language: "en" | "bn" = candidate.language === "bn" ? "bn" : "en";
  const targetDurationSeconds =
    typeof candidate.targetDurationSeconds === "number" &&
    candidate.targetDurationSeconds > 0
      ? candidate.targetDurationSeconds
      : undefined;

  if (!Array.isArray(candidate.scenes) || candidate.scenes.length === 0) {
    errors.push("scenes must be a non-empty array.");
    return { valid: false, errors };
  }

  const scenes: SceneSpec[] = [];
  candidate.scenes.forEach((rawScene, idx) => {
    if (!rawScene || typeof rawScene !== "object") {
      errors.push(`Scene ${idx + 1} must be an object.`);
      return;
    }
    const s = rawScene as Record<string, unknown>;
    const layoutStr = String(s.layout ?? "");
    if (!isValidLayoutId(layoutStr)) {
      errors.push(`Scene ${idx + 1} has unknown layout "${layoutStr}".`);
      return;
    }

    const variant = s.variant === "b" ? "b" : s.variant === "a" ? "a" : null;
    if (!variant) {
      errors.push(`Scene ${idx + 1} variant must be "a" or "b".`);
      return;
    }

    const transition = String(s.transition ?? "") as TransitionType;
    if (!VALID_TRANSITIONS.has(transition)) {
      errors.push(`Scene ${idx + 1} has invalid transition "${String(s.transition)}".`);
      return;
    }

    const durationSeconds = Number(s.durationSeconds);
    if (!Number.isFinite(durationSeconds) || durationSeconds < 1.5 || durationSeconds > 20) {
      errors.push(`Scene ${idx + 1} durationSeconds must be between 1.5 and 20.`);
      return;
    }

    const slots =
      s.slots && typeof s.slots === "object"
        ? ({ ...(s.slots as Record<string, unknown>) })
        : {};

    const def = getLayoutDefinition(layoutStr);
    for (const field of def.schema) {
      const val = slots[field.key];
      if (field.type === "string") {
        const str = typeof val === "string" ? val.trim() : "";
        if (field.required && !str) {
          errors.push(`Scene ${idx + 1} (${layoutStr}) is missing required string slot "${field.key}".`);
        }
        if (field.maxLength && str.length > field.maxLength) {
          errors.push(
            `Scene ${idx + 1} (${layoutStr}) slot "${field.key}" has ${str.length} chars, exceeding maxLength ${field.maxLength}.`
          );
        }
      } else if (field.type === "string[]") {
        if (!Array.isArray(val)) {
          if (field.required) {
            errors.push(`Scene ${idx + 1} (${layoutStr}) slot "${field.key}" must be an array.`);
          }
        } else {
          if (field.required && val.length === 0) {
            errors.push(`Scene ${idx + 1} (${layoutStr}) slot "${field.key}" cannot be empty.`);
          }
          if (field.maxItems && val.length > field.maxItems) {
            errors.push(
              `Scene ${idx + 1} (${layoutStr}) slot "${field.key}" has ${val.length} items, max is ${field.maxItems}.`
            );
          }
          if (field.maxLength) {
            val.forEach((item, itemIdx) => {
              const sItem = String(item ?? "").trim();
              if (sItem.length > field.maxLength!) {
                errors.push(
                  `Scene ${idx + 1} (${layoutStr}) ${field.key}[${itemIdx}] exceeds ${field.maxLength} chars.`
                );
              }
            });
          }
        }
      } else if (field.type === "bars") {
        if (!Array.isArray(val) || val.length === 0) {
          errors.push(`Scene ${idx + 1} (bars) requires a non-empty "items" array.`);
        } else if (field.maxItems && val.length > field.maxItems) {
          errors.push(`Scene ${idx + 1} (bars) has ${val.length} items, max is ${field.maxItems}.`);
        }
      }
    }

    scenes.push({
      id: typeof s.id === "string" && s.id.trim() ? s.id.trim() : `scene-${idx + 1}`,
      layout: layoutStr,
      variant,
      slots,
      durationSeconds: Number(durationSeconds.toFixed(1)),
      transition,
    });
  });

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  const normalizedSpec = enforceDirectorPostRules({
    title,
    aspectRatio,
    fps: 30,
    palette,
    mood,
    targetDurationSeconds,
    language,
    scenes,
  });

  return { valid: true, errors: [], spec: normalizedSpec };
}

export function enforceDirectorPostRules(spec: VideoSpec): VideoSpec {
  const scenes = spec.scenes.map((s) => ({
    ...s,
    slots: { ...s.slots },
  }));

  // 1. Guarantee no two adjacent scenes share the same layout + variant
  for (let i = 1; i < scenes.length; i++) {
    if (
      scenes[i].layout === scenes[i - 1].layout &&
      scenes[i].variant === scenes[i - 1].variant
    ) {
      scenes[i].variant = scenes[i].variant === "a" ? "b" : "a";
    }
  }

  // 2. Guarantee no 3 scenes in a row share the same transition
  for (let i = 2; i < scenes.length; i++) {
    if (
      scenes[i].transition === scenes[i - 1].transition &&
      scenes[i - 1].transition === scenes[i - 2].transition
    ) {
      const replacement =
        TRANSITION_ORDER.find((t) => t !== scenes[i].transition) ?? "fade";
      scenes[i].transition = replacement;
    }
  }

  // 3. Enforce targetDurationSeconds within ±1s if user specified one
  if (
    typeof spec.targetDurationSeconds === "number" &&
    spec.targetDurationSeconds > 0 &&
    scenes.length > 0
  ) {
    const total = computeTotalDurationSeconds(scenes);
    if (Math.abs(total - spec.targetDurationSeconds) > 1.0) {
      const factor = spec.targetDurationSeconds / Math.max(1, total);
      for (let i = 0; i < scenes.length; i++) {
        scenes[i].durationSeconds = Math.max(
          2.0,
          Math.min(15.0, Number((scenes[i].durationSeconds * factor).toFixed(1)))
        );
      }
      const nextTotal = computeTotalDurationSeconds(scenes);
      const diff = Number((spec.targetDurationSeconds - nextTotal).toFixed(1));
      if (Math.abs(diff) > 0.2) {
        const last = scenes.length - 1;
        scenes[last].durationSeconds = Math.max(
          2.0,
          Number((scenes[last].durationSeconds + diff).toFixed(1))
        );
      }
    }
  }

  return {
    ...spec,
    fps: 30,
    scenes,
  };
}

export function applyEditOperations(
  baseSpec: VideoSpec,
  operations: EditOperation[]
): { spec: VideoSpec; errors: string[] } {
  const errors: string[] = [];
  let next: VideoSpec = {
    ...baseSpec,
    scenes: baseSpec.scenes.map((s) => ({
      ...s,
      slots: { ...s.slots },
    })),
  };

  for (const op of operations) {
    switch (op.op) {
      case "setPalette":
        if (!Object.prototype.hasOwnProperty.call(COLOR_PALETTES, op.palette)) {
          errors.push(`Unknown palette "${String(op.palette)}".`);
        } else {
          next = { ...next, palette: op.palette };
        }
        break;
      case "setMood":
        if (!Object.prototype.hasOwnProperty.call(MOOD_PRESETS, op.mood)) {
          errors.push(`Unknown mood "${String(op.mood)}".`);
        } else {
          next = { ...next, mood: op.mood };
        }
        break;
      case "setAspectRatio":
        if (!VALID_ASPECTS.has(op.aspectRatio)) {
          errors.push(`Invalid aspectRatio "${String(op.aspectRatio)}".`);
        } else {
          next = { ...next, aspectRatio: op.aspectRatio };
        }
        break;
      case "setTitle":
        if (typeof op.title === "string" && op.title.trim()) {
          next = { ...next, title: op.title.trim() };
        }
        break;
      case "setDuration":
        if (op.sceneIndex >= 0 && op.sceneIndex < next.scenes.length) {
          const d = Number(op.durationSeconds);
          if (Number.isFinite(d) && d >= 1.5 && d <= 20) {
            next.scenes[op.sceneIndex].durationSeconds = Number(d.toFixed(1));
          } else {
            errors.push(`Invalid durationSeconds for scene ${op.sceneIndex + 1}.`);
          }
        } else {
          errors.push(`sceneIndex ${op.sceneIndex} out of range.`);
        }
        break;
      case "setTransition":
        if (op.sceneIndex >= 0 && op.sceneIndex < next.scenes.length) {
          if (VALID_TRANSITIONS.has(op.transition)) {
            next.scenes[op.sceneIndex].transition = op.transition;
          } else {
            errors.push(`Invalid transition "${String(op.transition)}".`);
          }
        } else {
          errors.push(`sceneIndex ${op.sceneIndex} out of range.`);
        }
        break;
      case "setLayout":
        if (op.sceneIndex >= 0 && op.sceneIndex < next.scenes.length) {
          if (isValidLayoutId(op.layout)) {
            next.scenes[op.sceneIndex].layout = op.layout as LayoutId;
          } else {
            errors.push(`Unknown layout "${String(op.layout)}".`);
          }
        } else {
          errors.push(`sceneIndex ${op.sceneIndex} out of range.`);
        }
        break;
      case "setVariant":
        if (op.sceneIndex >= 0 && op.sceneIndex < next.scenes.length) {
          if (op.variant === "a" || op.variant === "b") {
            next.scenes[op.sceneIndex].variant = op.variant;
          } else {
            errors.push(`Invalid variant "${String(op.variant)}".`);
          }
        } else {
          errors.push(`sceneIndex ${op.sceneIndex} out of range.`);
        }
        break;
      case "setSlot":
        if (op.sceneIndex >= 0 && op.sceneIndex < next.scenes.length) {
          next.scenes[op.sceneIndex].slots[op.slotKey] = op.value;
        } else {
          errors.push(`sceneIndex ${op.sceneIndex} out of range.`);
        }
        break;
    }
  }

  return { spec: next, errors };
}

export function validateDirectorPayload(
  raw: unknown,
  currentSpec?: VideoSpec | null
): {
  valid: boolean;
  errors: string[];
  output?: ValidatedDirectorOutput;
} {
  if (!raw || typeof raw !== "object") {
    return { valid: false, errors: ["Director response must be a JSON object."] };
  }

  const obj = raw as Record<string, unknown>;
  const kind = obj.kind;
  const assistantMessage =
    typeof obj.assistantMessage === "string" && obj.assistantMessage.trim()
      ? obj.assistantMessage.trim()
      : "";

  if (!assistantMessage) {
    return { valid: false, errors: ["assistantMessage is required."] };
  }

  if (kind === "clarify") {
    return {
      valid: true,
      errors: [],
      output: { kind: "clarify", assistantMessage },
    };
  }

  if (kind === "video") {
    const check = validateVideoSpec(obj.spec);
    if (!check.valid || !check.spec) {
      return { valid: false, errors: check.errors };
    }
    return {
      valid: true,
      errors: [],
      output: {
        kind: "video",
        assistantMessage,
        spec: check.spec,
      },
    };
  }

  if (kind === "edit") {
    if (!currentSpec) {
      return {
        valid: false,
        errors: ['kind="edit" was returned without an existing currentSpec; return kind="video" instead.'],
      };
    }
    if (!Array.isArray(obj.editOperations) || obj.editOperations.length === 0) {
      return {
        valid: false,
        errors: ["editOperations must be a non-empty array when kind='edit'."],
      };
    }

    const applied = applyEditOperations(
      currentSpec,
      obj.editOperations as EditOperation[]
    );
    if (applied.errors.length > 0) {
      return { valid: false, errors: applied.errors };
    }

    const specCheck = validateVideoSpec(applied.spec);
    if (!specCheck.valid || !specCheck.spec) {
      return { valid: false, errors: specCheck.errors };
    }

    return {
      valid: true,
      errors: [],
      output: {
        kind: "edit",
        assistantMessage,
        editOperations: obj.editOperations as EditOperation[],
        spec: specCheck.spec,
      },
    };
  }

  return {
    valid: false,
    errors: [`Invalid kind "${String(kind)}". Must be "clarify", "video", or "edit".`],
  };
}
