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
import { STAMUP_PETALS } from "../brand/StamupLogo";

export const Scene08Outro: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Subtle ambient glow bloom
  const glowOpacity = interpolate(frame, [0, 75], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });

  // Exact original Stamup logo blooms cleanly in center
  const logoSpring = spring({
    frame: Math.max(0, frame - 10),
    fps,
    config: { damping: 20, stiffness: 115 },
  });

  // Gentle 4-petal settle
  const petalBloom = spring({
    frame: Math.max(0, frame - 8),
    fps,
    config: { damping: 16, stiffness: 130 },
  });

  // Horizontal architectural hairline draws outward
  const ruleProgress = interpolate(frame, [46, 102], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });

  // Final copy lines reveal with kinetic upward motion
  const line1Spring = spring({
    frame: Math.max(0, frame - 64),
    fps,
    config: { damping: 20, stiffness: 120 },
  });

  const line2Spring = spring({
    frame: Math.max(0, frame - 82),
    fps,
    config: { damping: 20, stiffness: 120 },
  });

  const urlSpring = spring({
    frame: Math.max(0, frame - 110),
    fps,
    config: { damping: 19, stiffness: 125 },
  });

  const underlineProgress = interpolate(frame, [132, 182], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: COLORS.black,
        overflow: "hidden",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {/* Subtle studio radial glow behind logo */}
      <div
        style={{
          position: "absolute",
          top: "44%",
          left: "50%",
          width: 960,
          height: 960,
          translate: "-50% -50%",
          borderRadius: "50%",
          background:
            "radial-gradient(circle, rgba(241,202,75,0.13) 0%, rgba(241,202,75,0.03) 42%, rgba(23,23,23,0) 68%)",
          opacity: glowOpacity,
        }}
      />

      {/* Top minimal agency stamp */}
      <div
        style={{
          position: "absolute",
          top: 96,
          fontFamily: FONTS.body,
          fontSize: 19,
          fontWeight: 500,
          letterSpacing: "0.22em",
          color: "rgba(248,247,242,0.42)",
          opacity: glowOpacity,
        }}
      >
        BRAND IDENTITY CASE STUDY
      </div>

      {/* Center Lockup & Final Typography */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          textAlign: "center",
          padding: "0 80px",
          zIndex: 10,
        }}
      >
        {/* Exact Original Stamup SVG Logo (untouched geometry, proportions & typography) */}
        <div
          style={{
            opacity: logoSpring,
            scale: String(0.92 + 0.08 * logoSpring),
            translate: `0px ${(1 - logoSpring) * 28}px`,
            marginBottom: 64,
          }}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 470 120"
            width="680"
            height="173.62"
            style={{ display: "block", overflow: "visible" }}
          >
            {STAMUP_PETALS.map((petal, idx) => {
              const s = interpolate(petalBloom, [0, 1], [0.82, 1]);
              const rot =
                interpolate(petalBloom, [0, 1], [idx % 2 === 0 ? -8 : 8, 0]);
              return (
                <path
                  key={petal.id}
                  d={petal.d}
                  fill={COLORS.yellow}
                  style={{
                    transformOrigin: petal.origin,
                    transform: `rotate(${rot}deg) scale(${s})`,
                  }}
                />
              );
            })}
            <text
              x="165"
              y="82"
              fontFamily={FONTS.wordmark}
              fontSize="76"
              fontWeight="700"
              fill={COLORS.yellow}
            >
              stamup.
            </text>
          </svg>
        </div>

        {/* Architectural Hairline Divider */}
        <div
          style={{
            width: 520 * ruleProgress,
            height: 1.5,
            backgroundColor: "rgba(248,247,242,0.18)",
            marginBottom: 60,
          }}
        />

        {/* Line 1: Designed to connect. */}
        <div
          style={{
            overflow: "hidden",
            marginBottom: 12,
          }}
        >
          <div
            style={{
              fontFamily: FONTS.heading,
              fontSize: 64,
              fontWeight: 600,
              letterSpacing: "-0.025em",
              lineHeight: 1.15,
              color: COLORS.warmWhite,
              opacity: line1Spring,
              translate: `0px ${(1 - line1Spring) * 44}px`,
            }}
          >
            Designed to connect.
          </div>
        </div>

        {/* Line 2: Built for loyalty. */}
        <div
          style={{
            overflow: "hidden",
            marginBottom: 72,
          }}
        >
          <div
            style={{
              fontFamily: FONTS.heading,
              fontSize: 64,
              fontWeight: 700,
              letterSpacing: "-0.025em",
              lineHeight: 1.15,
              color: COLORS.yellow,
              opacity: line2Spring,
              translate: `0px ${(1 - line2Spring) * 44}px`,
            }}
          >
            Built for loyalty.
          </div>
        </div>

        {/* Website Address: stamup.app */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            opacity: urlSpring,
            translate: `0px ${(1 - urlSpring) * 24}px`,
          }}
        >
          <div
            style={{
              fontFamily: FONTS.body,
              fontSize: 38,
              fontWeight: 500,
              letterSpacing: "0.06em",
              color: COLORS.warmWhite,
              paddingBottom: 14,
            }}
          >
            stamup.app
          </div>
          <div
            style={{
              width: 240 * underlineProgress,
              height: 3,
              borderRadius: 999,
              backgroundColor: COLORS.yellow,
            }}
          />
        </div>
      </div>

      {/* Bottom subtle year / copyright mark */}
      <div
        style={{
          position: "absolute",
          bottom: 92,
          fontFamily: FONTS.body,
          fontSize: 18,
          letterSpacing: "0.18em",
          color: "rgba(248,247,242,0.34)",
          opacity: urlSpring,
        }}
      >
        STAMUP · BUTTERFLY BLOOM IDENTITY
      </div>
    </AbsoluteFill>
  );
};
