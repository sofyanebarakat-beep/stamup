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
import { EditorialHeader, StamupButterfly } from "../brand/StamupLogo";

// Visits 1..5 start already stamped; visits 6, 7, 8 animate in live!
const LIVE_STAMP_FRAMES: Record<number, number> = {
  6: 72,
  7: 132,
  8: 192,
};

export const Scene06LoyaltyCard: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const headerOpacity = interpolate(frame, [0, 24], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Hero card entrance
  const cardSpring = spring({
    frame: Math.max(0, frame - 10),
    fps,
    config: { damping: 18, stiffness: 115 },
  });

  // Compute live stamp count (5 -> 6 -> 7 -> 8)
  const stampedCount =
    frame >= LIVE_STAMP_FRAMES[8]
      ? 8
      : frame >= LIVE_STAMP_FRAMES[7]
        ? 7
        : frame >= LIVE_STAMP_FRAMES[6]
          ? 6
          : 5;

  // Smooth progress bar value (50% -> 60% -> 70% -> 80%)
  const progress6 = spring({
    frame: Math.max(0, frame - LIVE_STAMP_FRAMES[6]),
    fps,
    config: { damping: 20, stiffness: 120 },
  });
  const progress7 = spring({
    frame: Math.max(0, frame - LIVE_STAMP_FRAMES[7]),
    fps,
    config: { damping: 20, stiffness: 120 },
  });
  const progress8 = spring({
    frame: Math.max(0, frame - LIVE_STAMP_FRAMES[8]),
    fps,
    config: { damping: 20, stiffness: 120 },
  });

  const progressPercent = 50 + progress6 * 10 + progress7 * 10 + progress8 * 10;

  // Bottom reward pill entrance
  const pillSpring = spring({
    frame: Math.max(0, frame - 34),
    fps,
    config: { damping: 18, stiffness: 130 },
  });

  // Toast notification pops on stamp 8
  const toastSpring = spring({
    frame: Math.max(0, frame - (LIVE_STAMP_FRAMES[8] + 8)),
    fps,
    config: { damping: 16, stiffness: 150 },
  });

  const remaining = 10 - stampedCount;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: COLORS.warmWhite,
        overflow: "hidden",
      }}
    >
      {/* Subtle warm radial ambient light */}
      <div
        style={{
          position: "absolute",
          top: "50%",
          left: "50%",
          width: 1020,
          height: 1020,
          translate: "-50% -50%",
          borderRadius: "50%",
          background:
            "radial-gradient(circle, rgba(241,202,75,0.22) 0%, rgba(255,248,223,0.14) 48%, rgba(248,247,242,0) 72%)",
        }}
      />

      <EditorialHeader
        index="06"
        title="DIGITAL LOYALTY CARD"
        opacity={headerOpacity}
      />

      {/* Editorial Headline */}
      <div
        style={{
          position: "absolute",
          top: 196,
          left: 80,
          right: 80,
          opacity: cardSpring,
          translate: `0px ${(1 - cardSpring) * 24}px`,
        }}
      >
        <div
          style={{
            fontFamily: FONTS.heading,
            fontSize: 64,
            fontWeight: 700,
            lineHeight: 1.06,
            letterSpacing: "-0.03em",
            color: COLORS.black,
          }}
        >
          Every visit,
          <br />
          rewarded in real time.
        </div>
      </div>

      {/* Hero Digital Loyalty Card (faithful to card-preview.svg & 02-loyalty-card.png) */}
      <div
        style={{
          position: "absolute",
          top: 430,
          left: 80,
          right: 80,
          opacity: cardSpring,
          scale: String(0.92 + 0.08 * cardSpring),
          translate: `0px ${(1 - cardSpring) * 56}px`,
        }}
      >
        <div
          style={{
            backgroundColor: COLORS.yellow,
            borderRadius: 44,
            padding: "52px 48px 44px",
            boxShadow:
              "0 44px 100px rgba(23,23,23,0.14), 0 10px 28px rgba(199,157,24,0.22)",
          }}
        >
          {/* Merchant Badge Row */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 30,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
              <div
                style={{
                  width: 68,
                  height: 68,
                  borderRadius: 20,
                  backgroundColor: COLORS.stampGold,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <StamupButterfly fill={COLORS.black} width={44} height={33} />
              </div>
              <div>
                <div
                  style={{
                    fontFamily: FONTS.heading,
                    fontSize: 30,
                    fontWeight: 700,
                    color: COLORS.black,
                    lineHeight: 1.1,
                  }}
                >
                  Café des Arts
                </div>
                <div
                  style={{
                    fontFamily: FONTS.body,
                    fontSize: 20,
                    fontWeight: 500,
                    color: "rgba(23,23,23,0.68)",
                    marginTop: 4,
                  }}
                >
                  Member · Marie L.
                </div>
              </div>
            </div>

            <div
              style={{
                backgroundColor: "rgba(23,23,23,0.1)",
                borderRadius: 999,
                padding: "10px 20px",
                fontFamily: FONTS.body,
                fontSize: 19,
                fontWeight: 600,
                color: COLORS.black,
              }}
            >
              LOYALTY PASS
            </div>
          </div>

          {/* Card Title */}
          <div
            style={{
              fontFamily: FONTS.heading,
              fontSize: 46,
              fontWeight: 800,
              letterSpacing: "-0.025em",
              color: COLORS.black,
              marginBottom: 40,
            }}
          >
            Your loyalty is blooming.
          </div>

          {/* 10 Visit Indicators Grid (2 rows × 5) */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(5, 1fr)",
              gap: 24,
              marginBottom: 46,
            }}
          >
            {Array.from({ length: 10 }, (_, idx) => {
              const num = idx + 1;
              const isPreStamped = num <= 5;
              const triggerFrame = LIVE_STAMP_FRAMES[num];
              const isLiveStamped =
                triggerFrame !== undefined && frame >= triggerFrame;
              const isActive = isPreStamped || isLiveStamped;

              const popSpring =
                triggerFrame !== undefined
                  ? spring({
                      frame: Math.max(0, frame - triggerFrame),
                      fps,
                      config: { damping: 12, stiffness: 190 },
                    })
                  : 1;

              const rippleProgress =
                triggerFrame !== undefined
                  ? interpolate(
                      frame,
                      [triggerFrame, triggerFrame + 38],
                      [0, 1],
                      {
                        extrapolateLeft: "clamp",
                        extrapolateRight: "clamp",
                        easing: Easing.bezier(0.16, 1, 0.3, 1),
                      }
                    )
                  : 1;

              return (
                <div
                  key={num}
                  style={{
                    position: "relative",
                    width: "100%",
                    aspectRatio: "1 / 1",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  {/* Expanding ripple halo on newly stamped visits */}
                  {isLiveStamped && rippleProgress < 1 && (
                    <div
                      style={{
                        position: "absolute",
                        inset: -10,
                        borderRadius: "50%",
                        border: `3px solid ${COLORS.black}`,
                        scale: String(0.85 + 0.55 * rippleProgress),
                        opacity: (1 - rippleProgress) * 0.7,
                      }}
                    />
                  )}

                  {/* Base inactive circle */}
                  <div
                    style={{
                      position: "absolute",
                      inset: 0,
                      borderRadius: "50%",
                      backgroundColor: COLORS.stampGold,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontFamily: FONTS.heading,
                      fontSize: 32,
                      fontWeight: 700,
                      color: "rgba(23,23,23,0.7)",
                    }}
                  >
                    {num}
                  </div>

                  {/* Active stamped circle with official butterfly */}
                  {isActive && (
                    <div
                      style={{
                        position: "absolute",
                        inset: 0,
                        borderRadius: "50%",
                        backgroundColor: COLORS.black,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        scale: String(
                          isPreStamped ? 1 : interpolate(popSpring, [0, 1], [0.25, 1])
                        ),
                        opacity: isPreStamped ? 1 : Math.min(1, popSpring * 2),
                        boxShadow: "0 10px 24px rgba(23,23,23,0.22)",
                      }}
                    >
                      <StamupButterfly
                        fill={COLORS.yellow}
                        width={66}
                        height={50}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Live Stamp Counter & Progress Bar */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "baseline",
              marginBottom: 16,
            }}
          >
            <span
              style={{
                fontFamily: FONTS.heading,
                fontSize: 30,
                fontWeight: 700,
                color: COLORS.black,
              }}
            >
              {stampedCount} / 10 stamps collected
            </span>
            <span
              style={{
                fontFamily: FONTS.body,
                fontSize: 22,
                fontWeight: 600,
                color: "rgba(23,23,23,0.72)",
              }}
            >
              {Math.round(progressPercent)}%
            </span>
          </div>

          <div
            style={{
              width: "100%",
              height: 16,
              borderRadius: 999,
              backgroundColor: COLORS.stampGold,
              overflow: "hidden",
              marginBottom: 34,
            }}
          >
            <div
              style={{
                width: `${progressPercent}%`,
                height: "100%",
                borderRadius: 999,
                backgroundColor: COLORS.black,
              }}
            />
          </div>

          {/* Card Footer */}
          <div
            style={{
              paddingTop: 22,
              borderTop: "1.5px solid rgba(23,23,23,0.12)",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              fontFamily: FONTS.body,
              fontSize: 21,
              color: "rgba(23,23,23,0.72)",
            }}
          >
            <span>1 visit per day max.</span>
            <span>
              Powered by <strong style={{ color: COLORS.black }}>stamup.</strong>
            </span>
          </div>
        </div>

        {/* Reward Status Pill below card */}
        <div
          style={{
            marginTop: 28,
            backgroundColor: COLORS.black,
            borderRadius: 999,
            padding: "28px 40px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            opacity: pillSpring,
            translate: `0px ${(1 - pillSpring) * 32}px`,
            boxShadow: "0 20px 50px rgba(23,23,23,0.16)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
            <StamupButterfly fill={COLORS.yellow} width={44} height={33} />
            <span
              style={{
                fontFamily: FONTS.heading,
                fontSize: 28,
                fontWeight: 600,
                color: COLORS.warmWhite,
              }}
            >
              {remaining} more stamps until:{" "}
              <span style={{ color: COLORS.yellow }}>Free Coffee</span>
            </span>
          </div>
          <span
            style={{
              fontFamily: FONTS.body,
              fontSize: 20,
              fontWeight: 600,
              color: "rgba(248,247,242,0.55)",
            }}
          >
            LIVE
          </span>
        </div>

        {/* Live Stamp Confirmation Toast */}
        <div
          style={{
            marginTop: 26,
            display: "flex",
            justifyContent: "center",
            opacity: toastSpring,
            translate: `0px ${(1 - toastSpring) * 24}px`,
          }}
        >
          <div
            style={{
              backgroundColor: COLORS.white,
              border: `1.5px solid ${COLORS.lightBorder}`,
              borderRadius: 999,
              padding: "16px 32px",
              display: "inline-flex",
              alignItems: "center",
              gap: 14,
              boxShadow: "0 14px 34px rgba(23,23,23,0.08)",
            }}
          >
            <span
              style={{
                width: 14,
                height: 14,
                borderRadius: 999,
                backgroundColor: COLORS.yellow,
              }}
            />
            <span
              style={{
                fontFamily: FONTS.body,
                fontSize: 22,
                fontWeight: 600,
                color: COLORS.black,
              }}
            >
              +1 Visit validated via NFC Stamp
            </span>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
