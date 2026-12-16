import React from "react";
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { COLORS, FONTS } from "../brand/tokens";
import {
  EditorialHeader,
  StamupButterfly,
  StamupFullLogo,
} from "../brand/StamupLogo";

const SWATCHES = [
  { name: "Stamup Yellow", hex: "#F1CA4B", bg: COLORS.yellow, ink: COLORS.black, flex: 1.4 },
  { name: "Obsidian", hex: "#171717", bg: COLORS.black, ink: COLORS.warmWhite, flex: 1.2 },
  { name: "Deep Gold", hex: "#C79D18", bg: COLORS.gold, ink: COLORS.white, flex: 1 },
  { name: "Soft Yellow", hex: "#FFF8DF", bg: COLORS.softYellow, ink: COLORS.black, flex: 1 },
  { name: "Warm White", hex: "#F8F7F2", bg: COLORS.warmWhite, ink: COLORS.black, flex: 1 },
];

export const Scene03BrandSystem: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const headerOpacity = interpolate(frame, [0, 25], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Section 1: Colour Palette entrance (frames 10..70)
  const paletteTitleSpring = spring({
    frame: Math.max(0, frame - 8),
    fps,
    config: { damping: 20, stiffness: 140 },
  });

  // Section 2: Typography Specimen (frames 55..130)
  const typoSpring = spring({
    frame: Math.max(0, frame - 58),
    fps,
    config: { damping: 18, stiffness: 130 },
  });

  // Section 3: Logo Variations (frames 105..180)
  const varSpring = spring({
    frame: Math.max(0, frame - 108),
    fps,
    config: { damping: 18, stiffness: 130 },
  });

  // Section 4: Clearspace Blueprint (frames 155..240)
  const spaceSpring = spring({
    frame: Math.max(0, frame - 155),
    fps,
    config: { damping: 18, stiffness: 120 },
  });

  const guideDraw = interpolate(frame, [175, 245], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: COLORS.warmWhite,
        overflow: "hidden",
      }}
    >
      <EditorialHeader
        index="03"
        title="IDENTITY SYSTEM"
        opacity={headerOpacity}
      />

      <div
        style={{
          position: "absolute",
          top: 196,
          left: 80,
          right: 80,
          bottom: 96,
          display: "flex",
          flexDirection: "column",
          gap: 36,
        }}
      >
        {/* 1. COLOUR PALETTE */}
        <div
          style={{
            opacity: paletteTitleSpring,
            translate: `0px ${(1 - paletteTitleSpring) * 28}px`,
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "baseline",
              marginBottom: 18,
            }}
          >
            <span
              style={{
                fontFamily: FONTS.heading,
                fontSize: 34,
                fontWeight: 700,
                color: COLORS.black,
                letterSpacing: "-0.02em",
              }}
            >
              Color Palette
            </span>
            <span
              style={{
                fontFamily: FONTS.body,
                fontSize: 20,
                color: COLORS.stone,
                letterSpacing: "0.08em",
              }}
            >
              05 CORE TOKENS
            </span>
          </div>

          <div style={{ display: "flex", gap: 14, height: 224 }}>
            {SWATCHES.map((sw, idx) => {
              const s = spring({
                frame: Math.max(0, frame - (14 + idx * 8)),
                fps,
                config: { damping: 18, stiffness: 150 },
              });
              return (
                <div
                  key={sw.hex}
                  style={{
                    flex: sw.flex,
                    backgroundColor: sw.bg,
                    borderRadius: 24,
                    padding: 20,
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    border:
                      sw.bg === COLORS.warmWhite || sw.bg === COLORS.softYellow
                        ? `1.5px solid ${COLORS.lightBorder}`
                        : "none",
                    opacity: s,
                    scale: String(0.88 + 0.12 * s),
                    translate: `0px ${(1 - s) * 24}px`,
                  }}
                >
                  <div
                    style={{
                      fontFamily: FONTS.body,
                      fontSize: 17,
                      fontWeight: 600,
                      color: sw.ink,
                      opacity: 0.72,
                    }}
                  >
                    0{idx + 1}
                  </div>
                  <div>
                    <div
                      style={{
                        fontFamily: FONTS.heading,
                        fontSize: 20,
                        fontWeight: 700,
                        color: sw.ink,
                        marginBottom: 4,
                        lineHeight: 1.15,
                      }}
                    >
                      {sw.name}
                    </div>
                    <div
                      style={{
                        fontFamily: FONTS.body,
                        fontSize: 18,
                        fontWeight: 500,
                        color: sw.ink,
                        opacity: 0.78,
                      }}
                    >
                      {sw.hex}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 2. TYPOGRAPHY */}
        <div
          style={{
            opacity: typoSpring,
            translate: `0px ${(1 - typoSpring) * 32}px`,
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "baseline",
              marginBottom: 18,
            }}
          >
            <span
              style={{
                fontFamily: FONTS.heading,
                fontSize: 34,
                fontWeight: 700,
                color: COLORS.black,
                letterSpacing: "-0.02em",
              }}
            >
              Typography
            </span>
            <span
              style={{
                fontFamily: FONTS.body,
                fontSize: 20,
                color: COLORS.stone,
                letterSpacing: "0.08em",
              }}
            >
              DISPLAY &amp; UI SYSTEM
            </span>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18 }}>
            {/* Plus Jakarta Sans Card */}
            <div
              style={{
                backgroundColor: COLORS.white,
                borderRadius: 28,
                padding: 32,
                border: `1.5px solid ${COLORS.lightBorder}`,
              }}
            >
              <div
                style={{
                  fontFamily: FONTS.body,
                  fontSize: 17,
                  fontWeight: 600,
                  letterSpacing: "0.1em",
                  color: COLORS.gold,
                  marginBottom: 12,
                }}
              >
                HEADINGS · 700 / 800
              </div>
              <div
                style={{
                  fontFamily: FONTS.heading,
                  fontSize: 112,
                  fontWeight: 800,
                  lineHeight: 0.95,
                  letterSpacing: "-0.04em",
                  color: COLORS.black,
                  marginBottom: 16,
                }}
              >
                Aa
              </div>
              <div
                style={{
                  fontFamily: FONTS.heading,
                  fontSize: 28,
                  fontWeight: 700,
                  color: COLORS.black,
                  marginBottom: 6,
                }}
              >
                Plus Jakarta Sans
              </div>
              <div
                style={{
                  fontFamily: FONTS.heading,
                  fontSize: 20,
                  color: COLORS.stone,
                }}
              >
                ABCDEFGHIJKLM · 0123456789
              </div>
            </div>

            {/* Inter Card */}
            <div
              style={{
                backgroundColor: COLORS.black,
                borderRadius: 28,
                padding: 32,
              }}
            >
              <div
                style={{
                  fontFamily: FONTS.body,
                  fontSize: 17,
                  fontWeight: 600,
                  letterSpacing: "0.1em",
                  color: COLORS.yellow,
                  marginBottom: 12,
                }}
              >
                BODY &amp; UI · 400 / 500
              </div>
              <div
                style={{
                  fontFamily: FONTS.body,
                  fontSize: 112,
                  fontWeight: 500,
                  lineHeight: 0.95,
                  letterSpacing: "-0.03em",
                  color: COLORS.warmWhite,
                  marginBottom: 16,
                }}
              >
                Aa
              </div>
              <div
                style={{
                  fontFamily: FONTS.body,
                  fontSize: 28,
                  fontWeight: 600,
                  color: COLORS.warmWhite,
                  marginBottom: 6,
                }}
              >
                Inter
              </div>
              <div
                style={{
                  fontFamily: FONTS.body,
                  fontSize: 20,
                  color: "rgba(248,247,242,0.62)",
                }}
              >
                Every stamp grows your business.
              </div>
            </div>
          </div>
        </div>

        {/* 3. LOGO VARIATIONS */}
        <div
          style={{
            opacity: varSpring,
            translate: `0px ${(1 - varSpring) * 32}px`,
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "baseline",
              marginBottom: 18,
            }}
          >
            <span
              style={{
                fontFamily: FONTS.heading,
                fontSize: 34,
                fontWeight: 700,
                color: COLORS.black,
                letterSpacing: "-0.02em",
              }}
            >
              Logo Variations
            </span>
            <span
              style={{
                fontFamily: FONTS.body,
                fontSize: 20,
                color: COLORS.stone,
                letterSpacing: "0.08em",
              }}
            >
              MONOCHROME &amp; SIGNATURE
            </span>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr 1fr",
              gap: 16,
            }}
          >
            <div
              style={{
                height: 170,
                borderRadius: 24,
                backgroundColor: COLORS.white,
                border: `1.5px solid ${COLORS.lightBorder}`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <StamupFullLogo fill={COLORS.black} width={225} />
            </div>
            <div
              style={{
                height: 170,
                borderRadius: 24,
                backgroundColor: COLORS.black,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <StamupFullLogo fill={COLORS.white} width={225} />
            </div>
            <div
              style={{
                height: 170,
                borderRadius: 24,
                backgroundColor: COLORS.black,
                border: `2px solid ${COLORS.yellow}`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <StamupFullLogo fill={COLORS.yellow} width={225} />
            </div>
          </div>
        </div>

        {/* 4. CLEARSPACE & SPACING */}
        <div
          style={{
            flex: 1,
            backgroundColor: COLORS.white,
            borderRadius: 28,
            border: `1.5px solid ${COLORS.lightBorder}`,
            padding: "28px 36px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            opacity: spaceSpring,
            translate: `0px ${(1 - spaceSpring) * 32}px`,
          }}
        >
          <div style={{ maxWidth: 340 }}>
            <div
              style={{
                fontFamily: FONTS.body,
                fontSize: 18,
                fontWeight: 600,
                letterSpacing: "0.12em",
                color: COLORS.gold,
                marginBottom: 10,
              }}
            >
              EXCLUSION ZONE
            </div>
            <div
              style={{
                fontFamily: FONTS.heading,
                fontSize: 36,
                fontWeight: 700,
                color: COLORS.black,
                lineHeight: 1.12,
                marginBottom: 12,
              }}
            >
              Clearspace &amp; Proportion
            </div>
            <div
              style={{
                fontFamily: FONTS.body,
                fontSize: 21,
                color: COLORS.stone,
                lineHeight: 1.45,
              }}
            >
              Minimum safe margin equals 1× petal width on all sides.
            </div>
          </div>

          {/* Clearspace Blueprint Diagram */}
          <div
            style={{
              position: "relative",
              width: 440,
              height: 280,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {/* Outer dashed clearspace box */}
            <div
              style={{
                position: "absolute",
                inset: 16,
                border: `2px dashed rgba(199,157,24,${0.85 * guideDraw})`,
                borderRadius: 20,
                backgroundColor: `rgba(255,248,223,${0.6 * guideDraw})`,
              }}
            />
            {/* Inner mark bounding box */}
            <div
              style={{
                position: "relative",
                padding: "24px 36px",
                border: `1.5px solid rgba(23,23,23,${0.25 * guideDraw})`,
                borderRadius: 12,
                backgroundColor: COLORS.white,
              }}
            >
              <StamupButterfly fill={COLORS.yellow} width={160} height={120} />
            </div>

            {/* Dimension labels */}
            <span
              style={{
                position: "absolute",
                top: 24,
                left: "50%",
                translate: "-50% 0",
                fontFamily: FONTS.body,
                fontSize: 18,
                fontWeight: 700,
                color: COLORS.gold,
                opacity: guideDraw,
              }}
            >
              1×
            </span>
            <span
              style={{
                position: "absolute",
                bottom: 24,
                left: "50%",
                translate: "-50% 0",
                fontFamily: FONTS.body,
                fontSize: 18,
                fontWeight: 700,
                color: COLORS.gold,
                opacity: guideDraw,
              }}
            >
              1×
            </span>
            <span
              style={{
                position: "absolute",
                left: 34,
                top: "50%",
                translate: "0 -50%",
                fontFamily: FONTS.body,
                fontSize: 18,
                fontWeight: 700,
                color: COLORS.gold,
                opacity: guideDraw,
              }}
            >
              1×
            </span>
            <span
              style={{
                position: "absolute",
                right: 34,
                top: "50%",
                translate: "0 -50%",
                fontFamily: FONTS.body,
                fontSize: 18,
                fontWeight: 700,
                color: COLORS.gold,
                opacity: guideDraw,
              }}
            >
              1×
            </span>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
