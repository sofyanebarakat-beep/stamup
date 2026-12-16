import React from "react";
import {
  AbsoluteFill,
  Easing,
  Img,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { COLORS, FONTS } from "../brand/tokens";
import { EditorialHeader, StamupFullLogo } from "../brand/StamupLogo";

export const Scene05WebsiteReveal: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const headerOpacity = interpolate(frame, [0, 24], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Desktop browser entrance
  const desktopSpring = spring({
    frame: Math.max(0, frame - 12),
    fps,
    config: { damping: 18, stiffness: 115 },
  });

  // Smooth inner scroll of the Stamup desktop page
  const pageScrollY = interpolate(frame, [70, 245], [0, -295], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });

  // Mobile iPhone entrance (overlapping lower right)
  const mobileSpring = spring({
    frame: Math.max(0, frame - 64),
    fps,
    config: { damping: 17, stiffness: 120 },
  });

  // Gentle floating parallax on mobile
  const mobileFloat = interpolate(frame, [90, 310], [0, -18], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const captionOpacity = interpolate(frame, [32, 70], [0, 1], {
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
        index="05"
        title="WEB EXPERIENCE"
        opacity={headerOpacity}
      />

      {/* Editorial Title */}
      <div
        style={{
          position: "absolute",
          top: 192,
          left: 80,
          right: 80,
          opacity: captionOpacity,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-end",
        }}
      >
        <div
          style={{
            fontFamily: FONTS.heading,
            fontSize: 58,
            fontWeight: 700,
            lineHeight: 1.06,
            letterSpacing: "-0.03em",
            color: COLORS.black,
          }}
        >
          Responsive across
          <br />
          desktop &amp; mobile.
        </div>
        <div
          style={{
            fontFamily: FONTS.body,
            fontSize: 22,
            fontWeight: 600,
            color: COLORS.black,
            backgroundColor: COLORS.yellow,
            padding: "10px 22px",
            borderRadius: 999,
          }}
        >
          stamup.app
        </div>
      </div>

      {/* Desktop Browser Frame */}
      <div
        style={{
          position: "absolute",
          top: 380,
          left: 80,
          width: 920,
          height: 670,
          borderRadius: 28,
          backgroundColor: COLORS.white,
          border: `1.5px solid ${COLORS.lightBorder}`,
          boxShadow: "0 36px 90px rgba(23,23,23,0.12)",
          overflow: "hidden",
          opacity: desktopSpring,
          translate: `0px ${(1 - desktopSpring) * 60}px`,
          scale: String(0.94 + 0.06 * desktopSpring),
        }}
      >
        {/* Browser Chrome */}
        <div
          style={{
            height: 54,
            backgroundColor: "#F2F1EC",
            borderBottom: `1px solid ${COLORS.lightBorder}`,
            padding: "0 24px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            position: "relative",
            zIndex: 10,
          }}
        >
          <div style={{ display: "flex", gap: 9 }}>
            {["#E2DED6", "#E2DED6", "#E2DED6"].map((c, i) => (
              <div
                key={i}
                style={{
                  width: 13,
                  height: 13,
                  borderRadius: 999,
                  backgroundColor: c,
                }}
              />
            ))}
          </div>
          <div
            style={{
              backgroundColor: COLORS.white,
              borderRadius: 999,
              padding: "6px 28px",
              fontFamily: FONTS.body,
              fontSize: 17,
              fontWeight: 500,
              color: COLORS.stone,
              border: `1px solid ${COLORS.lightBorder}`,
            }}
          >
            https://stamup.app
          </div>
          <div style={{ width: 54 }} />
        </div>

        {/* Scrolling Stamup Webpage Content */}
        <div
          style={{
            position: "relative",
            padding: "28px 42px",
            translate: `0px ${pageScrollY}px`,
          }}
        >
          {/* Authentic Stamup Navbar */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 34,
            }}
          >
            <StamupFullLogo fill={COLORS.black} width={150} />
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 28,
                fontFamily: FONTS.body,
                fontSize: 17,
                fontWeight: 500,
                color: COLORS.stone,
              }}
            >
              <span>How it works</span>
              <span>Pricing</span>
              <span
                style={{
                  backgroundColor: COLORS.black,
                  color: COLORS.white,
                  padding: "10px 20px",
                  borderRadius: 999,
                  fontWeight: 600,
                }}
              >
                Get started
              </span>
            </div>
          </div>

          {/* Authentic Stamup Hero Block */}
          <div style={{ textAlign: "center", marginBottom: 28 }}>
            <div
              style={{
                fontFamily: FONTS.heading,
                fontSize: 44,
                fontWeight: 700,
                lineHeight: 1.08,
                letterSpacing: "-0.03em",
                color: COLORS.black,
                marginBottom: 14,
              }}
            >
              Your free digital loyalty card
            </div>
            <div
              style={{
                fontFamily: FONTS.body,
                fontSize: 19,
                color: COLORS.stone,
                maxWidth: 620,
                margin: "0 auto 22px",
                lineHeight: 1.4,
              }}
            >
              Customers scan a QR code — no app to download. You choose the
              reward, we configure everything for your shop.
            </div>
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 10,
                backgroundColor: COLORS.yellow,
                color: COLORS.black,
                fontFamily: FONTS.heading,
                fontSize: 18,
                fontWeight: 700,
                padding: "12px 26px",
                borderRadius: 999,
              }}
            >
              <span>Start for free</span>
              <span>→</span>
            </div>
          </div>

          {/* Actual Stamup Website Hero Visual */}
          <div
            style={{
              width: "100%",
              height: 330,
              borderRadius: 22,
              overflow: "hidden",
              border: `1px solid ${COLORS.lightBorder}`,
              marginBottom: 24,
            }}
          >
            <Img
              src={staticFile("website/hero-en.webp")}
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
              }}
            />
          </div>

          {/* Second Section: Merchant Dashboard Preview */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: 18,
            }}
          >
            <div
              style={{
                backgroundColor: COLORS.warmWhite,
                borderRadius: 20,
                padding: 24,
                border: `1px solid ${COLORS.lightBorder}`,
              }}
            >
              <div
                style={{
                  fontFamily: FONTS.heading,
                  fontSize: 22,
                  fontWeight: 700,
                  color: COLORS.black,
                  marginBottom: 8,
                }}
              >
                Loyalty Dashboard
              </div>
              <div
                style={{
                  fontFamily: FONTS.body,
                  fontSize: 16,
                  color: COLORS.stone,
                  lineHeight: 1.45,
                }}
              >
                Track members, visits, and redeemed rewards in one clean space.
              </div>
            </div>
            <div
              style={{
                height: 150,
                borderRadius: 20,
                overflow: "hidden",
                border: `1px solid ${COLORS.lightBorder}`,
                backgroundColor: COLORS.white,
              }}
            >
              <Img
                src={staticFile("website/gestion-en.webp")}
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                  objectPosition: "right top",
                }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Left Editorial Specs alongside Mobile Mockup */}
      <div
        style={{
          position: "absolute",
          bottom: 150,
          left: 80,
          width: 430,
          opacity: mobileSpring,
          translate: `0px ${(1 - mobileSpring) * 32}px`,
        }}
      >
        <div
          style={{
            fontFamily: FONTS.body,
            fontSize: 19,
            fontWeight: 600,
            letterSpacing: "0.12em",
            color: COLORS.gold,
            marginBottom: 14,
          }}
        >
          MOBILE-FIRST LOYALTY
        </div>
        <div
          style={{
            fontFamily: FONTS.heading,
            fontSize: 40,
            fontWeight: 700,
            lineHeight: 1.12,
            letterSpacing: "-0.025em",
            color: COLORS.black,
            marginBottom: 20,
          }}
        >
          Instant browser access. Zero friction.
        </div>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 12,
            fontFamily: FONTS.body,
            fontSize: 21,
            color: COLORS.stone,
          }}
        >
          <div>• Native-feel web card</div>
          <div>• Permanent shop QR &amp; NFC</div>
          <div>• Real-time merchant sync</div>
        </div>
      </div>

      {/* Overlapping Mobile iPhone Frame */}
      <div
        style={{
          position: "absolute",
          bottom: 118,
          right: 84,
          width: 416,
          height: 820,
          borderRadius: 56,
          backgroundColor: COLORS.black,
          padding: 14,
          boxShadow: "0 40px 100px rgba(23,23,23,0.34)",
          opacity: mobileSpring,
          translate: `0px ${(1 - mobileSpring) * 90 + mobileFloat}px`,
          scale: String(0.92 + 0.08 * mobileSpring),
          zIndex: 15,
        }}
      >
        {/* Dynamic Island */}
        <div
          style={{
            position: "absolute",
            top: 26,
            left: "50%",
            translate: "-50% 0",
            width: 112,
            height: 28,
            borderRadius: 999,
            backgroundColor: COLORS.black,
            zIndex: 20,
          }}
        />
        <div
          style={{
            width: "100%",
            height: "100%",
            borderRadius: 44,
            overflow: "hidden",
            backgroundColor: COLORS.warmWhite,
          }}
        >
          <Img
            src={staticFile("website/02-loyalty-card.png")}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              objectPosition: "left top",
            }}
          />
        </div>
      </div>
    </AbsoluteFill>
  );
};
