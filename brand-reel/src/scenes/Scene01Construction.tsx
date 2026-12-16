import React from "react";
import {
  AbsoluteFill,
  Easing,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { COLORS } from "../brand/tokens";
import { STAMUP_PETALS } from "../brand/StamupLogo";

export const Scene01Construction: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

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

  // Center origin dot spring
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
  const petalFillOpacity = interpolate(frame, [185, 245], [0, 0.22], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });

  // Gentle cinematic push-in on the blueprint
  const stageScale = interpolate(frame, [0, 270], [0.95, 1.05], {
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
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {/* Subtle architectural grid */}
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
          top: "50%",
          left: "50%",
          width: 980,
          height: 980,
          translate: "-50% -50%",
          borderRadius: "50%",
          background:
            "radial-gradient(circle, rgba(241,202,75,0.11) 0%, rgba(241,202,75,0.03) 45%, rgba(23,23,23,0) 70%)",
          opacity: gridOpacity,
        }}
      />

      {/* Pure Centered Construction Blueprint Stage (zero text) */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          scale: String(stageScale),
        }}
      >
        <svg
          width="940"
          height="705"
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

          {/* Gap reference hairlines */}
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
            stroke="rgba(241,202,75,0.38)"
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
            r={3.4 * originScale}
            fill={COLORS.yellow}
          />
        </svg>
      </div>
    </AbsoluteFill>
  );
};
