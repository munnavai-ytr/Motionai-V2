import type React from "react";
import { BarsLayout } from "@/lib/motion-kit/layouts/BarsLayout";
import { CompareLayout } from "@/lib/motion-kit/layouts/CompareLayout";
import { CtaLayout } from "@/lib/motion-kit/layouts/CtaLayout";
import { FeatureLayout } from "@/lib/motion-kit/layouts/FeatureLayout";
import { HookLayout } from "@/lib/motion-kit/layouts/HookLayout";
import { ListLayout } from "@/lib/motion-kit/layouts/ListLayout";
import { LowerThirdLayout } from "@/lib/motion-kit/layouts/LowerThirdLayout";
import { QuoteLayout } from "@/lib/motion-kit/layouts/QuoteLayout";
import type { LayoutComponentProps } from "@/lib/motion-kit/layouts/SceneFrame";
import { StatLayout } from "@/lib/motion-kit/layouts/StatLayout";
import { TitleLayout } from "@/lib/motion-kit/layouts/TitleLayout";
import type { LayoutId, SlotFieldSchema } from "@/lib/motion-kit/types";

export interface LayoutDefinition {
  id: LayoutId;
  name: string;
  description: string;
  variants: {
    a: string;
    b: string;
  };
  schema: SlotFieldSchema[];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  component: React.ComponentType<LayoutComponentProps<any>>;
}

export const LAYOUT_REGISTRY: Record<LayoutId, LayoutDefinition> = {
  title: {
    id: "title",
    name: "Title",
    description: "Opening or section title card with headline, optional subline and kicker",
    variants: {
      a: "Centered hero typography with accent indicator",
      b: "Left-aligned headline paired with geometric accent card",
    },
    schema: [
      {
        key: "headline",
        type: "string",
        required: true,
        maxLength: 56,
        defaultValue: "Motion Made Effortless",
        description: "Primary headline (max 56 chars)",
      },
      {
        key: "subline",
        type: "string",
        required: false,
        maxLength: 100,
        defaultValue: "Short-form clarity in seconds",
        description: "Optional supporting subtitle (max 100 chars)",
      },
      {
        key: "kicker",
        type: "string",
        required: false,
        maxLength: 32,
        defaultValue: "",
        description: "Optional short category or intro tag (max 32 chars)",
      },
    ],
    component: TitleLayout,
  },
  hook: {
    id: "hook",
    name: "Hook",
    description: "High-impact opening question or bold attention-grabbing statement",
    variants: {
      a: "Centered high-contrast statement",
      b: "Full-bleed accent card with bold statement",
    },
    schema: [
      {
        key: "eyebrow",
        type: "string",
        required: false,
        maxLength: 32,
        defaultValue: "",
        description: "Optional short eyebrow lead-in (max 32 chars)",
      },
      {
        key: "statement",
        type: "string",
        required: true,
        maxLength: 72,
        defaultValue: "Ready to ship better stories faster?",
        description: "Main attention hook (max 72 chars)",
      },
      {
        key: "subtext",
        type: "string",
        required: false,
        maxLength: 90,
        defaultValue: "",
        description: "Optional follow-up line (max 90 chars)",
      },
    ],
    component: HookLayout,
  },
  feature: {
    id: "feature",
    name: "Feature",
    description: "Product capability or concept spotlight card with optional callout block",
    variants: {
      a: "Stacked feature card with bottom callout strip",
      b: "Split horizontal card with right accent callout",
    },
    schema: [
      {
        key: "kicker",
        type: "string",
        required: false,
        maxLength: 32,
        defaultValue: "Key Feature",
        description: "Short label above feature title (max 32 chars)",
      },
      {
        key: "title",
        type: "string",
        required: true,
        maxLength: 52,
        defaultValue: "Instant Scene Layouts",
        description: "Feature title (max 52 chars)",
      },
      {
        key: "description",
        type: "string",
        required: true,
        maxLength: 130,
        defaultValue: "Turn plain prompts into balanced motion sequences with zero timeline friction.",
        description: "Concise explanation (max 130 chars)",
      },
      {
        key: "highlight",
        type: "string",
        required: false,
        maxLength: 48,
        defaultValue: "",
        description: "Optional short highlight callout (max 48 chars)",
      },
    ],
    component: FeatureLayout,
  },
  stat: {
    id: "stat",
    name: "Stat",
    description: "Big numeric KPI or proof point with supporting label and caption",
    variants: {
      a: "Centered surface metric badge above label",
      b: "Left-aligned solid accent metric block beside label",
    },
    schema: [
      {
        key: "value",
        type: "string",
        required: true,
        maxLength: 12,
        defaultValue: "3x",
        description: "Primary numeric figure or short stat (max 12 chars)",
      },
      {
        key: "label",
        type: "string",
        required: true,
        maxLength: 48,
        defaultValue: "Faster campaign turnaround",
        description: "Metric label (max 48 chars)",
      },
      {
        key: "caption",
        type: "string",
        required: false,
        maxLength: 84,
        defaultValue: "",
        description: "Optional context note (max 84 chars)",
      },
    ],
    component: StatLayout,
  },
  list: {
    id: "list",
    name: "List",
    description: "Numbered takeaway list (up to 5 concise items)",
    variants: {
      a: "Vertical header over surface item cards",
      b: "Split left title alongside bordered list rows",
    },
    schema: [
      {
        key: "title",
        type: "string",
        required: true,
        maxLength: 44,
        defaultValue: "Three Core Steps",
        description: "List heading (max 44 chars)",
      },
      {
        key: "items",
        type: "string[]",
        required: true,
        minItems: 2,
        maxItems: 5,
        maxLength: 56,
        defaultValue: [
          "Describe your topic",
          "Review generated scenes",
          "Export ready-to-share MP4",
        ],
        description: "2 to 5 concise bullet items (max 56 chars each)",
      },
    ],
    component: ListLayout,
  },
  compare: {
    id: "compare",
    name: "Compare",
    description: "Side-by-side two-column comparison (Before vs After or Option A vs B)",
    variants: {
      a: "Centered title with outlined accent right card",
      b: "Left-aligned title with solid accent right card",
    },
    schema: [
      {
        key: "title",
        type: "string",
        required: false,
        maxLength: 48,
        defaultValue: "",
        description: "Optional comparison heading (max 48 chars)",
      },
      {
        key: "leftLabel",
        type: "string",
        required: true,
        maxLength: 28,
        defaultValue: "Before",
        description: "Left column label (max 28 chars)",
      },
      {
        key: "leftPoints",
        type: "string[]",
        required: true,
        minItems: 1,
        maxItems: 4,
        maxLength: 48,
        defaultValue: ["Manual keyframing", "Inconsistent pacing"],
        description: "1 to 4 left column points (max 48 chars each)",
      },
      {
        key: "rightLabel",
        type: "string",
        required: true,
        maxLength: 28,
        defaultValue: "After",
        description: "Right column label (max 28 chars)",
      },
      {
        key: "rightPoints",
        type: "string[]",
        required: true,
        minItems: 1,
        maxItems: 4,
        maxLength: 48,
        defaultValue: ["Structured scene templates", "Verified visual polish"],
        description: "1 to 4 right column points (max 48 chars each)",
      },
    ],
    component: CompareLayout,
  },
  bars: {
    id: "bars",
    name: "Bars",
    description: "Animated horizontal bar comparison chart for up to 5 metrics",
    variants: {
      a: "Alternating accent bars",
      b: "Highlighted top bar with secondary comparisons",
    },
    schema: [
      {
        key: "title",
        type: "string",
        required: true,
        maxLength: 48,
        defaultValue: "Key Benchmarks",
        description: "Chart heading (max 48 chars)",
      },
      {
        key: "items",
        type: "bars",
        required: true,
        minItems: 2,
        maxItems: 5,
        maxLength: 28,
        defaultValue: [
          { label: "Clarity", value: 94 },
          { label: "Speed", value: 88 },
          { label: "Consistency", value: 96 },
        ],
        description: "2 to 5 { label, value } bar entries",
      },
      {
        key: "unit",
        type: "string",
        required: false,
        maxLength: 6,
        defaultValue: "%",
        description: "Optional short unit suffix such as % or x (max 6 chars)",
      },
    ],
    component: BarsLayout,
  },
  quote: {
    id: "quote",
    name: "Quote",
    description: "Testimonial or pull-quote with attribution",
    variants: {
      a: "Centered open editorial quote",
      b: "Framed left-aligned quote card",
    },
    schema: [
      {
        key: "quote",
        type: "string",
        required: true,
        maxLength: 130,
        defaultValue: "Great motion design makes the core message impossible to miss.",
        description: "Quote statement (max 130 chars)",
      },
      {
        key: "author",
        type: "string",
        required: true,
        maxLength: 40,
        defaultValue: "Alex Rivera",
        description: "Speaker name (max 40 chars)",
      },
      {
        key: "role",
        type: "string",
        required: false,
        maxLength: 48,
        defaultValue: "",
        description: "Optional role or company (max 48 chars)",
      },
    ],
    component: QuoteLayout,
  },
  "lower-third": {
    id: "lower-third",
    name: "Lower Third",
    description: "Broadcast-style speaker or topic nameplate anchored at the lower third",
    variants: {
      a: "Bottom-left compact nameplate",
      b: "Centered wide nameplate banner",
    },
    schema: [
      {
        key: "name",
        type: "string",
        required: true,
        maxLength: 36,
        defaultValue: "Nadia Karim",
        description: "Primary name or topic title (max 36 chars)",
      },
      {
        key: "title",
        type: "string",
        required: true,
        maxLength: 52,
        defaultValue: "Product Lead · Launch Keynote",
        description: "Role or subtitle (max 52 chars)",
      },
      {
        key: "context",
        type: "string",
        required: false,
        maxLength: 28,
        defaultValue: "",
        description: "Optional short tag (max 28 chars)",
      },
    ],
    component: LowerThirdLayout,
  },
  cta: {
    id: "cta",
    name: "Call to Action",
    description: "Closing call-to-action scene with headline, optional subline, and action button",
    variants: {
      a: "Centered open closing call-to-action",
      b: "Framed card with left-aligned CTA button",
    },
    schema: [
      {
        key: "headline",
        type: "string",
        required: true,
        maxLength: 52,
        defaultValue: "Launch Your Next Video",
        description: "Closing headline (max 52 chars)",
      },
      {
        key: "actionLabel",
        type: "string",
        required: true,
        maxLength: 28,
        defaultValue: "Get Started Today",
        description: "Button / CTA text (max 28 chars)",
      },
      {
        key: "subline",
        type: "string",
        required: false,
        maxLength: 88,
        defaultValue: "",
        description: "Optional closing URL or subtitle (max 88 chars)",
      },
    ],
    component: CtaLayout,
  },
};

export function getLayoutIds(): LayoutId[] {
  return Object.keys(LAYOUT_REGISTRY) as LayoutId[];
}

export function getLayoutDefinition(id: LayoutId): LayoutDefinition {
  return LAYOUT_REGISTRY[id] ?? LAYOUT_REGISTRY.title;
}

export function getAllLayoutDefinitions(): LayoutDefinition[] {
  return Object.values(LAYOUT_REGISTRY);
}

export function isValidLayoutId(value: string): value is LayoutId {
  return Object.prototype.hasOwnProperty.call(LAYOUT_REGISTRY, value);
}

export function getSlotSchemaSummaryForPrompt(): string {
  return getAllLayoutDefinitions()
    .map((def) => {
      const fields = def.schema
        .map((field) => {
          const reqLabel = field.required ? "required" : "optional";
          const constraints: string[] = [field.type, reqLabel];
          if (field.maxLength) constraints.push(`maxChars=${field.maxLength}`);
          if (field.maxItems) constraints.push(`maxItems=${field.maxItems}`);
          return `    - ${field.key} (${constraints.join(", ")}): ${field.description}`;
        })
        .join("\n");
      return `- "${def.id}": ${def.description}\n  Variants: a (${def.variants.a}) | b (${def.variants.b})\n  Slots:\n${fields}`;
    })
    .join("\n\n");
}
