import { loadFont as loadPlusJakartaSans } from "@remotion/google-fonts/PlusJakartaSans";
import { loadFont as loadInter } from "@remotion/google-fonts/Inter";

const jakarta = loadPlusJakartaSans("normal", {
  weights: ["500", "600", "700", "800"],
  subsets: ["latin"],
});

const inter = loadInter("normal", {
  weights: ["400", "500", "600", "700"],
  subsets: ["latin"],
});

export const FONTS = {
  heading: jakarta.fontFamily,
  body: inter.fontFamily,
  wordmark: "Arial, sans-serif",
} as const;

/**
 * Official Stamup Brand Palette (extracted from brand-guidelines.md & stamup.app)
 */
export const COLORS = {
  yellow: "#F1CA4B",
  black: "#171717",
  gold: "#C79D18",
  stampGold: "#E0B83C",
  softYellow: "#FFF8DF",
  warmWhite: "#F8F7F2",
  white: "#FFFFFF",
  stone: "#6B675C",
  darkSurface: "#222220",
  darkBorder: "rgba(255, 255, 255, 0.12)",
  lightBorder: "rgba(23, 23, 23, 0.12)",
} as const;

export const VIDEO_CONFIG = {
  width: 1080,
  height: 1920,
  fps: 60,
  durationInFrames: 2100, // 35 seconds at 60 FPS
  transitionFrames: 24, // 0.4s per transition (8 * 24 = 192 overlap)
} as const;

export const SCENE_DURATIONS = {
  construction: 236, // 3.93s
  logoReveal: 240, // 4.00s
  brandSystem: 280, // 4.67s
  uiMorph: 244, // 4.07s
  websiteReveal: 280, // 4.67s
  loyaltyCard: 280, // 4.67s
  physicalBrand: 256, // 4.27s
  outro: 276, // 4.60s (Butterfly Bloom loyalty animation)
  cta: 200, // 3.33s (White BG Big CTA)
} as const;
// Total: 2292 - (8 * 24) = 2100 frames = 35.00s @ 60 FPS
