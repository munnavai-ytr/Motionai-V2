/**
 * Design Token Foundation for Kinoframe
 *
 * Palette direction: Cinema Carbon & Vermilion Tally
 * - Dark-first studio surfaces (60% carbon canvas, 30% elevated slate-charcoal, 10% vermilion signal)
 * - Light mode uses crisp archival studio paper (#FAFAFA) and ink (#111317)
 * - CSS variables in app/globals.css map directly to these tokens for runtime theme switching.
 */

export const DESIGN_TOKENS = {
  palette: {
    dark: {
      canvas: "#0D0E10",
      surface: "#14161A",
      surfaceElevated: "#1B1E24",
      surfaceHover: "#22262E",
      border: "#262932",
      borderStrong: "#343946",
      textPrimary: "#F4F4F6",
      textSecondary: "#A3A8B4",
      textMuted: "#6F7585",
      primary: "#E85D2A",
      primaryHover: "#F26E3D",
      primaryForeground: "#FFFFFF",
      accentSoft: "rgba(232, 93, 42, 0.14)",
    },
    light: {
      canvas: "#FAFAFA",
      surface: "#FFFFFF",
      surfaceElevated: "#F2F3F6",
      surfaceHover: "#E9EBEF",
      border: "#E3E5EC",
      borderStrong: "#CBD0DC",
      textPrimary: "#111317",
      textSecondary: "#4B5160",
      textMuted: "#737A8C",
      primary: "#D64E1E",
      primaryHover: "#BE4217",
      primaryForeground: "#FFFFFF",
      accentSoft: "rgba(214, 78, 30, 0.10)",
    },
    semantic: {
      success: "#16A34A",
      warning: "#D97706",
      error: "#DC2626",
    },
  },
  typography: {
    display: "var(--font-display)",
    sans: "var(--font-sans)",
    mono: "var(--font-mono)",
    scale: {
      hero: "clamp(2.25rem, 4vw, 3.75rem)",
      h1: "1.75rem",
      h2: "1.375rem",
      h3: "1.0625rem",
      body: "0.9375rem",
      small: "0.8125rem",
      micro: "0.75rem",
    },
  },
  spacing: {
    sidebarWidth: "268px",
    topBarHeight: "56px",
    composerMaxHeight: "180px",
    containerPadding: "16px",
  },
  radii: {
    sm: "6px",
    md: "10px",
    lg: "14px",
    xl: "18px",
  },
} as const;

export const THEME_STORAGE_KEY = "kinoframe-theme";
export type ThemeMode = "dark" | "light";
