import React from "react";
import { Audio } from "@remotion/media";
import {
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

const MUSIC_SRC = staticFile("audio/stamup-ambient-bed.wav");
const WHOOSH_SRC = staticFile("audio/sfx-whoosh-soft.wav");
const BLOOM_SRC = staticFile("audio/sfx-bloom-chime.wav");
const POP_SRC = staticFile("audio/sfx-pop-click.wav");
const STAMP_NFC_SRC = staticFile("audio/sfx-stamp-nfc.wav");
const SHIMMER_SRC = staticFile("audio/sfx-shimmer-rise.wav");

// Synced to the 8 transitions (24f overlap each) across 2100 frames
const TRANSITION_WHOOSH_FRAMES = [210, 426, 682, 902, 1158, 1414, 1646, 1898];
// Synced to wordmark, palette, UI morphs, apps, packaging, 4 loyalty bloom petals & final CTA
const UI_POP_FRAMES = [
  354, 444, 486, 536, 750, 768, 786, 962, 994, 1484, 1660, 1698, 1736, 1774,
  1954,
];
// Synced to live loyalty stamps (visits 6, 7, 8) + NFC stamp arrival
const STAMP_NFC_FRAMES = [1232, 1292, 1352, 1440];

const MusicBed: React.FC = () => {
  const frame = useCurrentFrame();
  const { durationInFrames, fps } = useVideoConfig();

  const fadeIn = interpolate(frame, [0, 0.8 * fps], [0, 0.42], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const fadeOut = interpolate(
    frame,
    [durationInFrames - 2.2 * fps, durationInFrames],
    [1, 0],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }
  );

  return (
    <Audio
      name="Smooth Ambient Music"
      src={MUSIC_SRC}
      volume={fadeIn * fadeOut}
    />
  );
};

export const StamupAudioTrack: React.FC = () => {
  return (
    <>
      <MusicBed />

      {/* Scene 1: Geometric petal drawing shimmer */}
      <Audio
        name="SFX Shimmer (Construction)"
        from={72}
        src={SHIMMER_SRC}
        volume={0.28}
      />

      {/* Scene 2 & Scene 8: Butterfly bloom chimes */}
      <Audio
        name="SFX Bloom (Logo Lockup)"
        from={288}
        src={BLOOM_SRC}
        volume={0.42}
      />
      <Audio
        name="SFX Bloom (Loyalty Outro)"
        from={1816}
        src={BLOOM_SRC}
        volume={0.4}
      />

      {/* Smooth scene transition air whooshes */}
      {TRANSITION_WHOOSH_FRAMES.map((fromFrame, idx) => (
        <Audio
          key={`whoosh-${fromFrame}`}
          name={`SFX Whoosh ${idx + 1}`}
          from={fromFrame}
          src={WHOOSH_SRC}
          volume={0.24}
        />
      ))}

      {/* Crisp UI card, badge, petal & CTA micro-pops */}
      {UI_POP_FRAMES.map((fromFrame, idx) => (
        <Audio
          key={`pop-${fromFrame}`}
          name={`SFX UI Pop ${idx + 1}`}
          from={fromFrame}
          src={POP_SRC}
          volume={0.25}
        />
      ))}

      {/* Live loyalty card stamp pops & NFC validation chimes */}
      {STAMP_NFC_FRAMES.map((fromFrame, idx) => (
        <Audio
          key={`nfc-${fromFrame}`}
          name={`SFX NFC Stamp ${idx + 1}`}
          from={fromFrame}
          src={STAMP_NFC_SRC}
          volume={idx === 3 ? 0.25 : 0.4}
        />
      ))}
    </>
  );
};
