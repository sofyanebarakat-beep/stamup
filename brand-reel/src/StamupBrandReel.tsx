import React from "react";
import { AbsoluteFill } from "remotion";
import { TransitionSeries, springTiming } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { slide } from "@remotion/transitions/slide";
import { wipe } from "@remotion/transitions/wipe";
import { COLORS, SCENE_DURATIONS, VIDEO_CONFIG } from "./brand/tokens";
import { Scene01Construction } from "./scenes/Scene01Construction";
import { Scene02LogoReveal } from "./scenes/Scene02LogoReveal";
import { Scene03BrandSystem } from "./scenes/Scene03BrandSystem";
import { Scene04UiMorph } from "./scenes/Scene04UiMorph";
import { Scene05WebsiteReveal } from "./scenes/Scene05WebsiteReveal";
import { Scene06LoyaltyCard } from "./scenes/Scene06LoyaltyCard";
import { Scene07PhysicalBrand } from "./scenes/Scene07PhysicalBrand";
import { Scene08Outro } from "./scenes/Scene08Outro";

const transitionTiming = springTiming({
  config: { damping: 200 },
  durationInFrames: VIDEO_CONFIG.transitionFrames,
});

export const StamupBrandReel: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.black }}>
      <TransitionSeries>
        {/* 01. Geometric Construction Lines */}
        <TransitionSeries.Sequence
          name="01 Construction"
          durationInFrames={SCENE_DURATIONS.construction}
        >
          <Scene01Construction />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition
          presentation={fade()}
          timing={transitionTiming}
        />

        {/* 02. 4 Elements into Complete Logo */}
        <TransitionSeries.Sequence
          name="02 Logo Reveal"
          durationInFrames={SCENE_DURATIONS.logoReveal}
        >
          <Scene02LogoReveal />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition
          presentation={slide({ direction: "from-bottom" })}
          timing={transitionTiming}
        />

        {/* 03. Brand Palette, Typography, Variations & Spacing */}
        <TransitionSeries.Sequence
          name="03 Brand System"
          durationInFrames={SCENE_DURATIONS.brandSystem}
        >
          <Scene03BrandSystem />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition
          presentation={wipe({ direction: "from-left" })}
          timing={transitionTiming}
        />

        {/* 04. Logo Geometry to UI Components */}
        <TransitionSeries.Sequence
          name="04 UI Morph"
          durationInFrames={SCENE_DURATIONS.uiMorph}
        >
          <Scene04UiMorph />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition
          presentation={slide({ direction: "from-right" })}
          timing={transitionTiming}
        />

        {/* 05. Actual Stamup Website (Desktop & Mobile) */}
        <TransitionSeries.Sequence
          name="05 Website Reveal"
          durationInFrames={SCENE_DURATIONS.websiteReveal}
        >
          <Scene05WebsiteReveal />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition
          presentation={fade()}
          timing={transitionTiming}
        />

        {/* 06. Digital Loyalty Card with Animated Visits */}
        <TransitionSeries.Sequence
          name="06 Loyalty Card"
          durationInFrames={SCENE_DURATIONS.loyaltyCard}
        >
          <Scene06LoyaltyCard />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition
          presentation={wipe({ direction: "from-bottom" })}
          timing={transitionTiming}
        />

        {/* 07. Physical NFC Stamp, Packaging & Branded Materials */}
        <TransitionSeries.Sequence
          name="07 Physical Brand"
          durationInFrames={SCENE_DURATIONS.physicalBrand}
        >
          <Scene07PhysicalBrand />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition
          presentation={fade()}
          timing={transitionTiming}
        />

        {/* 08. Final Sign-Off */}
        <TransitionSeries.Sequence
          name="08 Outro"
          durationInFrames={SCENE_DURATIONS.outro}
        >
          <Scene08Outro />
        </TransitionSeries.Sequence>
      </TransitionSeries>
    </AbsoluteFill>
  );
};
