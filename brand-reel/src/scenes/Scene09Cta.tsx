import React from "react";
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { COLORS, FONTS } from "../brand/tokens";
import { StamupButterfly } from "../brand/StamupLogo";

export const Scene09Cta: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const iconSpring = spring({
    frame: Math.max(0, frame - 6),
    fps,
    config: { damping: 16, stiffness: 135 },
  });

  const line1Spring = spring({
    frame: Math.max(0, frame - 18),
    fps,
    config: { damping: 18, stiffness: 120 },
  });

  const line2Spring = spring({
    frame: Math.max(0, frame - 34),
    fps,
    config: { damping: 18, stiffness: 120 },
  });

  const highlightSpring = spring({
    frame: Math.max(0, frame - 54),
    fps,
    config: { damping: 17, stiffness: 125 },
  });

  const pillSpring = spring({
    frame: Math.max(0, frame - 76),
    fps,
    config: { damping: 17, stiffness: 130 },
  });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: COLORS.white,
        overflow: "hidden",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "0 76px",
      }}
    >
      {/* Subtle warm radial ambient tint on white */}
      <div
        style={{
          position: "absolute",
          top: "50%",
          left: "50%",
          width: 1100,
          height: 1100,
          translate: "-50% -50%",
          borderRadius: "50%",
          background:
            "radial-gradient(circle, rgba(241,202,75,0.16) 0%, rgba(255,248,223,0.08) 48%, rgba(255,255,255,0) 72%)",
        }}
      />

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          textAlign: "center",
          zIndex: 10,
          width: "100%",
        }}
      >
        {/* Stamup Butterfly Mark */}
        <div
          style={{
            marginBottom: 64,
            opacity: iconSpring,
            scale: String(0.7 + 0.3 * iconSpring),
            translate: `0px ${(1 - iconSpring) * 24}px`,
          }}
        >
          <StamupButterfly fill={COLORS.yellow} width={160} height={120} />
        </div>

        {/* Big Headline Line 1 */}
        <div style={{ overflow: "hidden", marginBottom: 14 }}>
          <div
            style={{
              fontFamily: FONTS.heading,
              fontSize: 96,
              fontWeight: 800,
              lineHeight: 1.04,
              letterSpacing: "-0.035em",
              color: COLORS.black,
              opacity: line1Spring,
              translate: `0px ${(1 - line1Spring) * 64}px`,
            }}
          >
            Vous avez un projet
          </div>
        </div>

        {/* Big Headline Line 2 */}
        <div style={{ overflow: "hidden", marginBottom: 46 }}>
          <div
            style={{
              fontFamily: FONTS.heading,
              fontSize: 96,
              fontWeight: 800,
              lineHeight: 1.04,
              letterSpacing: "-0.035em",
              color: COLORS.black,
              opacity: line2Spring,
              translate: `0px ${(1 - line2Spring) * 64}px`,
            }}
          >
            en tête ?
          </div>
        </div>

        {/* Big Highlighted CTA Punchline */}
        <div
          style={{
            backgroundColor: COLORS.yellow,
            borderRadius: 36,
            padding: "32px 52px",
            marginBottom: 72,
            opacity: highlightSpring,
            scale: String(interpolate(highlightSpring, [0, 1], [0.88, 1])),
            translate: `0px ${(1 - highlightSpring) * 44}px`,
            boxShadow: "0 28px 70px rgba(241,202,75,0.34)",
          }}
        >
          <div
            style={{
              fontFamily: FONTS.heading,
              fontSize: 78,
              fontWeight: 800,
              lineHeight: 1.06,
              letterSpacing: "-0.03em",
              color: COLORS.black,
            }}
          >
            Construisons-le
            <br />
            ensemble.
          </div>
        </div>

        {/* Clean Dark CTA Pill */}
        <div
          style={{
            backgroundColor: COLORS.black,
            borderRadius: 999,
            padding: "26px 46px",
            display: "inline-flex",
            alignItems: "center",
            gap: 24,
            opacity: pillSpring,
            translate: `0px ${(1 - pillSpring) * 28}px`,
            boxShadow: "0 20px 50px rgba(23,23,23,0.18)",
          }}
        >
          <span
            style={{
              fontFamily: FONTS.heading,
              fontSize: 34,
              fontWeight: 700,
              color: COLORS.white,
              letterSpacing: "0.01em",
            }}
          >
            stamup.app
          </span>
          <div
            style={{
              width: 52,
              height: 52,
              borderRadius: 999,
              backgroundColor: COLORS.yellow,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <path
                d="M5 12H19M19 12L13 6M19 12L13 18"
                stroke={COLORS.black}
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
