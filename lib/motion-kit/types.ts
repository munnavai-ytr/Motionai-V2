export type AspectRatio = "16:9" | "9:16" | "1:1";

export type PaletteId =
  | "ember"
  | "ocean"
  | "forest"
  | "noir"
  | "cobalt"
  | "sunrise"
  | "mineral"
  | "crimson";

export type MoodId = "bold" | "soft" | "tech" | "elegant" | "playful";

export type TransitionType =
  | "fade"
  | "push-left"
  | "push-right"
  | "wipe"
  | "cut"
  | "zoom-through";

export type LayoutId =
  | "title"
  | "feature"
  | "stat"
  | "quote"
  | "cta"
  | "list"
  | "compare"
  | "lower-third"
  | "hook"
  | "bars";

export type VariantId = "a" | "b";

export interface ColorPalette {
  id: PaletteId;
  name: string;
  description: string;
  background: string;
  surface: string;
  text: string;
  muted: string;
  accent: string;
  accent2: string;
  onAccent: string;
  onAccent2: string;
}

export type EntranceStyle =
  | "slide-up"
  | "scale-fade"
  | "wipe-reveal"
  | "pop-spring"
  | "type-drift";

export type ExitStyle = "fade" | "slide-down" | "shrink";

export type EasingStyle = "snappy" | "smooth" | "elastic" | "editorial";

export type BackgroundTreatment =
  | "solid"
  | "gradient"
  | "grid"
  | "dots"
  | "radial-glow";

export interface MoodPreset {
  id: MoodId;
  name: string;
  description: string;
  titleWeight: number;
  bodyWeight: number;
  letterTracking: string;
  borderRadiusScale: number;
  defaultEntrance: EntranceStyle;
  defaultExit: ExitStyle;
  defaultEasing: EasingStyle;
  backgroundTreatment: BackgroundTreatment;
}

export interface SafeAreaInsets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface VideoDimensions {
  width: number;
  height: number;
  safeArea: SafeAreaInsets;
}

export type SlotFieldType = "string" | "string[]" | "bars";

export interface BarDatum {
  label: string;
  value: number;
}

export interface SlotFieldSchema {
  key: string;
  type: SlotFieldType;
  required: boolean;
  maxLength?: number;
  maxItems?: number;
  minItems?: number;
  defaultValue: unknown;
  description: string;
}

export interface TitleSlots {
  headline: string;
  subline?: string;
  kicker?: string;
}

export interface FeatureSlots {
  kicker?: string;
  title: string;
  description: string;
  highlight?: string;
}

export interface StatSlots {
  value: string;
  label: string;
  caption?: string;
}

export interface QuoteSlots {
  quote: string;
  author: string;
  role?: string;
}

export interface CtaSlots {
  headline: string;
  actionLabel: string;
  subline?: string;
}

export interface ListSlots {
  title: string;
  items: string[];
}

export interface CompareSlots {
  title?: string;
  leftLabel: string;
  leftPoints: string[];
  rightLabel: string;
  rightPoints: string[];
}

export interface LowerThirdSlots {
  name: string;
  title: string;
  context?: string;
}

export interface HookSlots {
  eyebrow?: string;
  statement: string;
  subtext?: string;
}

export interface BarsSlots {
  title: string;
  items: BarDatum[];
  unit?: string;
}

export type SceneSlots =
  | TitleSlots
  | FeatureSlots
  | StatSlots
  | QuoteSlots
  | CtaSlots
  | ListSlots
  | CompareSlots
  | LowerThirdSlots
  | HookSlots
  | BarsSlots;

export interface SceneSpec {
  id: string;
  layout: LayoutId;
  variant: VariantId;
  slots: Record<string, unknown>;
  durationSeconds: number;
  transition: TransitionType;
}

export interface VideoSpec {
  title: string;
  aspectRatio: AspectRatio;
  fps: number;
  palette: PaletteId;
  mood: MoodId;
  targetDurationSeconds?: number;
  language: "en" | "bn";
  scenes: SceneSpec[];
}

export type AuditSeverity = "error" | "warning";

export type AuditCheckCode =
  | "empty-first-frame"
  | "text-overflow"
  | "clipped-by-ancestor"
  | "min-font-size"
  | "wcag-contrast"
  | "safe-area-violation"
  | "overlapping-boxes"
  | "excessive-nodes"
  | "monotonous-pacing"
  | "repeated-transition"
  | "repeated-layout-variant"
  | "duration-out-of-range"
  | "invalid-slot";

export interface AuditIssue {
  id: string;
  code: AuditCheckCode;
  severity: AuditSeverity;
  sceneIndex: number | null;
  sceneId?: string;
  message: string;
  autoFixable: boolean;
}

export interface AuditReport {
  passed: boolean;
  errorCount: number;
  warningCount: number;
  totalDurationSeconds: number;
  issues: AuditIssue[];
  auditedAt: string;
}

export interface AutoFixChange {
  sceneIndex: number | null;
  code: AuditCheckCode;
  description: string;
}

export interface AutoFixResult {
  spec: VideoSpec;
  report: AuditReport;
  changes: AutoFixChange[];
  passesRun: number;
}

export type EditOperation =
  | { op: "setPalette"; palette: PaletteId }
  | { op: "setMood"; mood: MoodId }
  | { op: "setAspectRatio"; aspectRatio: AspectRatio }
  | { op: "setTitle"; title: string }
  | { op: "setSlot"; sceneIndex: number; slotKey: string; value: unknown }
  | { op: "setDuration"; sceneIndex: number; durationSeconds: number }
  | { op: "setTransition"; sceneIndex: number; transition: TransitionType }
  | { op: "setLayout"; sceneIndex: number; layout: LayoutId }
  | { op: "setVariant"; sceneIndex: number; variant: VariantId };

export interface VideoPlanSummary {
  title: string;
  aspectRatio: AspectRatio;
  totalDurationSeconds: number;
  sceneCount: number;
  palette: PaletteId;
  mood: MoodId;
  layoutsUsed: LayoutId[];
  autoFixCount: number;
  errorCount: number;
  warningCount: number;
}

export interface DirectorResult {
  kind: "clarify" | "video";
  assistantMessage: string;
  clarifyingQuestion?: string;
  spec?: VideoSpec;
  auditReport?: AuditReport;
  autoFixChanges?: AutoFixChange[];
  summary?: VideoPlanSummary;
}
