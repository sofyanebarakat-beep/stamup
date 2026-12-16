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
import { Scene09Cta } from "./scenes/Scene09Cta";
import { StamupAudioTrack } from "./brand/StamupAudioTrack";

const transitionTiming = springTiming({
  config: { damping: 200 },
  durationInFrames: VIDEO_CONFIG.transitionFrames,
});

export const StamupBrandReel: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.black }}>
      <StamupAudioTrack />
      <TransitionSeries>
        {/* 1. Geometric Construction Lines */}
        <TransitionSeries.Sequence
          name="Construction"
          durationInFrames={SCENE_DURATIONS.construction}
        >
          <Scene01Construction />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition
          presentation={fade()}
          timing={transitionTiming}
        />

        {/* 2. 4 Elements into Complete Logo */}
        <TransitionSeries.Sequence
          name="Logo Reveal"
          durationInFrames={SCENE_DURATIONS.logoReveal}
        >
          <Scene02LogoReveal />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition
          presentation={slide({ direction: "from-bottom" })}
          timing={transitionTiming}
        />

        {/* 3. Brand Palette, Typography, Variations & Spacing */}
        <TransitionSeries.Sequence
          name="Brand System"
          durationInFrames={SCENE_DURATIONS.brandSystem}
        >
          <Scene03BrandSystem />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition
          presentation={wipe({ direction: "from-left" })}
          timing={transitionTiming}
        />

        {/* 4. Logo Geometry to UI Components */}
        <TransitionSeries.Sequence
          name="UI Morph"
          durationInFrames={SCENE_DURATIONS.uiMorph}
        >
          <Scene04UiMorph />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition
          presentation={slide({ direction: "from-right" })}
          timing={transitionTiming}
        />

        {/* 5. Website, Google Play & App Store */}
        <TransitionSeries.Sequence
          name="Website & Apps"
          durationInFrames={SCENE_DURATIONS.websiteReveal}
        >
          <Scene05WebsiteReveal />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition
          presentation={fade()}
          timing={transitionTiming}
        />

        {/* 6. Digital Loyalty Card with Animated Visits */}
        <TransitionSeries.Sequence
          name="Loyalty Card"
          durationInFrames={SCENE_DURATIONS.loyaltyCard}
        >
          <Scene06LoyaltyCard />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition
          presentation={wipe({ direction: "from-bottom" })}
          timing={transitionTiming}
        />

        {/* 7. Physical NFC Stamp, A6 Counter, Packaging & Stickers */}
        <TransitionSeries.Sequence
          name="Physical Touchpoints"
          durationInFrames={SCENE_DURATIONS.physicalBrand}
        >
          <Scene07PhysicalBrand />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition
          presentation={fade()}
          timing={transitionTiming}
        />

        {/* 8. Loyalty Butterfly Bloom Outro (https://stamup.app/loyalty/) */}
        <TransitionSeries.Sequence
          name="Butterfly Bloom Outro"
          durationInFrames={SCENE_DURATIONS.outro}
        >
          <Scene08Outro />
        </TransitionSeries.Sequence>

        <TransitionSeries.Transition
          presentation={slide({ direction: "from-bottom" })}
          timing={transitionTiming}
        />

        {/* 9. White Background Big CTA */}
        <TransitionSeries.Sequence
          name="Project CTA"
          durationInFrames={SCENE_DURATIONS.cta}
        >
          <Scene09Cta />
        </TransitionSeries.Sequence>
      </TransitionSeries>
    </AbsoluteFill>
  );
};
