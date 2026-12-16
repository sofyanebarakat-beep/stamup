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
import { EditorialHeader, STAMUP_PETALS } from "../brand/StamupLogo";

const PETAL_OFFSETS = [
  { x: -135, y: -110, rot: -24 }, // top-left
  { x: 135, y: -110, rot: 24 }, // top-right
  { x: -120, y: 115, rot: 20 }, // bottom-left
  { x: 120, y: 115, rot: -20 }, // bottom-right
];

const KEYWORDS = ["Connect.", "Stamp.", "Bloom.", "Grow."];

export const Scene02LogoReveal: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const headerOpacity = interpolate(frame, [0, 28], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Phase 1: 4 petals spring into the exact butterfly geometry (frames 12 -> 105)
  const petalSprings = STAMUP_PETALS.map((_, i) =>
    spring({
      frame: Math.max(0, frame - (12 + i * 11)),
      fps,
      config: { damping: 16, stiffness: 130, mass: 0.9 },
    })
  );

  // Subtle bloom ripple when all 4 petals settle (frame 78 -> 145)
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

  // Phase 2: Lockup shift (butterfly moves from center to exact 0..160 slot inside 0..470 lockup)
  const lockupShift = spring({
    frame: Math.max(0, frame - 122),
    fps,
    config: { damping: 20, stiffness: 110 },
  });

  // Butterfly SVG scales from large hero icon down to exact lockup proportion
  const logoContainerScale = interpolate(lockupShift, [0, 1], [1.45, 1.0]);
  // In viewBox 0 0 470 120, butterfly center is x=80, full logo center is x=235 -> shift +155 SVG units
  const butterflyOffsetX = interpolate(lockupShift, [0, 1], [155, 0]);

  // Wordmark reveal via clip-path & gentle horizontal slide
  const wordmarkReveal = spring({
    frame: Math.max(0, frame - 142),
    fps,
    config: { damping: 22, stiffness: 120 },
  });

  // Subtle butterfly flutter accent at frame 175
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

  // Bottom kinetic keywords reveal
  const footerOpacity = interpolate(frame, [165, 200], [0, 1], {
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
      {/* Subtle warm radial ambient glow */}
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
            "radial-gradient(circle, rgba(241,202,75,0.20) 0%, rgba(255,248,223,0.12) 45%, rgba(248,247,242,0) 70%)",
          opacity: interpolate(frame, [40, 120], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      />

      <EditorialHeader
        index="02"
        title="SYMBOL TO LOCKUP"
        opacity={headerOpacity}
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
          paddingBottom: 80,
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

            {/* Ripple rings anchored to butterfly center */}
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

            {/* Exact Original Wordmark (untouched geometry & typography) */}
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

        {/* Kinetic 4-pillar cadence */}
        <div
          style={{
            marginTop: 72,
            display: "flex",
            gap: 28,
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
                    fontSize: 34,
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

      {/* Editorial Footer Note */}
      <div
        style={{
          position: "absolute",
          bottom: 110,
          left: 80,
          right: 80,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          paddingTop: 24,
          borderTop: `1px solid ${COLORS.lightBorder}`,
          opacity: footerOpacity,
          fontFamily: FONTS.body,
          fontSize: 22,
          color: COLORS.stone,
        }}
      >
        <span>PRIMARY HORIZONTAL LOCKUP</span>
        <span style={{ color: COLORS.black, fontWeight: 600 }}>
          RATIO 470 : 120
        </span>
      </div>
    </AbsoluteFill>
  );
};
