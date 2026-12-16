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

const PETAL_OFFSETS = [
  { x: -135, y: -110, rot: -24 },
  { x: 135, y: -110, rot: 24 },
  { x: -120, y: 115, rot: 20 },
  { x: 120, y: 115, rot: -20 },
];

const KEYWORDS = ["Connecter.", "Tamponner.", "Fleurir.", "Grandir."];

export const Scene02LogoReveal: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Phase 1: 4 petals spring into the exact butterfly geometry
  const petalSprings = STAMUP_PETALS.map((_, i) =>
    spring({
      frame: Math.max(0, frame - (12 + i * 11)),
      fps,
      config: { damping: 16, stiffness: 130, mass: 0.9 },
    })
  );

  // Bloom ripples
  const ripple1Progress = interpolate(frame, [76, 136], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });
  const ripple2Progress = interpolate(frame, [88, 152], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });

  // Phase 2: Lockup shift
  const lockupShift = spring({
    frame: Math.max(0, frame - 122),
    fps,
    config: { damping: 20, stiffness: 110 },
  });

  const logoContainerScale = interpolate(lockupShift, [0, 1], [1.45, 1.0]);
  const butterflyOffsetX = interpolate(lockupShift, [0, 1], [155, 0]);

  // Wordmark reveal via clip-path
  const wordmarkReveal = spring({
    frame: Math.max(0, frame - 142),
    fps,
    config: { damping: 22, stiffness: 120 },
  });

  // Subtle butterfly flutter accent
  const flutterAngle = interpolate(
    frame,
    [172, 184, 198, 212],
    [0, -4.5, 2.5, 0],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.inOut(Easing.ease),
    }
  );

  return (
    <AbsoluteFill
      style={{
        backgroundColor: COLORS.warmWhite,
        overflow: "hidden",
      }}
    >
      {/* Subtle warm radial ambient glow */}
      <div
        style={{
          position: "absolute",
          top: "48%",
          left: "50%",
          width: 980,
          height: 980,
          translate: "-50% -50%",
          borderRadius: "50%",
          background:
            "radial-gradient(circle, rgba(241,202,75,0.22) 0%, rgba(255,248,223,0.12) 45%, rgba(248,247,242,0) 70%)",
          opacity: interpolate(frame, [40, 120], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      />

      {/* Centered Logo Stage */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <div
          style={{
            width: 840,
            height: 215,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            scale: String(logoContainerScale),
          }}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 470 120"
            width="840"
            height="214.47"
            style={{ overflow: "visible" }}
          >
            <defs>
              <clipPath id="wordmark-reveal-clip">
                <rect
                  x="160"
                  y="0"
                  width={320 * wordmarkReveal}
                  height="120"
                />
              </clipPath>
            </defs>

            <g transform={`translate(${butterflyOffsetX}, 0)`}>
              <circle
                cx="80"
                cy="60"
                r={18 + 82 * ripple1Progress}
                fill="none"
                stroke={COLORS.yellow}
                strokeWidth="2.2"
                opacity={(1 - ripple1Progress) * 0.85}
              />
              <circle
                cx="80"
                cy="60"
                r={18 + 108 * ripple2Progress}
                fill="none"
                stroke={COLORS.gold}
                strokeWidth="1.4"
                opacity={(1 - ripple2Progress) * 0.55}
              />

              {/* 4 Individual Exact Petals */}
              {STAMUP_PETALS.map((petal, idx) => {
                const s = petalSprings[idx];
                const off = PETAL_OFFSETS[idx];
                const dx = interpolate(s, [0, 1], [off.x, 0]);
                const dy = interpolate(s, [0, 1], [off.y, 0]);
                const rot =
                  interpolate(s, [0, 1], [off.rot, 0]) +
                  (idx % 2 === 0 ? flutterAngle : -flutterAngle);
                const petalScale = interpolate(s, [0, 1], [0.55, 1]);
                const petalOpacity = interpolate(s, [0, 0.35], [0, 1], {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                });

                return (
                  <g
                    key={petal.id}
                    opacity={petalOpacity}
                    transform={`translate(${dx}, ${dy})`}
                  >
                    <path
                      d={petal.d}
                      fill={COLORS.yellow}
                      style={{
                        transformOrigin: petal.origin,
                        transform: `rotate(${rot}deg) scale(${petalScale})`,
                      }}
                    />
                  </g>
                );
              })}
            </g>

            {/* Exact Original Wordmark */}
            <g clipPath="url(#wordmark-reveal-clip)">
              <text
                x="165"
                y="82"
                fontFamily={FONTS.wordmark}
                fontSize="76"
                fontWeight="700"
                fill={COLORS.black}
                transform={`translate(${(1 - wordmarkReveal) * -18}, 0)`}
              >
                stamup.
              </text>
            </g>
          </svg>
        </div>

        {/* Kinetic French 4-pillar cadence */}
        <div
          style={{
            marginTop: 76,
            display: "flex",
            gap: 24,
            alignItems: "center",
          }}
        >
          {KEYWORDS.map((word, idx) => {
            const wSpring = spring({
              frame: Math.max(0, frame - (168 + idx * 14)),
              fps,
              config: { damping: 18, stiffness: 150 },
            });
            return (
              <React.Fragment key={word}>
                <span
                  style={{
                    fontFamily: FONTS.heading,
                    fontSize: 33,
                    fontWeight: 700,
                    letterSpacing: "-0.02em",
                    color: idx === 2 ? COLORS.gold : COLORS.black,
                    opacity: wSpring,
                    translate: `0px ${(1 - wSpring) * 20}px`,
                  }}
                >
                  {word}
                </span>
                {idx < KEYWORDS.length - 1 && (
                  <span
                    style={{
                      width: 6,
                      height: 6,
                      borderRadius: 999,
                      backgroundColor: COLORS.yellow,
                      opacity: wSpring,
                    }}
                  />
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};
