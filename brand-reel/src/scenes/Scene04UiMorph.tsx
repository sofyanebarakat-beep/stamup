import React from "react";
import {
  AbsoluteFill,
  Easing,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { COLORS, FONTS } from "../brand/tokens";
import {
  EditorialHeader,
  STAMUP_PETALS,
  StamupButterfly,
} from "../brand/StamupLogo";

const WEEKLY_BARS = [38, 56, 44, 68, 76, 94, 52];

export const Scene04UiMorph: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const headerOpacity = interpolate(frame, [0, 24], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Phase 1 (0..55): Butterfly sits at center, then petals separate outward
  const explode = spring({
    frame: Math.max(0, frame - 32),
    fps,
    config: { damping: 17, stiffness: 120 },
  });

  // Phase 2 (55..135): Petals dissolve as UI cards materialize at their destinations
  const petalsOpacity = interpolate(frame, [62, 102], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const uiSprings = [0, 1, 2, 3].map((i) =>
    spring({
      frame: Math.max(0, frame - (68 + i * 16)),
      fps,
      config: { damping: 17, stiffness: 135 },
    })
  );

  // Live micro-interactions inside the morphed UI components
  const progressWidth = interpolate(frame, [135, 225], [20, 72], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });

  const barGrowth = spring({
    frame: Math.max(0, frame - 115),
    fps,
    config: { damping: 18, stiffness: 110 },
  });

  const titleOpacity = interpolate(frame, [10, 42], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Petal scatter targets matching the 4 UI component quadrants
  const scatterTargets = [
    { x: -130, y: -155, rot: -12 },
    { x: 130, y: -115, rot: 14 },
    { x: -120, y: 120, rot: 10 },
    { x: 130, y: 160, rot: -10 },
  ];

  return (
    <AbsoluteFill
      style={{
        backgroundColor: COLORS.black,
        overflow: "hidden",
      }}
    >
      <EditorialHeader
        index="04"
        title="GEOMETRY TO INTERFACE"
        dark
        opacity={headerOpacity}
      />

      {/* Editorial Headline */}
      <div
        style={{
          position: "absolute",
          top: 196,
          left: 80,
          right: 80,
          opacity: titleOpacity,
        }}
      >
        <div
          style={{
            fontFamily: FONTS.heading,
            fontSize: 64,
            fontWeight: 700,
            lineHeight: 1.06,
            letterSpacing: "-0.03em",
            color: COLORS.warmWhite,
          }}
        >
          From symbol petals
          <br />
          <span style={{ color: COLORS.yellow }}>to modular UI.</span>
        </div>
      </div>

      {/* Center Stage: Separating Butterfly Petals */}
      <div
        style={{
          position: "absolute",
          top: 430,
          left: 0,
          right: 0,
          height: 1100,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          pointerEvents: "none",
          opacity: petalsOpacity,
        }}
      >
        <svg
          width="520"
          height="390"
          viewBox="0 0 160 120"
          style={{ overflow: "visible" }}
        >
          {STAMUP_PETALS.map((petal, idx) => {
            const target = scatterTargets[idx];
            const tx = target.x * explode;
            const ty = target.y * explode;
            const rot = target.rot * explode;
            const sc = 1 + 0.35 * explode;
            return (
              <g
                key={petal.id}
                transform={`translate(${tx}, ${ty})`}
              >
                <path
                  d={petal.d}
                  fill={COLORS.yellow}
                  style={{
                    transformOrigin: petal.origin,
                    transform: `rotate(${rot}deg) scale(${sc})`,
                  }}
                />
              </g>
            );
          })}
        </svg>
      </div>

      {/* Morphed Modular UI Components Grid */}
      <div
        style={{
          position: "absolute",
          top: 440,
          left: 80,
          right: 80,
          display: "flex",
          flexDirection: "column",
          gap: 28,
        }}
      >
        {/* Component 1: Primary Pill CTA + Status Chip Row */}
        <div
          style={{
            display: "flex",
            gap: 20,
            alignItems: "stretch",
            opacity: uiSprings[0],
            scale: String(0.86 + 0.14 * uiSprings[0]),
            translate: `0px ${(1 - uiSprings[0]) * 40}px`,
          }}
        >
          <div
            style={{
              flex: 1.25,
              backgroundColor: COLORS.yellow,
              borderRadius: 999,
              padding: "34px 44px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              boxShadow: "0 24px 60px rgba(241,202,75,0.22)",
            }}
          >
            <span
              style={{
                fontFamily: FONTS.heading,
                fontSize: 36,
                fontWeight: 700,
                color: COLORS.black,
                letterSpacing: "-0.02em",
              }}
            >
              Get started
            </span>
            <div
              style={{
                width: 60,
                height: 60,
                borderRadius: 999,
                backgroundColor: COLORS.black,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none">
                <path
                  d="M5 12H19M19 12L13 6M19 12L13 18"
                  stroke={COLORS.yellow}
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          </div>

          <div
            style={{
              flex: 0.75,
              backgroundColor: COLORS.darkSurface,
              border: `1.5px solid ${COLORS.darkBorder}`,
              borderRadius: 999,
              padding: "0 34px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 14,
            }}
          >
            <StamupButterfly fill={COLORS.yellow} width={38} height={29} />
            <span
              style={{
                fontFamily: FONTS.body,
                fontSize: 24,
                fontWeight: 600,
                color: COLORS.warmWhite,
              }}
            >
              No app needed
            </span>
          </div>
        </div>

        {/* Component 2: Merchant Analytics Card */}
        <div
          style={{
            backgroundColor: COLORS.warmWhite,
            borderRadius: 36,
            padding: 44,
            opacity: uiSprings[1],
            scale: String(0.88 + 0.12 * uiSprings[1]),
            translate: `0px ${(1 - uiSprings[1]) * 48}px`,
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-start",
              marginBottom: 34,
            }}
          >
            <div>
              <div
                style={{
                  fontFamily: FONTS.body,
                  fontSize: 22,
                  fontWeight: 500,
                  color: COLORS.stone,
                  marginBottom: 8,
                }}
              >
                Weekly Customer Visits
              </div>
              <div
                style={{
                  fontFamily: FONTS.heading,
                  fontSize: 64,
                  fontWeight: 800,
                  color: COLORS.black,
                  letterSpacing: "-0.03em",
                  lineHeight: 1,
                }}
              >
                342
              </div>
            </div>
            <div
              style={{
                backgroundColor: COLORS.softYellow,
                border: `1.5px solid ${COLORS.yellow}`,
                borderRadius: 999,
                padding: "12px 24px",
                fontFamily: FONTS.heading,
                fontSize: 24,
                fontWeight: 700,
                color: COLORS.black,
              }}
            >
              +42% repeat
            </div>
          </div>

          <div
            style={{
              height: 180,
              display: "flex",
              alignItems: "flex-end",
              gap: 18,
            }}
          >
            {WEEKLY_BARS.map((val, i) => {
              const isPeak = i === 5;
              const h = val * 1.75 * barGrowth;
              return (
                <div
                  key={i}
                  style={{
                    flex: 1,
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 12,
                  }}
                >
                  <div
                    style={{
                      width: "100%",
                      height: h,
                      borderRadius: 14,
                      backgroundColor: isPeak ? COLORS.yellow : COLORS.black,
                    }}
                  />
                  <span
                    style={{
                      fontFamily: FONTS.body,
                      fontSize: 19,
                      fontWeight: 600,
                      color: COLORS.stone,
                    }}
                  >
                    {["M", "T", "W", "T", "F", "S", "S"][i]}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Component 3 & 4: Interactive Reward Module & Merchant Pill */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1.15fr 0.85fr",
            gap: 24,
          }}
        >
          {/* Reward Progress Card */}
          <div
            style={{
              backgroundColor: COLORS.darkSurface,
              border: `1.5px solid ${COLORS.darkBorder}`,
              borderRadius: 32,
              padding: 36,
              opacity: uiSprings[2],
              scale: String(0.88 + 0.12 * uiSprings[2]),
              translate: `0px ${(1 - uiSprings[2]) * 44}px`,
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 22,
              }}
            >
              <span
                style={{
                  fontFamily: FONTS.body,
                  fontSize: 21,
                  color: "rgba(248,247,242,0.65)",
                }}
              >
                Reward Progress
              </span>
              <span
                style={{
                  fontFamily: FONTS.heading,
                  fontSize: 26,
                  fontWeight: 700,
                  color: COLORS.yellow,
                }}
              >
                7 / 10
              </span>
            </div>
            <div
              style={{
                height: 18,
                borderRadius: 999,
                backgroundColor: "rgba(255,255,255,0.1)",
                overflow: "hidden",
                marginBottom: 22,
              }}
            >
              <div
                style={{
                  width: `${progressWidth}%`,
                  height: "100%",
                  borderRadius: 999,
                  backgroundColor: COLORS.yellow,
                }}
              />
            </div>
            <div
              style={{
                fontFamily: FONTS.heading,
                fontSize: 26,
                fontWeight: 600,
                color: COLORS.warmWhite,
              }}
            >
              Free artisan coffee
            </div>
          </div>

          {/* Active Stamp Tile */}
          <div
            style={{
              backgroundColor: COLORS.yellow,
              borderRadius: 32,
              padding: 36,
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              opacity: uiSprings[3],
              scale: String(0.88 + 0.12 * uiSprings[3]),
              translate: `0px ${(1 - uiSprings[3]) * 44}px`,
            }}
          >
            <div
              style={{
                width: 72,
                height: 72,
                borderRadius: 999,
                backgroundColor: COLORS.black,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <StamupButterfly fill={COLORS.yellow} width={44} height={33} />
            </div>
            <div>
              <div
                style={{
                  fontFamily: FONTS.heading,
                  fontSize: 34,
                  fontWeight: 800,
                  color: COLORS.black,
                  lineHeight: 1.05,
                }}
              >
                1-Tap
              </div>
              <div
                style={{
                  fontFamily: FONTS.body,
                  fontSize: 21,
                  fontWeight: 600,
                  color: "rgba(23,23,23,0.72)",
                  marginTop: 6,
                }}
              >
                QR &amp; NFC Stamp
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Caption */}
      <div
        style={{
          position: "absolute",
          bottom: 105,
          left: 80,
          right: 80,
          display: "flex",
          justifyContent: "space-between",
          paddingTop: 22,
          borderTop: `1px solid ${COLORS.darkBorder}`,
          fontFamily: FONTS.body,
          fontSize: 21,
          color: "rgba(248,247,242,0.52)",
          opacity: uiSprings[2],
        }}
      >
        <span>DESIGN LANGUAGE · 24PX–36PX RADII</span>
        <span style={{ color: COLORS.yellow, fontWeight: 600 }}>
          DIGITAL SYSTEM
        </span>
      </div>
    </AbsoluteFill>
  );
};
