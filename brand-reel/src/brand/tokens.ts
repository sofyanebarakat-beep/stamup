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
  transitionFrames: 24, // 0.4s per transition (7 * 24 = 168 overlap)
} as const;

export const SCENE_DURATIONS = {
  construction: 270, // 4.50s
  logoReveal: 280, // 4.67s
  brandSystem: 320, // 5.33s
  uiMorph: 280, // 4.67s
  websiteReveal: 310, // 5.17s
  loyaltyCard: 310, // 5.17s
  physicalBrand: 278, // 4.63s
  outro: 220, // 3.67s
} as const;
// Total: 2268 - (7 * 24) = 2100 frames = 35.00s @ 60 FPS
