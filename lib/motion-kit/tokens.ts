import type {
  AspectRatio,
  ColorPalette,
  MoodId,
  MoodPreset,
  PaletteId,
  VideoDimensions,
} from "@/lib/motion-kit/types";

export const MOTION_DISPLAY_FONT =
  'var(--font-display), var(--font-sans), var(--font-bengali), "Noto Sans Bengali", "Plus Jakarta Sans", system-ui, sans-serif';

export const MOTION_BODY_FONT =
  'var(--font-sans), var(--font-bengali), "Noto Sans Bengali", "DM Sans", system-ui, sans-serif';

export const MOTION_MONO_FONT =
  'var(--font-mono), "JetBrains Mono", ui-monospace, monospace';

export const ASPECT_RATIO_DIMENSIONS: Record<AspectRatio, VideoDimensions> = {
  "16:9": {
    width: 1920,
    height: 1080,
    safeArea: { top: 64, right: 88, bottom: 72, left: 88 },
  },
  "9:16": {
    width: 1080,
    height: 1920,
    safeArea: { top: 180, right: 72, bottom: 260, left: 72 },
  },
  "1:1": {
    width: 1080,
    height: 1080,
    safeArea: { top: 72, right: 72, bottom: 84, left: 72 },
  },
};

export function normalizeHex(hex: string): string {
  const cleaned = hex.trim().replace(/^#/, "");
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    const expanded = cleaned
      .split("")
      .map((c) => c + c)
      .join("")
      .toUpperCase();
    return `#${expanded}`;
  }
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return `#${cleaned.toUpperCase()}`;
  }
  if (/^[0-9a-fA-F]{8}$/.test(cleaned)) {
    return `#${cleaned.slice(0, 6).toUpperCase()}`;
  }
  return "#000000";
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const norm = normalizeHex(hex).slice(1);
  return {
    r: parseInt(norm.slice(0, 2), 16),
    g: parseInt(norm.slice(2, 4), 16),
    b: parseInt(norm.slice(4, 6), 16),
  };
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  const toHex = (v: number) => clamp(v).toString(16).padStart(2, "0").toUpperCase();
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function mixHex(hexA: string, hexB: string, weightB: number): string {
  const t = Math.max(0, Math.min(1, weightB));
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  return rgbToHex(
    a.r + (b.r - a.r) * t,
    a.g + (b.g - a.g) * t,
    a.b + (b.b - a.b) * t
  );
}

export function getRelativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const channel = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function getContrastRatio(hexA: string, hexB: string): number {
  const lumA = getRelativeLuminance(hexA);
  const lumB = getRelativeLuminance(hexB);
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return (lighter + 0.05) / (darker + 0.05);
}

export function pickBestOnColor(
  bgHex: string,
  lightOption = "#FFFFFF",
  darkOption = "#0B0D10"
): string {
  const lightRatio = getContrastRatio(bgHex, lightOption);
  const darkRatio = getContrastRatio(bgHex, darkOption);
  return lightRatio >= darkRatio ? normalizeHex(lightOption) : normalizeHex(darkOption);
}

function liftColorForContrast(
  fgHex: string,
  backgrounds: string[],
  minRatio: number
): string {
  let candidate = normalizeHex(fgHex);
  const meetsAll = (hex: string) =>
    backgrounds.every((bg) => getContrastRatio(hex, bg) >= minRatio);

  if (meetsAll(candidate)) return candidate;

  const avgLum =
    backgrounds.reduce((sum, bg) => sum + getRelativeLuminance(bg), 0) /
    Math.max(1, backgrounds.length);
  const targetPole = avgLum < 0.35 ? "#FFFFFF" : "#0A0C10";

  for (let step = 1; step <= 24; step++) {
    const mixed = mixHex(candidate, targetPole, step / 24);
    if (meetsAll(mixed)) {
      return mixed;
    }
  }

  return targetPole;
}

export function ensureContrast(palette: ColorPalette): ColorPalette {
  const background = normalizeHex(palette.background);
  const surface = normalizeHex(palette.surface);
  const bases = [background, surface];

  const text = liftColorForContrast(palette.text, bases, 4.5);
  const muted = liftColorForContrast(palette.muted, bases, 4.5);
  const accent = liftColorForContrast(palette.accent, bases, 3.0);
  const accent2 = liftColorForContrast(palette.accent2, bases, 3.0);

  const onAccent =
    getContrastRatio(palette.onAccent, accent) >= 4.5
      ? normalizeHex(palette.onAccent)
      : pickBestOnColor(accent);

  const onAccent2 =
    getContrastRatio(palette.onAccent2, accent2) >= 4.5
      ? normalizeHex(palette.onAccent2)
      : pickBestOnColor(accent2);

  return {
    ...palette,
    background,
    surface,
    text,
    muted,
    accent,
    accent2,
    onAccent,
    onAccent2,
  };
}

const RAW_PALETTES: Record<PaletteId, ColorPalette> = {
  ember: {
    id: "ember",
    name: "Ember",
    description: "Carbon studio backdrop with warm vermilion and amber highlights",
    background: "#0D0E11",
    surface: "#17191F",
    text: "#F5F5F7",
    muted: "#A6ABB8",
    accent: "#E85D2A",
    accent2: "#F59E0B",
    onAccent: "#FFFFFF",
    onAccent2: "#111317",
  },
  ocean: {
    id: "ocean",
    name: "Ocean",
    description: "Deep maritime slate with crisp cyan and seafoam accents",
    background: "#07131D",
    surface: "#0F2131",
    text: "#F0F7FC",
    muted: "#9CBAD0",
    accent: "#22B8CF",
    accent2: "#38BDF8",
    onAccent: "#07131D",
    onAccent2: "#07131D",
  },
  forest: {
    id: "forest",
    name: "Forest",
    description: "Botanical pine dark canvas paired with sage and lime highlights",
    background: "#0A1410",
    surface: "#12231B",
    text: "#F1F7F4",
    muted: "#9EC2B0",
    accent: "#22C55E",
    accent2: "#A3E635",
    onAccent: "#06150B",
    onAccent2: "#0A1410",
  },
  noir: {
    id: "noir",
    name: "Noir",
    description: "Editorial monochrome obsidian with chalk white and warm gold",
    background: "#09090B",
    surface: "#151518",
    text: "#FAFAFA",
    muted: "#A1A1AA",
    accent: "#F4F4F5",
    accent2: "#EAB308",
    onAccent: "#09090B",
    onAccent2: "#09090B",
  },
  cobalt: {
    id: "cobalt",
    name: "Cobalt",
    description: "Clean architectural light paper with deep cobalt and teal ink",
    background: "#F7F8FA",
    surface: "#FFFFFF",
    text: "#0F172A",
    muted: "#475569",
    accent: "#1D4ED8",
    accent2: "#0F766E",
    onAccent: "#FFFFFF",
    onAccent2: "#FFFFFF",
  },
  sunrise: {
    id: "sunrise",
    name: "Sunrise",
    description: "Warm cream canvas with terracotta coral and deep espresso ink",
    background: "#FDF7F2",
    surface: "#FFFFFF",
    text: "#1F1612",
    muted: "#645047",
    accent: "#D94826",
    accent2: "#B45309",
    onAccent: "#FFFFFF",
    onAccent2: "#FFFFFF",
  },
  mineral: {
    id: "mineral",
    name: "Mineral",
    description: "Cool stone studio surface with slate blue and copper signal",
    background: "#11151C",
    surface: "#1B222C",
    text: "#EEF2F7",
    muted: "#9BA7B8",
    accent: "#60A5FA",
    accent2: "#F97316",
    onAccent: "#0B1220",
    onAccent2: "#0B1220",
  },
  crimson: {
    id: "crimson",
    name: "Crimson",
    description: "High-impact broadcast charcoal with vivid scarlet and ivory",
    background: "#120B0E",
    surface: "#1F1419",
    text: "#FAF5F7",
    muted: "#C4A3B0",
    accent: "#F43F5E",
    accent2: "#FB923C",
    onAccent: "#FFFFFF",
    onAccent2: "#120B0E",
  },
};

export const COLOR_PALETTES: Record<PaletteId, ColorPalette> = {
  ember: ensureContrast(RAW_PALETTES.ember),
  ocean: ensureContrast(RAW_PALETTES.ocean),
  forest: ensureContrast(RAW_PALETTES.forest),
  noir: ensureContrast(RAW_PALETTES.noir),
  cobalt: ensureContrast(RAW_PALETTES.cobalt),
  sunrise: ensureContrast(RAW_PALETTES.sunrise),
  mineral: ensureContrast(RAW_PALETTES.mineral),
  crimson: ensureContrast(RAW_PALETTES.crimson),
};

export const MOOD_PRESETS: Record<MoodId, MoodPreset> = {
  bold: {
    id: "bold",
    name: "Bold",
    description: "High-weight kinetic typography with snappy springs",
    titleWeight: 700,
    bodyWeight: 500,
    letterTracking: "-0.03em",
    borderRadiusScale: 0.75,
    defaultEntrance: "slide-up",
    defaultExit: "fade",
    defaultEasing: "snappy",
    backgroundTreatment: "radial-glow",
  },
  soft: {
    id: "soft",
    name: "Soft",
    description: "Rounded surfaces, gentle drift, calm gradient backdrop",
    titleWeight: 600,
    bodyWeight: 400,
    letterTracking: "-0.015em",
    borderRadiusScale: 1.4,
    defaultEntrance: "scale-fade",
    defaultExit: "fade",
    defaultEasing: "smooth",
    backgroundTreatment: "gradient",
  },
  tech: {
    id: "tech",
    name: "Tech",
    description: "Precision grid backdrop, crisp geometric edges, tight tracking",
    titleWeight: 700,
    bodyWeight: 400,
    letterTracking: "-0.025em",
    borderRadiusScale: 0.65,
    defaultEntrance: "wipe-reveal",
    defaultExit: "fade",
    defaultEasing: "snappy",
    backgroundTreatment: "grid",
  },
  elegant: {
    id: "elegant",
    name: "Elegant",
    description: "Editorial poise, generous breathing room, measured pacing",
    titleWeight: 600,
    bodyWeight: 400,
    letterTracking: "-0.01em",
    borderRadiusScale: 0.9,
    defaultEntrance: "type-drift",
    defaultExit: "fade",
    defaultEasing: "editorial",
    backgroundTreatment: "solid",
  },
  playful: {
    id: "playful",
    name: "Playful",
    description: "Elastic spring pops, dotted canvas texture, rounded badges",
    titleWeight: 700,
    bodyWeight: 500,
    letterTracking: "-0.02em",
    borderRadiusScale: 1.6,
    defaultEntrance: "pop-spring",
    defaultExit: "shrink",
    defaultEasing: "elastic",
    backgroundTreatment: "dots",
  },
};

export function getPalette(id: PaletteId): ColorPalette {
  return COLOR_PALETTES[id] ?? COLOR_PALETTES.ember;
}

export function getMood(id: MoodId): MoodPreset {
  return MOOD_PRESETS[id] ?? MOOD_PRESETS.bold;
}
