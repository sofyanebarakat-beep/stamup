import React from "react";
import {
  AbsoluteFill,
  Easing,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import {
  COLORS,
  FONTS,
} from "../brand/tokens";
import { EditorialHeader, STAMUP_PETALS } from "../brand/StamupLogo";

export const Scene01Construction: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Header & subtle blueprint grid fade-in
  const gridOpacity = interpolate(frame, [0, 35], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });

  // Axes draw (frames 10 -> 65)
  const axisProgress = interpolate(frame, [10, 65], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });

  // Construction circles draw (frames 30 -> 105)
  const circleProgress = interpolate(frame, [30, 105], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });

  // Diagonal tangents draw (frames 55 -> 115)
  const diagProgress = interpolate(frame, [55, 115], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });

  // Center origin pulse
  const originScale = spring({
    frame: Math.max(0, frame - 8),
    fps,
    config: { damping: 14, stiffness: 180 },
  });

  // Petals SVG path stroke draw (staggered)
  const petalDraws = STAMUP_PETALS.map((_, i) =>
    interpolate(frame, [85 + i * 16, 165 + i * 16], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.bezier(0.16, 1, 0.3, 1),
    })
  );

  // Subtle fill wash inside the constructed petals near end of scene
  const petalFillOpacity = interpolate(frame, [185, 245], [0, 0.16], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });

  // Editorial bottom copy reveal
  const textOpacity = interpolate(frame, [105, 145], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });
  const textY = interpolate(frame, [105, 155], [36, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });

  // Spec badges reveal
  const specOpacity = interpolate(frame, [145, 185], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Subtle camera push-in on the construction blueprint
  const stageScale = interpolate(frame, [0, 270], [0.96, 1.03], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.25, 0.1, 0.25, 1),
  });

  const mainCircleCirc = 2 * Math.PI * 66;
  const innerCircleCirc = 2 * Math.PI * 34;
  const petalGuideCirc = 2 * Math.PI * 28;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: COLORS.black,
        overflow: "hidden",
      }}
    >
      {/* Subtle architectural dot/line grid */}
      <svg
        width="1080"
        height="1920"
        style={{
          position: "absolute",
          inset: 0,
          opacity: gridOpacity * 0.22,
        }}
      >
        <defs>
          <pattern
            id="stamup-grid-01"
            width="90"
            height="90"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M 90 0 L 0 0 0 90"
              fill="none"
              stroke="rgba(248,247,242,0.16)"
              strokeWidth="1"
            />
          </pattern>
        </defs>
        <rect width="1080" height="1920" fill="url(#stamup-grid-01)" />
      </svg>

      {/* Subtle radial spotlight behind the mark */}
      <div
        style={{
          position: "absolute",
          top: "44%",
          left: "50%",
          width: 920,
          height: 920,
          translate: "-50% -50%",
          borderRadius: "50%",
          background:
            "radial-gradient(circle, rgba(241,202,75,0.09) 0%, rgba(241,202,75,0.02) 45%, rgba(23,23,23,0) 70%)",
          opacity: gridOpacity,
        }}
      />

      <EditorialHeader
        index="01"
        title="GEOMETRIC CONSTRUCTION"
        dark
        opacity={gridOpacity}
      />

      {/* Central Construction Blueprint Stage */}
      <div
        style={{
          position: "absolute",
          top: 390,
          left: 0,
          right: 0,
          height: 760,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          scale: String(stageScale),
        }}
      >
        <svg
          width="860"
          height="645"
          viewBox="-40 -30 240 180"
          style={{ overflow: "visible" }}
        >
          {/* Outer bounding frame (0, 0, 160, 120) */}
          <rect
            x="0"
            y="0"
            width="160"
            height="120"
            fill="none"
            stroke="rgba(248,247,242,0.18)"
            strokeWidth="0.6"
            strokeDasharray="3 3"
            opacity={axisProgress}
          />

          {/* Horizontal & Vertical primary symmetry axes */}
          <line
            x1={80 - 115 * axisProgress}
            y1="60.5"
            x2={80 + 115 * axisProgress}
            y2="60.5"
            stroke="rgba(248,247,242,0.34)"
            strokeWidth="0.7"
          />
          <line
            x1="80"
            y1={60.5 - 88 * axisProgress}
            x2="80"
            y2={60.5 + 88 * axisProgress}
            stroke="rgba(248,247,242,0.34)"
            strokeWidth="0.7"
          />

          {/* Gap reference hairlines (x=76, x=84, y=57, y=64) */}
          <g opacity={diagProgress * 0.55}>
            <line
              x1="76"
              y1="-14"
              x2="76"
              y2="134"
              stroke={COLORS.yellow}
              strokeWidth="0.45"
              strokeDasharray="2 2"
            />
            <line
              x1="84"
              y1="-14"
              x2="84"
              y2="134"
              stroke={COLORS.yellow}
              strokeWidth="0.45"
              strokeDasharray="2 2"
            />
            <line
              x1="-14"
              y1="57"
              x2="174"
              y2="57"
              stroke={COLORS.yellow}
              strokeWidth="0.45"
              strokeDasharray="2 2"
            />
            <line
              x1="-14"
              y1="64"
              x2="174"
              y2="64"
              stroke={COLORS.yellow}
              strokeWidth="0.45"
              strokeDasharray="2 2"
            />
          </g>

          {/* Diagonal construction tangents */}
          <line
            x1={80 - 78 * diagProgress}
            y1={60.5 - 66 * diagProgress}
            x2={80 + 78 * diagProgress}
            y2={60.5 + 66 * diagProgress}
            stroke="rgba(248,247,242,0.22)"
            strokeWidth="0.6"
          />
          <line
            x1={80 + 78 * diagProgress}
            y1={60.5 - 66 * diagProgress}
            x2={80 - 78 * diagProgress}
            y2={60.5 + 66 * diagProgress}
            stroke="rgba(248,247,242,0.22)"
            strokeWidth="0.6"
          />

          {/* Main circumscribing & inner proportion circles */}
          <circle
            cx="80"
            cy="60.5"
            r="66"
            fill="none"
            stroke="rgba(248,247,242,0.26)"
            strokeWidth="0.7"
            strokeDasharray={mainCircleCirc}
            strokeDashoffset={mainCircleCirc * (1 - circleProgress)}
          />
          <circle
            cx="80"
            cy="60.5"
            r="34"
            fill="none"
            stroke="rgba(241,202,75,0.35)"
            strokeWidth="0.6"
            strokeDasharray={innerCircleCirc}
            strokeDashoffset={innerCircleCirc * (1 - circleProgress)}
          />

          {/* 4 petal curvature guide circles */}
          {[
            { cx: 48, cy: 33 },
            { cx: 112, cy: 33 },
            { cx: 52, cy: 84 },
            { cx: 108, cy: 84 },
          ].map((c, idx) => (
            <circle
              key={idx}
              cx={c.cx}
              cy={c.cy}
              r="28"
              fill="none"
              stroke="rgba(248,247,242,0.16)"
              strokeWidth="0.55"
              strokeDasharray={petalGuideCirc}
              strokeDashoffset={petalGuideCirc * (1 - circleProgress)}
            />
          ))}

          {/* Exact Stamup 4 Petals — Animated SVG Path Stroke Draw */}
          {STAMUP_PETALS.map((petal, idx) => {
            const p = petalDraws[idx];
            return (
              <g key={petal.id}>
                <path
                  d={petal.d}
                  fill={COLORS.yellow}
                  fillOpacity={petalFillOpacity}
                />
                <path
                  d={petal.d}
                  fill="none"
                  stroke={COLORS.yellow}
                  strokeWidth="1.9"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeDasharray={petal.approxLength}
                  strokeDashoffset={petal.approxLength * (1 - p)}
                />
              </g>
            );
          })}

          {/* Anchor vertex nodes */}
          {[
            [76, 57],
            [84, 57],
            [76, 64],
            [84, 64],
          ].map(([x, y], i) => (
            <circle
              key={i}
              cx={x}
              cy={y}
              r="1.6"
              fill={COLORS.warmWhite}
              opacity={diagProgress}
            />
          ))}

          {/* Center origin dot */}
          <circle
            cx="80"
            cy="60.5"
            r={3.2 * originScale}
            fill={COLORS.yellow}
          />

          {/* Micro blueprint coordinate callouts */}
          <g
            opacity={specOpacity}
            fontFamily={FONTS.body}
            fontSize="5.2"
            fill="rgba(248,247,242,0.6)"
            letterSpacing="0.8"
          >
            <text x="0" y="-6">
              0, 0
            </text>
            <text x="160" y="-6" textAnchor="end">
              160 × 120
            </text>
            <text x="80" y="136" textAnchor="middle" fill={COLORS.yellow}>
              AXIS SYMMETRY · 4 PETALS
            </text>
          </g>
        </svg>
      </div>

      {/* Editorial Narrative Block */}
      <div
        style={{
          position: "absolute",
          bottom: 155,
          left: 80,
          right: 80,
          opacity: textOpacity,
          translate: `0px ${textY}px`,
        }}
      >
        <div
          style={{
            fontFamily: FONTS.body,
            fontSize: 22,
            fontWeight: 500,
            letterSpacing: "0.14em",
            textTransform: "uppercase",
            color: COLORS.yellow,
            marginBottom: 20,
          }}
        >
          THE BUTTERFLY BLOOM MARK
        </div>
        <div
          style={{
            fontFamily: FONTS.heading,
            fontSize: 76,
            fontWeight: 700,
            lineHeight: 1.04,
            letterSpacing: "-0.03em",
            color: COLORS.warmWhite,
            marginBottom: 28,
          }}
        >
          Built on symmetry,
          <br />
          crafted for motion.
        </div>
        <div
          style={{
            display: "flex",
            gap: 20,
            opacity: specOpacity,
          }}
        >
          {["4 Modular Petals", "8u × 7u Core Gap", "Golden Curvature"].map(
            (tag) => (
              <div
                key={tag}
                style={{
                  fontFamily: FONTS.body,
                  fontSize: 21,
                  fontWeight: 500,
                  color: "rgba(248,247,242,0.72)",
                  padding: "12px 22px",
                  borderRadius: 999,
                  border: `1px solid ${COLORS.darkBorder}`,
                  backgroundColor: "rgba(255,255,255,0.03)",
                }}
              >
                {tag}
              </div>
            )
          )}
        </div>
      </div>
    </AbsoluteFill>
  );
};
