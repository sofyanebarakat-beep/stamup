import React from "react";
import { Composition, Folder } from "remotion";
import { StamupBrandReel } from "./StamupBrandReel";
import { SCENE_DURATIONS, VIDEO_CONFIG } from "./brand/tokens";
import { Scene01Construction } from "./scenes/Scene01Construction";
import { Scene02LogoReveal } from "./scenes/Scene02LogoReveal";
import { Scene03BrandSystem } from "./scenes/Scene03BrandSystem";
import { Scene04UiMorph } from "./scenes/Scene04UiMorph";
import { Scene05WebsiteReveal } from "./scenes/Scene05WebsiteReveal";
import { Scene06LoyaltyCard } from "./scenes/Scene06LoyaltyCard";
import { Scene07PhysicalBrand } from "./scenes/Scene07PhysicalBrand";
import { Scene08Outro } from "./scenes/Scene08Outro";
import { Scene09Cta } from "./scenes/Scene09Cta";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="StamupBrandReel"
        component={StamupBrandReel}
        durationInFrames={VIDEO_CONFIG.durationInFrames}
        fps={VIDEO_CONFIG.fps}
        width={VIDEO_CONFIG.width}
        height={VIDEO_CONFIG.height}
      />

      <Folder name="Scenes">
        <Composition
          id="Construction"
          component={Scene01Construction}
          durationInFrames={SCENE_DURATIONS.construction}
          fps={VIDEO_CONFIG.fps}
          width={VIDEO_CONFIG.width}
          height={VIDEO_CONFIG.height}
        />
        <Composition
          id="LogoReveal"
          component={Scene02LogoReveal}
          durationInFrames={SCENE_DURATIONS.logoReveal}
          fps={VIDEO_CONFIG.fps}
          width={VIDEO_CONFIG.width}
          height={VIDEO_CONFIG.height}
        />
        <Composition
          id="BrandSystem"
          component={Scene03BrandSystem}
          durationInFrames={SCENE_DURATIONS.brandSystem}
          fps={VIDEO_CONFIG.fps}
          width={VIDEO_CONFIG.width}
          height={VIDEO_CONFIG.height}
        />
        <Composition
          id="UiMorph"
          component={Scene04UiMorph}
          durationInFrames={SCENE_DURATIONS.uiMorph}
          fps={VIDEO_CONFIG.fps}
          width={VIDEO_CONFIG.width}
          height={VIDEO_CONFIG.height}
        />
        <Composition
          id="WebsiteReveal"
          component={Scene05WebsiteReveal}
          durationInFrames={SCENE_DURATIONS.websiteReveal}
          fps={VIDEO_CONFIG.fps}
          width={VIDEO_CONFIG.width}
          height={VIDEO_CONFIG.height}
        />
        <Composition
          id="LoyaltyCard"
          component={Scene06LoyaltyCard}
          durationInFrames={SCENE_DURATIONS.loyaltyCard}
          fps={VIDEO_CONFIG.fps}
          width={VIDEO_CONFIG.width}
          height={VIDEO_CONFIG.height}
        />
        <Composition
          id="PhysicalBrand"
          component={Scene07PhysicalBrand}
          durationInFrames={SCENE_DURATIONS.physicalBrand}
          fps={VIDEO_CONFIG.fps}
          width={VIDEO_CONFIG.width}
          height={VIDEO_CONFIG.height}
        />
        <Composition
          id="ButterflyBloomOutro"
          component={Scene08Outro}
          durationInFrames={SCENE_DURATIONS.outro}
          fps={VIDEO_CONFIG.fps}
          width={VIDEO_CONFIG.width}
          height={VIDEO_CONFIG.height}
        />
        <Composition
          id="ProjectCta"
          component={Scene09Cta}
          durationInFrames={SCENE_DURATIONS.cta}
          fps={VIDEO_CONFIG.fps}
          width={VIDEO_CONFIG.width}
          height={VIDEO_CONFIG.height}
        />
      </Folder>
    </>
  );
};
