import React from "react";
import { COLORS, FONTS } from "./tokens";

/**
 * Exact original Stamup Butterfly SVG petal paths (viewBox="0 0 160 120" / "0 0 470 120").
 * Geometry, proportions, and coordinates are preserved verbatim from stamup-yellow.svg.
 */
export const STAMUP_PETALS = [
  {
    id: "top-left",
    d: "M76 57C25 57 8 25 25 10C46 -8 76 20 76 57Z",
    origin: "76px 57px",
    approxLength: 190,
  },
  {
    id: "top-right",
    d: "M84 57C135 57 152 25 135 10C114 -8 84 20 84 57Z",
    origin: "84px 57px",
    approxLength: 190,
  },
  {
    id: "bottom-left",
    d: "M76 64C25 58 16 92 37 105C59 118 76 86 76 64Z",
    origin: "76px 64px",
    approxLength: 165,
  },
  {
    id: "bottom-right",
    d: "M84 64C135 58 144 92 123 105C101 118 84 86 84 64Z",
    origin: "84px 64px",
    approxLength: 165,
  },
] as const;

export const STAMUP_FULL_PATH =
  "M76 57C25 57 8 25 25 10C46 -8 76 20 76 57ZM84 57C135 57 152 25 135 10C114 -8 84 20 84 57ZM76 64C25 58 16 92 37 105C59 118 76 86 76 64ZM84 64C135 58 144 92 123 105C101 118 84 86 84 64Z";

type ButterflyMarkProps = {
  readonly fill?: string;
  readonly width?: number;
  readonly height?: number;
  readonly style?: React.CSSProperties;
};

/**
 * Exact unmodified Stamup Butterfly symbol (viewBox 0 0 160 120).
 */
export const StamupButterfly: React.FC<ButterflyMarkProps> = ({
  fill = COLORS.yellow,
  width = 160,
  height = 120,
  style,
}) => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 160 120"
      width={width}
      height={height}
      style={{ display: "block", overflow: "visible", ...style }}
    >
      <path d={STAMUP_FULL_PATH} fill={fill} />
    </svg>
  );
};

type FullLogoProps = {
  readonly fill?: string;
  readonly width?: number;
  readonly style?: React.CSSProperties;
};

/**
 * Exact unmodified Stamup full horizontal logo (viewBox 0 0 470 120).
 * Preserves exact geometry, proportions, and wordmark typography.
 */
export const StamupFullLogo: React.FC<FullLogoProps> = ({
  fill = COLORS.yellow,
  width = 470,
  style,
}) => {
  const height = (width * 120) / 470;
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 470 120"
      width={width}
      height={height}
      style={{ display: "block", overflow: "visible", ...style }}
    >
      <path d={STAMUP_FULL_PATH} fill={fill} />
      <text
        x="165"
        y="82"
        fontFamily={FONTS.wordmark}
        fontSize="76"
        fontWeight="700"
        fill={fill}
      >
        stamup.
      </text>
    </svg>
  );
};

type EditorialHeaderProps = {
  readonly index: string;
  readonly title: string;
  readonly dark?: boolean;
  readonly opacity?: number;
};

/**
 * Minimalist Behance agency case study section header.
 */
export const EditorialHeader: React.FC<EditorialHeaderProps> = ({
  index,
  title,
  dark = false,
  opacity = 1,
}) => {
  const ink = dark ? COLORS.warmWhite : COLORS.black;
  const muted = dark ? "rgba(248, 247, 242, 0.5)" : "rgba(23, 23, 23, 0.45)";
  const line = dark ? COLORS.darkBorder : COLORS.lightBorder;

  return (
    <div
      style={{
        position: "absolute",
        top: 84,
        left: 80,
        right: 80,
        opacity,
        zIndex: 20,
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          paddingBottom: 20,
          borderBottom: `1px solid ${line}`,
          fontFamily: FONTS.body,
          fontSize: 22,
          fontWeight: 500,
          letterSpacing: "0.14em",
          textTransform: "uppercase",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <span
            style={{
              display: "inline-block",
              width: 10,
              height: 10,
              borderRadius: 999,
              backgroundColor: COLORS.yellow,
            }}
          />
          <span style={{ color: ink, fontWeight: 600 }}>{index}</span>
          <span style={{ color: muted }}>/</span>
          <span style={{ color: muted }}>{title}</span>
        </div>
        <span style={{ color: muted, fontSize: 19, letterSpacing: "0.12em" }}>
          STAMUP IDENTITY
        </span>
      </div>
    </div>
  );
};
