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
import { StamupButterfly, StamupFullLogo } from "../brand/StamupLogo";

export const Scene07PhysicalBrand: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const titleSpring = spring({
    frame: Math.max(0, frame - 6),
    fps,
    config: { damping: 18, stiffness: 120 },
  });

  const nfcSpring = spring({
    frame: Math.max(0, frame - 14),
    fps,
    config: { damping: 17, stiffness: 120 },
  });

  const a6Spring = spring({
    frame: Math.max(0, frame - 40),
    fps,
    config: { damping: 17, stiffness: 120 },
  });

  const bottomSpring = spring({
    frame: Math.max(0, frame - 68),
    fps,
    config: { damping: 17, stiffness: 115 },
  });

  // Continuous NFC pulse rings around the supplied Stamup NFC stamp
  const nfcCycle1 = (frame % 90) / 90;
  const nfcCycle2 = ((frame + 45) % 90) / 90;

  // Subtle foil sheen sweep across the packaging box
  const sheenX = interpolate(frame, [60, 195], [-140, 460], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: COLORS.black,
        overflow: "hidden",
      }}
    >
      {/* Warm gallery studio spotlight */}
      <div
        style={{
          position: "absolute",
          top: "36%",
          left: "50%",
          width: 1050,
          height: 1050,
          translate: "-50% -50%",
          borderRadius: "50%",
          background:
            "radial-gradient(circle, rgba(241,202,75,0.12) 0%, rgba(241,202,75,0.03) 45%, rgba(23,23,23,0) 70%)",
        }}
      />

      {/* Editorial Heading */}
      <div
        style={{
          position: "absolute",
          top: 110,
          left: 80,
          right: 80,
          opacity: titleSpring,
          translate: `0px ${(1 - titleSpring) * 24}px`,
        }}
      >
        <div
          style={{
            fontFamily: FONTS.heading,
            fontSize: 60,
            fontWeight: 700,
            lineHeight: 1.06,
            letterSpacing: "-0.03em",
            color: COLORS.warmWhite,
          }}
        >
          Supports physiques &amp;
          <br />
          <span style={{ color: COLORS.yellow }}>matériel en boutique.</span>
        </div>
      </div>

      {/* Studio Showcase Bento Grid */}
      <div
        style={{
          position: "absolute",
          top: 312,
          left: 80,
          right: 80,
          bottom: 98,
          display: "flex",
          flexDirection: "column",
          gap: 26,
        }}
      >
        {/* Top Row: Supplied Physical NFC Stamp + Chevalet A6 de comptoir */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 26,
            height: 760,
          }}
        >
          {/* 1. SUPPLIED PHYSICAL NFC STAMP PRODUCT */}
          <div
            style={{
              backgroundColor: COLORS.white,
              borderRadius: 36,
              padding: 32,
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              position: "relative",
              overflow: "hidden",
              opacity: nfcSpring,
              translate: `0px ${(1 - nfcSpring) * 44}px`,
              scale: String(0.92 + 0.08 * nfcSpring),
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                position: "relative",
                zIndex: 5,
              }}
            >
              <span
                style={{
                  fontFamily: FONTS.body,
                  fontSize: 17,
                  fontWeight: 700,
                  letterSpacing: "0.1em",
                  color: COLORS.gold,
                }}
              >
                TAMPON NFC
              </span>
              <span
                style={{
                  fontFamily: FONTS.body,
                  fontSize: 16,
                  fontWeight: 600,
                  color: COLORS.stone,
                }}
              >
                SANS CONTACT
              </span>
            </div>

            {/* Supplied Product Photo with Subtle NFC Signal Rings */}
            <div
              style={{
                position: "relative",
                flex: 1,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              {[nfcCycle1, nfcCycle2].map((c, idx) => (
                <div
                  key={idx}
                  style={{
                    position: "absolute",
                    width: 240,
                    height: 240,
                    borderRadius: "50%",
                    border: `2.5px solid ${COLORS.yellow}`,
                    scale: String(0.9 + 0.7 * c),
                    opacity: (1 - c) * 0.65,
                  }}
                />
              ))}

              <Img
                src={staticFile("product/nfc-stamp.jpg")}
                style={{
                  width: 390,
                  height: 390,
                  objectFit: "contain",
                  position: "relative",
                  zIndex: 2,
                }}
              />
            </div>

            <div style={{ position: "relative", zIndex: 5 }}>
              <div
                style={{
                  fontFamily: FONTS.heading,
                  fontSize: 30,
                  fontWeight: 700,
                  color: COLORS.black,
                }}
              >
                Tampon NFC Stamup
              </div>
              <div
                style={{
                  fontFamily: FONTS.body,
                  fontSize: 19,
                  color: COLORS.stone,
                  marginTop: 4,
                }}
              >
                Validation instantanée en caisse
              </div>
            </div>
          </div>

          {/* 2. CHEVALET DE COMPTOIR A6 */}
          <div
            style={{
              backgroundColor: COLORS.darkSurface,
              border: `1.5px solid ${COLORS.darkBorder}`,
              borderRadius: 36,
              padding: 32,
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              position: "relative",
              overflow: "hidden",
              opacity: a6Spring,
              translate: `0px ${(1 - a6Spring) * 44}px`,
              scale: String(0.92 + 0.08 * a6Spring),
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <span
                style={{
                  fontFamily: FONTS.body,
                  fontSize: 17,
                  fontWeight: 700,
                  letterSpacing: "0.1em",
                  color: COLORS.yellow,
                }}
              >
                COMPTOIR A6
              </span>
              <span
                style={{
                  fontFamily: FONTS.body,
                  fontSize: 16,
                  color: "rgba(248,247,242,0.55)",
                }}
              >
                105 × 148 MM
              </span>
            </div>

            {/* Bespoke Studio Mockup of A6 Countertop Stand */}
            <div
              style={{
                flex: 1,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              {/* A6 Portrait Acrylic/Matte Card */}
              <div
                style={{
                  width: 300,
                  height: 424,
                  borderRadius: 22,
                  backgroundColor: COLORS.yellow,
                  padding: "26px 24px 22px",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "space-between",
                  boxShadow:
                    "0 30px 64px rgba(0,0,0,0.55), inset 0 0 0 2px rgba(255,255,255,0.35)",
                }}
              >
                <StamupFullLogo fill={COLORS.black} width={155} />

                <div
                  style={{
                    fontFamily: FONTS.heading,
                    fontSize: 22,
                    fontWeight: 800,
                    color: COLORS.black,
                    textAlign: "center",
                    lineHeight: 1.15,
                  }}
                >
                  Votre carte de fidélité
                  <br />
                  en 1 scan
                </div>

                {/* Crisp QR Frame inside A6 Stand */}
                <div
                  style={{
                    width: 176,
                    height: 176,
                    borderRadius: 20,
                    backgroundColor: COLORS.white,
                    padding: 16,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    boxShadow: "0 10px 24px rgba(23,23,23,0.12)",
                  }}
                >
                  <svg width="140" height="140" viewBox="0 0 28 28" fill={COLORS.black}>
                    <rect x="1" y="1" width="7" height="7" rx="1.2" fill="none" stroke={COLORS.black} strokeWidth="1.8" />
                    <rect x="3.2" y="3.2" width="2.6" height="2.6" rx="0.4" />
                    <rect x="20" y="1" width="7" height="7" rx="1.2" fill="none" stroke={COLORS.black} strokeWidth="1.8" />
                    <rect x="22.2" y="3.2" width="2.6" height="2.6" rx="0.4" />
                    <rect x="1" y="20" width="7" height="7" rx="1.2" fill="none" stroke={COLORS.black} strokeWidth="1.8" />
                    <rect x="3.2" y="22.2" width="2.6" height="2.6" rx="0.4" />
                    <rect x="11" y="2" width="2.5" height="2.5" />
                    <rect x="15" y="2" width="2.5" height="2.5" />
                    <rect x="11" y="6" width="2.5" height="2.5" />
                    <rect x="14" y="9" width="3" height="3" />
                    <rect x="2" y="11" width="2.5" height="2.5" />
                    <rect x="6" y="11" width="2.5" height="2.5" />
                    <rect x="10" y="12" width="2.5" height="2.5" />
                    <rect x="18" y="11" width="2.5" height="2.5" />
                    <rect x="23" y="11" width="3" height="3" />
                    <rect x="3" y="15" width="3" height="2.5" />
                    <rect x="11" y="16" width="2.5" height="2.5" />
                    <rect x="16" y="16" width="3" height="3" />
                    <rect x="22" y="16" width="2.5" height="2.5" />
                    <rect x="11" y="21" width="2.5" height="2.5" />
                    <rect x="15" y="22" width="3" height="3" />
                    <rect x="20" y="21" width="2.5" height="2.5" />
                    <rect x="24" y="23" width="2.5" height="2.5" />
                  </svg>
                </div>

                <div
                  style={{
                    fontFamily: FONTS.body,
                    fontSize: 14,
                    fontWeight: 700,
                    color: COLORS.black,
                    letterSpacing: "0.06em",
                  }}
                >
                  SANS APPLICATION · STAMUP.APP
                </div>
              </div>

              {/* Wooden/Matte Counter Stand Base */}
              <div
                style={{
                  width: 240,
                  height: 20,
                  borderRadius: "6px 6px 12px 12px",
                  background: "linear-gradient(180deg, #333330 0%, #141413 100%)",
                  marginTop: -4,
                  boxShadow: "0 14px 28px rgba(0,0,0,0.65)",
                }}
              />
            </div>

            <div>
              <div
                style={{
                  fontFamily: FONTS.heading,
                  fontSize: 30,
                  fontWeight: 700,
                  color: COLORS.warmWhite,
                }}
              >
                Chevalet A6 de comptoir
              </div>
              <div
                style={{
                  fontFamily: FONTS.body,
                  fontSize: 19,
                  color: "rgba(248,247,242,0.62)",
                  marginTop: 4,
                }}
              >
                Prêt à poser près de la caisse
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Row: Coffret Packaging + Stickers Vitrine & Caisse */}
        <div
          style={{
            flex: 1,
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 26,
            opacity: bottomSpring,
            translate: `0px ${(1 - bottomSpring) * 44}px`,
            scale: String(0.94 + 0.06 * bottomSpring),
          }}
        >
          {/* 3. COFFRET & PACKAGING */}
          <div
            style={{
              backgroundColor: COLORS.warmWhite,
              borderRadius: 36,
              padding: 32,
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              position: "relative",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                fontFamily: FONTS.body,
                fontSize: 17,
                fontWeight: 700,
                letterSpacing: "0.1em",
                color: COLORS.gold,
              }}
            >
              PACKAGING
            </div>

            {/* Sleek Black & Yellow Sleeve Box */}
            <div
              style={{
                flex: 1,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <div
                style={{
                  position: "relative",
                  width: 340,
                  height: 230,
                  borderRadius: 22,
                  background: "linear-gradient(155deg, #1E1E1C 0%, #111110 100%)",
                  boxShadow: "14px 20px 44px rgba(23,23,23,0.3), -4px -4px 0px #F1CA4B",
                  overflow: "hidden",
                  padding: "28px 26px",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                }}
              >
                <div
                  style={{
                    position: "absolute",
                    top: -40,
                    bottom: -40,
                    left: sheenX,
                    width: 80,
                    background:
                      "linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(241,202,75,0.18) 50%, rgba(255,255,255,0) 100%)",
                    rotate: "18deg",
                  }}
                />
                <StamupFullLogo fill={COLORS.yellow} width={190} />
                <div
                  style={{
                    backgroundColor: COLORS.yellow,
                    borderRadius: 10,
                    padding: "10px 14px",
                    display: "flex",
                    justifyContent: "space-between",
                    fontFamily: FONTS.heading,
                    fontSize: 14,
                    fontWeight: 700,
                    color: COLORS.black,
                  }}
                >
                  <span>KIT COMMERÇANT</span>
                  <span>stamup.app</span>
                </div>
              </div>
            </div>

            <div>
              <div
                style={{
                  fontFamily: FONTS.heading,
                  fontSize: 28,
                  fontWeight: 700,
                  color: COLORS.black,
                }}
              >
                Coffret de bienvenue
              </div>
              <div
                style={{
                  fontFamily: FONTS.body,
                  fontSize: 18,
                  color: COLORS.stone,
                  marginTop: 4,
                }}
              >
                Finition noire mate &amp; dorure jaune
              </div>
            </div>
          </div>

          {/* 4. STICKERS VITRINE & CAISSE */}
          <div
            style={{
              backgroundColor: COLORS.yellow,
              borderRadius: 36,
              padding: 32,
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              position: "relative",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                fontFamily: FONTS.body,
                fontSize: 17,
                fontWeight: 700,
                letterSpacing: "0.1em",
                color: COLORS.black,
              }}
            >
              STICKERS VITRINE &amp; CAISSE
            </div>

            {/* Die-cut Round & Pill Stickers Showcase */}
            <div
              style={{
                flex: 1,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                position: "relative",
              }}
            >
              {/* Die-cut Circular Sticker */}
              <div
                style={{
                  width: 196,
                  height: 196,
                  borderRadius: "50%",
                  backgroundColor: COLORS.black,
                  border: `7px solid ${COLORS.white}`,
                  boxShadow: "0 20px 44px rgba(23,23,23,0.26)",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 8,
                  rotate: "-6deg",
                  translate: "-46px -8px",
                }}
              >
                <StamupButterfly fill={COLORS.yellow} width={78} height={58} />
                <span
                  style={{
                    fontFamily: FONTS.heading,
                    fontSize: 16,
                    fontWeight: 800,
                    color: COLORS.white,
                    letterSpacing: "0.04em",
                  }}
                >
                  FIDÉLITÉ ICI
                </span>
              </div>

              {/* Die-cut Pill Sticker overlapping */}
              <div
                style={{
                  position: "absolute",
                  right: 10,
                  bottom: 36,
                  backgroundColor: COLORS.white,
                  borderRadius: 999,
                  padding: "16px 24px",
                  boxShadow: "0 18px 40px rgba(23,23,23,0.22)",
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  rotate: "5deg",
                }}
              >
                <StamupButterfly fill={COLORS.yellow} width={36} height={27} />
                <span
                  style={{
                    fontFamily: FONTS.heading,
                    fontSize: 19,
                    fontWeight: 800,
                    color: COLORS.black,
                  }}
                >
                  stamup.app
                </span>
              </div>
            </div>

            <div>
              <div
                style={{
                  fontFamily: FONTS.heading,
                  fontSize: 28,
                  fontWeight: 700,
                  color: COLORS.black,
                }}
              >
                Stickers adhésifs
              </div>
              <div
                style={{
                  fontFamily: FONTS.body,
                  fontSize: 18,
                  fontWeight: 500,
                  color: "rgba(23,23,23,0.74)",
                  marginTop: 4,
                }}
              >
                Découpe ronde &amp; signalétique vitrine
              </div>
            </div>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
