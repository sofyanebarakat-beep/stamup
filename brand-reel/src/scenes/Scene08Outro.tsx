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

const STEP_WORDS = ["Connecter.", "Tamponner.", "Fleurir.", "Grandir."];
const START_ROTATIONS = [-16, 16, 14, -14];
const STEP_INTERVAL = 38; // ~0.63s per petal step -> 4 petals = 152 frames
const FIRST_PETAL_FRAME = 12;
const WORDMARK_FRAME = FIRST_PETAL_FRAME + STEP_INTERVAL * 4 + 4; // frame 168

export const Scene08Outro: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Top URL fade-in (no line, pure clean typography)
  const topUrlSpring = spring({
    frame: Math.max(0, frame - 6),
    fps,
    config: { damping: 20, stiffness: 120 },
  });

  // 4 petals unfold sequentially with elastic spring physics (matching stamup-animated-logo.js)
  const petalSprings = STAMUP_PETALS.map((_, i) =>
    spring({
      frame: Math.max(0, frame - (FIRST_PETAL_FRAME + i * STEP_INTERVAL)),
      fps,
      config: { damping: 11, stiffness: 155, mass: 0.9 },
    })
  );

  // Ripple pulses triggered on each petal + final completion ripple
  const rippleTriggers = [
    FIRST_PETAL_FRAME + 2,
    FIRST_PETAL_FRAME + STEP_INTERVAL + 2,
    FIRST_PETAL_FRAME + STEP_INTERVAL * 2 + 2,
    FIRST_PETAL_FRAME + STEP_INTERVAL * 3 + 2,
    WORDMARK_FRAME,
  ];

  // Final wordmark & tagline reveal after all 4 petals bloom
  const wordmarkSpring = spring({
    frame: Math.max(0, frame - WORDMARK_FRAME),
    fps,
    config: { damping: 18, stiffness: 120 },
  });

  const taglineSpring = spring({
    frame: Math.max(0, frame - (WORDMARK_FRAME + 24)),
    fps,
    config: { damping: 20, stiffness: 115 },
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
      {/* Subtle warm radial glow behind butterfly */}
      <div
        style={{
          position: "absolute",
          top: "47%",
          left: "50%",
          width: 960,
          height: 960,
          translate: "-50% -50%",
          borderRadius: "50%",
          background:
            "radial-gradient(circle, rgba(241,202,75,0.14) 0%, rgba(241,202,75,0.03) 44%, rgba(23,23,23,0) 70%)",
        }}
      />

      {/* Top URL without any line */}
      <div
        style={{
          position: "absolute",
          top: 120,
          fontFamily: FONTS.body,
          fontSize: 30,
          fontWeight: 500,
          letterSpacing: "0.02em",
          color: "rgba(248,247,242,0.85)",
          opacity: topUrlSpring,
          translate: `0px ${(1 - topUrlSpring) * 16}px`,
        }}
      >
        https://stamup.app/loyalty/
      </div>

      {/* Center Butterfly Bloom Stage (faithful to https://stamup.app/loyalty/) */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          zIndex: 10,
        }}
      >
        <div
          style={{
            width: 480,
            height: 360,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            marginBottom: 42,
          }}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 160 120"
            width="460"
            height="345"
            style={{ overflow: "visible" }}
          >
            {/* Concentric NFC / Bloom Ripples */}
            {rippleTriggers.map((tStart, rIdx) => {
              const p1 = interpolate(frame, [tStart, tStart + 44], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
                easing: Easing.bezier(0.16, 1, 0.3, 1),
              });
              const p2 = interpolate(frame, [tStart + 7, tStart + 54], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
                easing: Easing.bezier(0.16, 1, 0.3, 1),
              });
              if (frame < tStart || p2 >= 1) return null;
              return (
                <g key={`rip-${rIdx}`}>
                  <circle
                    cx="80"
                    cy="60"
                    r={18 + 62 * p1}
                    fill="none"
                    stroke={COLORS.yellow}
                    strokeWidth="2.1"
                    opacity={(1 - p1) * 0.55}
                  />
                  <circle
                    cx="80"
                    cy="60"
                    r={18 + 78 * p2}
                    fill="none"
                    stroke={COLORS.yellow}
                    strokeWidth="1.4"
                    opacity={(1 - p2) * 0.35}
                  />
                </g>
              );
            })}

            {/* 4 Exact Stamup Petals Unfolding One by One */}
            {STAMUP_PETALS.map((petal, idx) => {
              const s = petalSprings[idx];
              const startF = FIRST_PETAL_FRAME + idx * STEP_INTERVAL;
              const isVisible = frame >= startF;
              const scaleVal = isVisible
                ? interpolate(s, [0, 1], [0.12, 1])
                : 0.12;
              const rotVal = isVisible
                ? interpolate(s, [0, 1], [START_ROTATIONS[idx], 0])
                : START_ROTATIONS[idx];
              const opacityVal = isVisible
                ? interpolate(s, [0, 0.25], [0, 1], {
                    extrapolateLeft: "clamp",
                    extrapolateRight: "clamp",
                  })
                : 0;

              return (
                <path
                  key={petal.id}
                  d={petal.d}
                  fill={COLORS.yellow}
                  opacity={opacityVal}
                  style={{
                    transformOrigin: petal.origin,
                    transform: `rotate(${rotVal}deg) scale(${scaleVal})`,
                  }}
                />
              );
            })}
          </svg>
        </div>

        {/* Synchronized Text Stage (Step Words -> Final Wordmark + Tagline, zero lines) */}
        <div
          style={{
            position: "relative",
            width: 900,
            height: 240,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "flex-start",
            textAlign: "center",
          }}
        >
          {/* Individual Step Words synced to each petal */}
          {STEP_WORDS.map((word, idx) => {
            const tIn = FIRST_PETAL_FRAME + idx * STEP_INTERVAL + 3;
            const tOut = FIRST_PETAL_FRAME + (idx + 1) * STEP_INTERVAL - 10;
            const inProg = interpolate(frame, [tIn, tIn + 14], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: Easing.bezier(0.16, 1, 0.3, 1),
            });
            const outProg = interpolate(frame, [tOut, tOut + 10], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: Easing.in(Easing.ease),
            });
            const op = inProg * (1 - outProg);
            const ty = (1 - inProg) * 26 - outProg * 20;

            return (
              <div
                key={word}
                style={{
                  position: "absolute",
                  top: 24,
                  left: 0,
                  right: 0,
                  fontFamily: FONTS.heading,
                  fontSize: 72,
                  fontWeight: 800,
                  letterSpacing: "-0.025em",
                  color: COLORS.warmWhite,
                  opacity: op,
                  translate: `0px ${ty}px`,
                }}
              >
                {word}
              </div>
            );
          })}

          {/* Final Wordmark + Tagline */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 20,
            }}
          >
            <div
              style={{
                fontFamily: FONTS.wordmark,
                fontSize: 124,
                fontWeight: 700,
                letterSpacing: "-0.02em",
                lineHeight: 1,
                color: COLORS.warmWhite,
                opacity: wordmarkSpring,
                scale: String(0.94 + 0.06 * wordmarkSpring),
                translate: `0px ${(1 - wordmarkSpring) * 28}px`,
              }}
            >
              stamup<span style={{ color: COLORS.yellow }}>.</span>
            </div>

            <div
              style={{
                fontFamily: FONTS.body,
                fontSize: 34,
                fontWeight: 500,
                color: "rgba(248,247,242,0.72)",
                opacity: taglineSpring,
                translate: `0px ${(1 - taglineSpring) * 18}px`,
              }}
            >
              Chaque tampon fait grandir votre commerce.
            </div>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
