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

export const Scene05WebsiteReveal: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const titleSpring = spring({
    frame: Math.max(0, frame - 6),
    fps,
    config: { damping: 18, stiffness: 120 },
  });

  // Desktop browser entrance
  const desktopSpring = spring({
    frame: Math.max(0, frame - 14),
    fps,
    config: { damping: 18, stiffness: 115 },
  });

  // Smooth inner scroll of the French Stamup website
  const pageScrollY = interpolate(frame, [68, 245], [0, -280], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });

  // Properly proportioned Mobile iPhone entrance
  const mobileSpring = spring({
    frame: Math.max(0, frame - 58),
    fps,
    config: { damping: 17, stiffness: 120 },
  });

  // Platform ecosystem badges (Site Web, Google Play, App Store)
  const badgeSprings = [0, 1, 2].map((i) =>
    spring({
      frame: Math.max(0, frame - (86 + i * 16)),
      fps,
      config: { damping: 17, stiffness: 135 },
    })
  );

  const mobileFloat = interpolate(frame, [90, 310], [0, -14], {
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
      {/* Editorial Title */}
      <div
        style={{
          position: "absolute",
          top: 108,
          left: 80,
          right: 80,
          opacity: titleSpring,
          translate: `0px ${(1 - titleSpring) * 24}px`,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-end",
        }}
      >
        <div
          style={{
            fontFamily: FONTS.heading,
            fontSize: 60,
            fontWeight: 700,
            lineHeight: 1.05,
            letterSpacing: "-0.03em",
            color: COLORS.black,
          }}
        >
          Site Web &amp;
          <br />
          Applications mobiles.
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

      {/* Desktop Browser Frame (French Stamup Website) */}
      <div
        style={{
          position: "absolute",
          top: 284,
          left: 80,
          width: 920,
          height: 620,
          borderRadius: 28,
          backgroundColor: COLORS.white,
          border: `1.5px solid ${COLORS.lightBorder}`,
          boxShadow: "0 34px 86px rgba(23,23,23,0.12)",
          overflow: "hidden",
          opacity: desktopSpring,
          translate: `0px ${(1 - desktopSpring) * 56}px`,
          scale: String(0.94 + 0.06 * desktopSpring),
        }}
      >
        {/* Browser Chrome */}
        <div
          style={{
            height: 50,
            backgroundColor: "#F2F1EC",
            borderBottom: `1px solid ${COLORS.lightBorder}`,
            padding: "0 22px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            position: "relative",
            zIndex: 10,
          }}
        >
          <div style={{ display: "flex", gap: 8 }}>
            {["#E2DED6", "#E2DED6", "#E2DED6"].map((c, i) => (
              <div
                key={i}
                style={{
                  width: 12,
                  height: 12,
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
              padding: "5px 26px",
              fontFamily: FONTS.body,
              fontSize: 16,
              fontWeight: 500,
              color: COLORS.stone,
              border: `1px solid ${COLORS.lightBorder}`,
            }}
          >
            https://stamup.app
          </div>
          <div style={{ width: 48 }} />
        </div>

        {/* Scrolling French Stamup Webpage Content */}
        <div
          style={{
            position: "relative",
            padding: "24px 40px",
            translate: `0px ${pageScrollY}px`,
          }}
        >
          {/* Authentic Stamup Navbar */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 28,
            }}
          >
            <StamupFullLogo fill={COLORS.black} width={145} />
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 26,
                fontFamily: FONTS.body,
                fontSize: 16,
                fontWeight: 500,
                color: COLORS.stone,
              }}
            >
              <span>Fonctionnement</span>
              <span>Tarifs</span>
              <span
                style={{
                  backgroundColor: COLORS.black,
                  color: COLORS.white,
                  padding: "9px 18px",
                  borderRadius: 999,
                  fontWeight: 600,
                }}
              >
                Commencer
              </span>
            </div>
          </div>

          {/* Authentic French Hero Block */}
          <div style={{ textAlign: "center", marginBottom: 24 }}>
            <div
              style={{
                fontFamily: FONTS.heading,
                fontSize: 40,
                fontWeight: 700,
                lineHeight: 1.08,
                letterSpacing: "-0.03em",
                color: COLORS.black,
                marginBottom: 12,
              }}
            >
              Votre carte de fidélité digitale gratuite
            </div>
            <div
              style={{
                fontFamily: FONTS.body,
                fontSize: 18,
                color: COLORS.stone,
                maxWidth: 640,
                margin: "0 auto 18px",
                lineHeight: 1.4,
              }}
            >
              Vos clients scannent un QR code, sans application à télécharger.
              Nous configurons tout pour votre commerce.
            </div>
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 10,
                backgroundColor: COLORS.yellow,
                color: COLORS.black,
                fontFamily: FONTS.heading,
                fontSize: 17,
                fontWeight: 700,
                padding: "11px 24px",
                borderRadius: 999,
              }}
            >
              <span>Commencer gratuitement</span>
              <span>→</span>
            </div>
          </div>

          {/* Real French Website Hero Visual */}
          <div
            style={{
              width: "100%",
              height: 310,
              borderRadius: 20,
              overflow: "hidden",
              border: `1px solid ${COLORS.lightBorder}`,
              marginBottom: 20,
            }}
          >
            <Img
              src={staticFile("website/hero-fr.webp")}
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
              }}
            />
          </div>

          {/* Dashboard Section */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: 16,
            }}
          >
            <div
              style={{
                backgroundColor: COLORS.warmWhite,
                borderRadius: 18,
                padding: 22,
                border: `1px solid ${COLORS.lightBorder}`,
              }}
            >
              <div
                style={{
                  fontFamily: FONTS.heading,
                  fontSize: 21,
                  fontWeight: 700,
                  color: COLORS.black,
                  marginBottom: 8,
                }}
              >
                Gestion de la fidélité
              </div>
              <div
                style={{
                  fontFamily: FONTS.body,
                  fontSize: 15,
                  color: COLORS.stone,
                  lineHeight: 1.45,
                }}
              >
                Suivez vos clients inscrits, leurs visites et leurs récompenses
                au même endroit.
              </div>
            </div>
            <div
              style={{
                height: 146,
                borderRadius: 18,
                overflow: "hidden",
                border: `1px solid ${COLORS.lightBorder}`,
                backgroundColor: COLORS.white,
              }}
            >
              <Img
                src={staticFile("website/gestion-fr.webp")}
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

      {/* Bottom Left: Ecosystem Delivery Cards (Site Web, Google Play, App Store) */}
      <div
        style={{
          position: "absolute",
          top: 970,
          left: 80,
          width: 492,
          display: "flex",
          flexDirection: "column",
          gap: 20,
        }}
      >
        <div
          style={{
            fontFamily: FONTS.heading,
            fontSize: 36,
            fontWeight: 700,
            lineHeight: 1.12,
            letterSpacing: "-0.025em",
            color: COLORS.black,
            marginBottom: 8,
            opacity: badgeSprings[0],
          }}
        >
          Déployé sur toutes
          <br />
          vos plateformes.
        </div>

        {/* 1. Site Web */}
        <div
          style={{
            backgroundColor: COLORS.white,
            border: `1.5px solid ${COLORS.lightBorder}`,
            borderRadius: 24,
            padding: "22px 26px",
            display: "flex",
            alignItems: "center",
            gap: 20,
            boxShadow: "0 12px 30px rgba(23,23,23,0.05)",
            opacity: badgeSprings[0],
            translate: `0px ${(1 - badgeSprings[0]) * 26}px`,
          }}
        >
          <div
            style={{
              width: 58,
              height: 58,
              borderRadius: 16,
              backgroundColor: COLORS.yellow,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="9.5" stroke={COLORS.black} strokeWidth="2" />
              <path d="M2.5 12H21.5" stroke={COLORS.black} strokeWidth="2" />
              <ellipse cx="12" cy="12" rx="4.5" ry="9.5" stroke={COLORS.black} strokeWidth="2" />
            </svg>
          </div>
          <div>
            <div
              style={{
                fontFamily: FONTS.heading,
                fontSize: 25,
                fontWeight: 700,
                color: COLORS.black,
              }}
            >
              Site Web
            </div>
            <div
              style={{
                fontFamily: FONTS.body,
                fontSize: 18,
                color: COLORS.stone,
              }}
            >
              Plateforme vitrine &amp; carte navigateur
            </div>
          </div>
        </div>

        {/* 2. Google Play */}
        <div
          style={{
            backgroundColor: COLORS.black,
            borderRadius: 24,
            padding: "22px 26px",
            display: "flex",
            alignItems: "center",
            gap: 20,
            boxShadow: "0 16px 36px rgba(23,23,23,0.14)",
            opacity: badgeSprings[1],
            translate: `0px ${(1 - badgeSprings[1]) * 26}px`,
          }}
        >
          <div
            style={{
              width: 58,
              height: 58,
              borderRadius: 16,
              backgroundColor: COLORS.darkSurface,
              border: `1px solid ${COLORS.darkBorder}`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none">
              <path
                d="M4.5 3.6C4.18 3.94 4 4.46 4 5.14V18.86C4 19.54 4.18 20.06 4.5 20.4L4.58 20.48L12.27 12.79V12.61V12.43L4.58 4.74L4.5 3.6Z"
                fill={COLORS.yellow}
              />
              <path
                d="M14.83 15.35L12.27 12.79V12.61V12.43L14.83 9.87L14.92 9.92L17.96 11.65C18.83 12.14 18.83 12.95 17.96 13.45L14.92 15.18L14.83 15.35Z"
                fill={COLORS.white}
              />
              <path
                d="M14.92 15.18L12.27 12.61L4.5 20.4C4.79 20.7 5.26 20.74 5.8 20.43L14.92 15.18Z"
                fill={COLORS.gold}
              />
              <path
                d="M14.92 9.92L5.8 4.74C5.26 4.43 4.79 4.47 4.5 4.77L12.27 12.61L14.92 9.92Z"
                fill="#FFF8DF"
              />
            </svg>
          </div>
          <div>
            <div
              style={{
                fontFamily: FONTS.heading,
                fontSize: 25,
                fontWeight: 700,
                color: COLORS.warmWhite,
              }}
            >
              Google Play
            </div>
            <div
              style={{
                fontFamily: FONTS.body,
                fontSize: 18,
                color: "rgba(248,247,242,0.62)",
              }}
            >
              Application Android commerçant
            </div>
          </div>
        </div>

        {/* 3. App Store (Apple) */}
        <div
          style={{
            backgroundColor: COLORS.black,
            borderRadius: 24,
            padding: "22px 26px",
            display: "flex",
            alignItems: "center",
            gap: 20,
            boxShadow: "0 16px 36px rgba(23,23,23,0.14)",
            opacity: badgeSprings[2],
            translate: `0px ${(1 - badgeSprings[2]) * 26}px`,
          }}
        >
          <div
            style={{
              width: 58,
              height: 58,
              borderRadius: 16,
              backgroundColor: COLORS.darkSurface,
              border: `1px solid ${COLORS.darkBorder}`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            <svg width="26" height="26" viewBox="0 0 24 24" fill={COLORS.yellow}>
              <path d="M16.365 12.633c-.02-2.067 1.688-3.063 1.765-3.111-0.964-1.409-2.463-1.596-2.992-1.618-1.267-.129-2.487.752-3.133.752-.646 0-1.637-.735-2.695-.715-1.381.021-2.662.809-3.372 2.049-1.448 2.509-.369 6.216 1.028 8.248.688.994 1.503 2.106 2.573 2.066 1.036-.041 1.428-.667 2.679-.667 1.251 0 1.608.667 2.695.646 1.116-.02 1.819-1.009 2.496-2.005.792-1.153 1.114-2.275 1.132-2.333-.025-.011-2.155-.829-2.176-3.312zM14.326 6.462c.569-.691.954-1.648.848-2.605-.821.034-1.825.549-2.411 1.238-.521.606-.98 1.584-.858 2.517.916.071 1.852-.461 2.421-1.15z" />
            </svg>
          </div>
          <div>
            <div
              style={{
                fontFamily: FONTS.heading,
                fontSize: 25,
                fontWeight: 700,
                color: COLORS.warmWhite,
              }}
            >
              App Store
            </div>
            <div
              style={{
                fontFamily: FONTS.body,
                fontSize: 18,
                color: "rgba(248,247,242,0.62)",
              }}
            >
              Application iOS pour iPhone
            </div>
          </div>
        </div>
      </div>

      {/* Fixed-Format Native-Proportion Mobile iPhone Frame */}
      <div
        style={{
          position: "absolute",
          bottom: 112,
          right: 80,
          width: 396,
          height: 816,
          borderRadius: 54,
          backgroundColor: "#141413",
          padding: 13,
          boxShadow:
            "0 44px 100px rgba(23,23,23,0.34), inset 0 0 0 2px rgba(255,255,255,0.14)",
          opacity: mobileSpring,
          translate: `0px ${(1 - mobileSpring) * 80 + mobileFloat}px`,
          scale: String(0.92 + 0.08 * mobileSpring),
          zIndex: 15,
        }}
      >
        {/* Dynamic Island */}
        <div
          style={{
            position: "absolute",
            top: 24,
            left: "50%",
            translate: "-50% 0",
            width: 104,
            height: 26,
            borderRadius: 999,
            backgroundColor: "#0A0A0A",
            zIndex: 20,
          }}
        />

        {/* Crisp, Properly Framed French Mobile App UI */}
        <div
          style={{
            width: "100%",
            height: "100%",
            borderRadius: 42,
            overflow: "hidden",
            backgroundColor: COLORS.warmWhite,
            display: "flex",
            flexDirection: "column",
            padding: "56px 22px 24px",
          }}
        >
          {/* App Top Bar */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 20,
            }}
          >
            <StamupFullLogo fill={COLORS.black} width={118} />
            <div
              style={{
                width: 34,
                height: 34,
                borderRadius: 999,
                backgroundColor: COLORS.yellow,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily: FONTS.heading,
                fontSize: 15,
                fontWeight: 800,
                color: COLORS.black,
              }}
            >
              M
            </div>
          </div>

          {/* Properly Fitted Yellow Loyalty Card inside Phone */}
          <div
            style={{
              backgroundColor: COLORS.yellow,
              borderRadius: 26,
              padding: "22px 18px 18px",
              marginBottom: 16,
              boxShadow: "0 12px 28px rgba(199,157,24,0.22)",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                marginBottom: 12,
              }}
            >
              <div
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 10,
                  backgroundColor: COLORS.stampGold,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <StamupButterfly fill={COLORS.black} width={22} height={17} />
              </div>
              <div>
                <div
                  style={{
                    fontFamily: FONTS.heading,
                    fontSize: 16,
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
                    fontSize: 12,
                    color: "rgba(23,23,23,0.68)",
                  }}
                >
                  Carte Café
                </div>
              </div>
            </div>

            {/* 10 Stamps cleanly fitted in 5x2 grid */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(5, 1fr)",
                gap: 9,
                marginBottom: 16,
              }}
            >
              {Array.from({ length: 10 }, (_, idx) => {
                const stamped = idx < 6;
                return (
                  <div
                    key={idx}
                    style={{
                      aspectRatio: "1 / 1",
                      borderRadius: "50%",
                      backgroundColor: stamped
                        ? COLORS.black
                        : COLORS.stampGold,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontFamily: FONTS.heading,
                      fontSize: 13,
                      fontWeight: 700,
                      color: "rgba(23,23,23,0.7)",
                    }}
                  >
                    {stamped ? (
                      <StamupButterfly
                        fill={COLORS.yellow}
                        width={26}
                        height={20}
                      />
                    ) : (
                      idx + 1
                    )}
                  </div>
                );
              })}
            </div>

            <div
              style={{
                fontFamily: FONTS.heading,
                fontSize: 14,
                fontWeight: 700,
                color: COLORS.black,
                marginBottom: 8,
              }}
            >
              6 / 10 tampons collectés
            </div>
            <div
              style={{
                height: 7,
                borderRadius: 999,
                backgroundColor: COLORS.stampGold,
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  width: "60%",
                  height: "100%",
                  backgroundColor: COLORS.black,
                  borderRadius: 999,
                }}
              />
            </div>
          </div>

          {/* Reward Pill */}
          <div
            style={{
              backgroundColor: COLORS.black,
              borderRadius: 999,
              padding: "13px 16px",
              display: "flex",
              alignItems: "center",
              gap: 10,
              marginBottom: 16,
            }}
          >
            <StamupButterfly fill={COLORS.yellow} width={22} height={17} />
            <span
              style={{
                fontFamily: FONTS.heading,
                fontSize: 13,
                fontWeight: 600,
                color: COLORS.warmWhite,
              }}
            >
              4 tampons avant : Un café offert
            </span>
          </div>

          {/* Recent Activity Block */}
          <div
            style={{
              flex: 1,
              backgroundColor: COLORS.white,
              borderRadius: 22,
              border: `1px solid ${COLORS.lightBorder}`,
              padding: "16px 16px",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
            }}
          >
            <div
              style={{
                fontFamily: FONTS.heading,
                fontSize: 15,
                fontWeight: 700,
                color: COLORS.black,
                marginBottom: 8,
              }}
            >
              Dernières visites
            </div>
            {[
              { day: "Aujourd'hui", tag: "+1 visite" },
              { day: "Mardi", tag: "+1 visite" },
              { day: "Samedi", tag: "+1 visite" },
            ].map((item) => (
              <div
                key={item.day}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "8px 0",
                  borderTop: `1px solid ${COLORS.lightBorder}`,
                }}
              >
                <span
                  style={{
                    fontFamily: FONTS.body,
                    fontSize: 13,
                    color: COLORS.black,
                    fontWeight: 500,
                  }}
                >
                  {item.day}
                </span>
                <span
                  style={{
                    fontFamily: FONTS.body,
                    fontSize: 12,
                    fontWeight: 600,
                    color: COLORS.black,
                    backgroundColor: COLORS.softYellow,
                    padding: "4px 10px",
                    borderRadius: 999,
                  }}
                >
                  {item.tag}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
