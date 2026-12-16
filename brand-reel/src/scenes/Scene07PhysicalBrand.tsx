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
import {
  EditorialHeader,
  StamupButterfly,
  StamupFullLogo,
} from "../brand/StamupLogo";

export const Scene07PhysicalBrand: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const headerOpacity = interpolate(frame, [0, 24], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Staggered studio product entrances
  const nfcSpring = spring({
    frame: Math.max(0, frame - 14),
    fps,
    config: { damping: 17, stiffness: 120 },
  });

  const boxSpring = spring({
    frame: Math.max(0, frame - 42),
    fps,
    config: { damping: 17, stiffness: 120 },
  });

  const collateralSpring = spring({
    frame: Math.max(0, frame - 74),
    fps,
    config: { damping: 17, stiffness: 115 },
  });

  // Continuous NFC pulse rings (loops cleanly every 90 frames)
  const nfcCycle1 = (frame % 90) / 90;
  const nfcCycle2 = ((frame + 45) % 90) / 90;

  // Subtle foil sheen sweep across the packaging box
  const sheenX = interpolate(frame, [60, 190], [-140, 520], {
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

      <EditorialHeader
        index="07"
        title="PHYSICAL TOUCHPOINTS"
        dark
        opacity={headerOpacity}
      />

      {/* Editorial Heading */}
      <div
        style={{
          position: "absolute",
          top: 192,
          left: 80,
          right: 80,
          opacity: nfcSpring,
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
          Tactile hardware &amp;
          <br />
          <span style={{ color: COLORS.yellow }}>branded materials.</span>
        </div>
      </div>

      {/* Studio Showcase Bento Grid */}
      <div
        style={{
          position: "absolute",
          top: 396,
          left: 80,
          right: 80,
          bottom: 108,
          display: "flex",
          flexDirection: "column",
          gap: 26,
        }}
      >
        {/* Top Row: Physical NFC Stamp Puck + Minimalist Packaging Box */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 26,
            height: 610,
          }}
        >
          {/* 1. PHYSICAL NFC STAMP PUCK */}
          <div
            style={{
              backgroundColor: COLORS.darkSurface,
              border: `1.5px solid ${COLORS.darkBorder}`,
              borderRadius: 36,
              padding: 34,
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
              }}
            >
              <span
                style={{
                  fontFamily: FONTS.body,
                  fontSize: 18,
                  fontWeight: 600,
                  letterSpacing: "0.1em",
                  color: COLORS.yellow,
                }}
              >
                01 · NFC STAMP
              </span>
              <span
                style={{
                  fontFamily: FONTS.body,
                  fontSize: 16,
                  color: "rgba(248,247,242,0.5)",
                }}
              >
                13.56 MHz
              </span>
            </div>

            {/* Bespoke Studio-Lit NFC Stamp Device */}
            <div
              style={{
                position: "relative",
                flex: 1,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              {/* Animated NFC Tap Waves */}
              {[nfcCycle1, nfcCycle2].map((c, idx) => (
                <div
                  key={idx}
                  style={{
                    position: "absolute",
                    width: 240,
                    height: 240,
                    borderRadius: "50%",
                    border: `2px solid ${COLORS.yellow}`,
                    scale: String(1 + 0.72 * c),
                    opacity: (1 - c) * 0.55,
                  }}
                />
              ))}

              {/* Physical Matte Obsidian & Gold Bevel Puck */}
              <div
                style={{
                  width: 246,
                  height: 246,
                  borderRadius: "50%",
                  background:
                    "linear-gradient(145deg, #2D2D2A 0%, #141413 65%, #0B0B0A 100%)",
                  padding: 10,
                  boxShadow:
                    "0 34px 70px rgba(0,0,0,0.75), inset 0 2px 3px rgba(255,255,255,0.16)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {/* Brushed Gold Ring */}
                <div
                  style={{
                    width: "100%",
                    height: "100%",
                    borderRadius: "50%",
                    border: `2.5px solid ${COLORS.yellow}`,
                    background:
                      "radial-gradient(circle at 35% 30%, #262623 0%, #141413 75%)",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 10,
                  }}
                >
                  <StamupButterfly fill={COLORS.yellow} width={112} height={84} />
                  <span
                    style={{
                      fontFamily: FONTS.body,
                      fontSize: 13,
                      fontWeight: 600,
                      letterSpacing: "0.24em",
                      color: "rgba(248,247,242,0.55)",
                    }}
                  >
                    TAP TO STAMP
                  </span>
                </div>
              </div>
            </div>

            <div>
              <div
                style={{
                  fontFamily: FONTS.heading,
                  fontSize: 28,
                  fontWeight: 700,
                  color: COLORS.warmWhite,
                }}
              >
                Matte NFC Puck
              </div>
              <div
                style={{
                  fontFamily: FONTS.body,
                  fontSize: 19,
                  color: "rgba(248,247,242,0.6)",
                  marginTop: 4,
                }}
              >
                Anodized aluminum &amp; gold inlay
              </div>
            </div>
          </div>

          {/* 2. MINIMALIST BRANDED PACKAGING BOX */}
          <div
            style={{
              backgroundColor: COLORS.warmWhite,
              borderRadius: 36,
              padding: 34,
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              position: "relative",
              overflow: "hidden",
              opacity: boxSpring,
              translate: `0px ${(1 - boxSpring) * 44}px`,
              scale: String(0.92 + 0.08 * boxSpring),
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
                  fontSize: 18,
                  fontWeight: 600,
                  letterSpacing: "0.1em",
                  color: COLORS.gold,
                }}
              >
                02 · PACKAGING
              </span>
              <span
                style={{
                  fontFamily: FONTS.body,
                  fontSize: 16,
                  color: COLORS.stone,
                }}
              >
                WELCOME KIT
              </span>
            </div>

            {/* 3D Layered Minimalist Packaging Box Mockup */}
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
                  width: 310,
                  height: 360,
                  borderRadius: 24,
                  background:
                    "linear-gradient(155deg, #1E1E1C 0%, #121211 100%)",
                  boxShadow:
                    "18px 28px 60px rgba(23,23,23,0.34), -4px -4px 0px #F1CA4B",
                  overflow: "hidden",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  padding: "36px 28px",
                }}
              >
                {/* Subtle animated foil light sweep */}
                <div
                  style={{
                    position: "absolute",
                    top: -60,
                    bottom: -60,
                    left: sheenX,
                    width: 90,
                    background:
                      "linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(241,202,75,0.16) 50%, rgba(255,255,255,0) 100%)",
                    rotate: "18deg",
                  }}
                />

                {/* Top Yellow Band Accent */}
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <span
                    style={{
                      width: 44,
                      height: 6,
                      borderRadius: 999,
                      backgroundColor: COLORS.yellow,
                    }}
                  />
                  <span
                    style={{
                      fontFamily: FONTS.body,
                      fontSize: 13,
                      fontWeight: 600,
                      letterSpacing: "0.18em",
                      color: "rgba(248,247,242,0.5)",
                    }}
                  >
                    EDITION 01
                  </span>
                </div>

                {/* Official Stamup Full Logo centered on box */}
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 18,
                  }}
                >
                  <StamupFullLogo fill={COLORS.yellow} width={220} />
                  <div
                    style={{
                      fontFamily: FONTS.body,
                      fontSize: 14,
                      fontWeight: 500,
                      letterSpacing: "0.16em",
                      color: "rgba(248,247,242,0.65)",
                      textTransform: "uppercase",
                    }}
                  >
                    MERCHANT LOYALTY KIT
                  </div>
                </div>

                {/* Bottom Yellow Sleeve Strip */}
                <div
                  style={{
                    backgroundColor: COLORS.yellow,
                    borderRadius: 12,
                    padding: "12px 16px",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    fontFamily: FONTS.heading,
                    fontSize: 15,
                    fontWeight: 700,
                    color: COLORS.black,
                  }}
                >
                  <span>NFC + QR DISPLAY</span>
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
                Rigid Sleeve Box
              </div>
              <div
                style={{
                  fontFamily: FONTS.body,
                  fontSize: 19,
                  color: COLORS.stone,
                  marginTop: 4,
                }}
              >
                Soft-touch black &amp; yellow foil
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Row: Supplied Product Asset + Branded Counter Materials */}
        <div
          style={{
            flex: 1,
            display: "grid",
            gridTemplateColumns: "1.15fr 0.85fr",
            gap: 26,
            opacity: collateralSpring,
            translate: `0px ${(1 - collateralSpring) * 44}px`,
            scale: String(0.94 + 0.06 * collateralSpring),
          }}
        >
          {/* Supplied QR Counter Product Visual */}
          <div
            style={{
              borderRadius: 36,
              overflow: "hidden",
              position: "relative",
              border: `1.5px solid ${COLORS.darkBorder}`,
            }}
          >
            <Img
              src={staticFile("website/qr-en.webp")}
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
                objectPosition: "center 62%",
              }}
            />
            <div
              style={{
                position: "absolute",
                inset: 0,
                background:
                  "linear-gradient(180deg, rgba(23,23,23,0.12) 0%, rgba(23,23,23,0.72) 100%)",
              }}
            />
            <div
              style={{
                position: "absolute",
                bottom: 30,
                left: 34,
                right: 34,
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-end",
              }}
            >
              <div>
                <div
                  style={{
                    fontFamily: FONTS.body,
                    fontSize: 17,
                    fontWeight: 600,
                    letterSpacing: "0.12em",
                    color: COLORS.yellow,
                    marginBottom: 6,
                  }}
                >
                  03 · IN-STORE COUNTER
                </div>
                <div
                  style={{
                    fontFamily: FONTS.heading,
                    fontSize: 30,
                    fontWeight: 700,
                    color: COLORS.white,
                  }}
                >
                  Point-of-Sale QR Stand
                </div>
              </div>
            </div>
          </div>

          {/* Branded Merchant Collateral Card */}
          <div
            style={{
              backgroundColor: COLORS.yellow,
              borderRadius: 36,
              padding: 36,
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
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
                  color: COLORS.black,
                }}
              >
                04 · PRINT COLLATERAL
              </span>
              <StamupButterfly fill={COLORS.black} width={44} height={33} />
            </div>

            <div>
              <div
                style={{
                  fontFamily: FONTS.heading,
                  fontSize: 40,
                  fontWeight: 800,
                  lineHeight: 1.05,
                  letterSpacing: "-0.03em",
                  color: COLORS.black,
                  marginBottom: 14,
                }}
              >
                Scan.
                <br />
                Stamp.
                <br />
                Bloom.
              </div>
              <div
                style={{
                  fontFamily: FONTS.body,
                  fontSize: 20,
                  fontWeight: 500,
                  color: "rgba(23,23,23,0.74)",
                  lineHeight: 1.4,
                }}
              >
                Counter tent cards, window decals &amp; table stickers.
              </div>
            </div>

            <div
              style={{
                paddingTop: 18,
                borderTop: "1.5px solid rgba(23,23,23,0.16)",
              }}
            >
              <StamupFullLogo fill={COLORS.black} width={175} />
            </div>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
