import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Flame,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  PixelCornerRivets,
  PixelFiligreeRule,
  PixelWaxSeal,
} from './MedievalChrome';
import { sfx } from '../engine/audio';
import { voiceActing, VoicePlaybackState } from '../engine/voiceActing';
import introFrameCrossingImg from '../assets/images/intro_scene_crossing_1796718962103.jpg';
import introFramePatronImg from '../assets/images/intro_scene_patron_1796718962646.jpg';
import introFrameRebirthImg from '../assets/images/intro_scene_pact_1796718964069.jpg';
import introFrameDawnImg from '../assets/images/intro_scene_dawn_1796718964571.jpg';

interface OriginIntroSlideshowProps {
  characterName?: string;
  worldName?: string;
  mode?: 'new_game' | 'replay' | 'preview';
  ctaLabel?: string;
  skipLabel?: string;
  onComplete: () => void;
}

type AccentTone = 'headlight' | 'ember' | 'summon' | 'dawn';

interface IntroScene {
  id: 'final_crossing' | 'ember_patron' | 'pact_of_ash' | 'second_life';
  roman: string;
  chapter: string;
  shortLabel: string;
  phaseLabel: string;
  title: string;
  subtitle: string;
  imageSrc: string;
  imageAlt: string;
  accentTone: AccentTone;
  durationSec: number;
  captionLine: string;
  paragraphs: string[];
  blessing: string;
}

const SCENE_DURATIONS = [5.6, 6.4, 6.4, 7.6] as const;
const SCENE_STARTS = [
  0,
  SCENE_DURATIONS[0],
  SCENE_DURATIONS[0] + SCENE_DURATIONS[1],
  SCENE_DURATIONS[0] + SCENE_DURATIONS[1] + SCENE_DURATIONS[2],
] as const;
const TOTAL_DURATION =
  SCENE_DURATIONS[0] + SCENE_DURATIONS[1] + SCENE_DURATIONS[2] + SCENE_DURATIONS[3];

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function easeOutCubic(t: number): number {
  const u = 1 - clamp01(t);
  return 1 - u * u * u;
}

function easeInOutQuad(t: number): number {
  const x = clamp01(t);
  return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
}

function getSceneAtTime(t: number): { index: number; localT: number; localProgress: number } {
  for (let i = SCENE_DURATIONS.length - 1; i >= 0; i--) {
    if (t >= SCENE_STARTS[i]) {
      const localT = Math.min(SCENE_DURATIONS[i], t - SCENE_STARTS[i]);
      return {
        index: i,
        localT,
        localProgress: clamp01(localT / SCENE_DURATIONS[i]),
      };
    }
  }
  return { index: 0, localT: 0, localProgress: 0 };
}

export function OriginIntroSlideshow({
  characterName,
  worldName,
  mode = 'new_game',
  ctaLabel,
  skipLabel,
  onComplete,
}: OriginIntroSlideshowProps) {
  const [sceneIdx, setSceneIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [hasFinished, setHasFinished] = useState(false);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [reducedMotion, setReducedMotion] = useState(false);
  const [voiceState, setVoiceState] = useState<VoicePlaybackState>(() => voiceActing.getState());

  useEffect(() => {
    const unsub = voiceActing.subscribe(setVoiceState);
    return () => {
      unsub();
      voiceActing.stop();
    };
  }, []);

  const fxCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const imgLayerRefs = useRef<Array<HTMLDivElement | null>>([null, null, null, null]);
  const flashRef = useRef<HTMLDivElement | null>(null);
  const progressBarRefs = useRef<Array<HTMLDivElement | null>>([null, null, null, null]);

  const timelineRef = useRef(0);
  const isPlayingRef = useRef(true);
  const sceneIdxRef = useRef(0);
  const hasFinishedRef = useRef(false);
  const reducedMotionRef = useRef(false);
  const failedImagesRef = useRef<Record<string, boolean>>({});

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    failedImagesRef.current = failedImages;
  }, [failedImages]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const apply = () => {
      setReducedMotion(mq.matches);
      reducedMotionRef.current = mq.matches;
    };
    apply();
    mq.addEventListener?.('change', apply);
    return () => mq.removeEventListener?.('change', apply);
  }, []);

  const hero = characterName?.trim() || '';
  const realm = worldName?.trim() || 'Cinderbound';

  const scenes: IntroScene[] = useMemo(
    () => [
      {
        id: 'final_crossing',
        roman: 'I',
        chapter: 'Chapter I · The Final Crossing',
        shortLabel: 'Crossing',
        phaseLabel: 'The Passing',
        title: 'Blinding Headlights',
        subtitle: 'Midnight Highway · The Last Second',
        imageSrc: introFrameCrossingImg,
        imageAlt:
          'A hooded silhouette standing frozen on a rain-slick forest road before the blazing headlights of an oncoming white box truck',
        accentTone: 'headlight',
        durationSec: SCENE_DURATIONS[0],
        captionLine: 'One step onto wet stone. A roaring horn. Twin walls of white fire.',
        paragraphs: [
          'It happened in the span of a single breath. One ordinary step onto a quiet midnight road, the sudden howl of a horn, and twin walls of white fire tearing through the dark.',
          hero
            ? `Time locked in place as the massive white truck bore down, ${hero}. No room to leap, no voice left to shout—only dazzling glare swallowing the road and the end of the world you knew.`
            : 'Time locked in place as the massive white truck bore down. No room to leap, no voice left to shout—only dazzling glare swallowing the road and the end of the world you knew.',
        ],
        blessing: 'A mortal road ends in white glare and thunder.',
      },
      {
        id: 'ember_patron',
        roman: 'II',
        chapter: 'Chapter II · The Ember Patron',
        shortLabel: 'Aurelion',
        phaseLabel: 'The Vigil',
        title: 'A Hand of Living Flame',
        subtitle: 'Aurelion · Keeper of the Last Ember',
        imageSrc: introFramePatronImg,
        imageAlt:
          'Beside the halted white truck on the night road, a solemn crimson-cloaked ember deity kneels beside the fallen traveler silhouette and extends a palm glowing with living golden flame',
        accentTone: 'ember',
        durationSec: SCENE_DURATIONS[1],
        captionLine: '“Your story is not ash yet. Take my hand, traveler.”',
        paragraphs: [
          'The engine rattled quiet beside you, headlights pooling pale gold across cold pavement. You lay motionless between breath and silence—until the night split open with roaring warmth.',
          'Cloaked in crimson and crowned with orbiting rings of fire, Aurelion knelt beside your fallen body, offering a hand of living flame: “Your story is not ash yet. Take my hand, and rise anew.”',
        ],
        blessing: 'In the hush after impact, the Keeper of Embers kneels.',
      },
      {
        id: 'pact_of_ash',
        roman: 'III',
        chapter: 'Chapter III · The Pact of Ash',
        shortLabel: 'The Pact',
        phaseLabel: 'The Summoning',
        title: 'The Circle Ignites',
        subtitle: 'Between Worlds · Soul Rekindled',
        imageSrc: introFrameRebirthImg,
        imageAlt:
          'Beside the halted white truck, the protagonist rises and clasps Aurelion’s burning golden hand as a radiant golden arcane summoning circle erupts across the asphalt in swirling fire',
        accentTone: 'summon',
        durationSec: SCENE_DURATIONS[2],
        captionLine: 'Steel and rain dissolve into golden runes and swirling fire.',
        paragraphs: [
          'Pain faded into ember-warmth as you pushed upright and closed your fingers around Aurelion’s burning palm. Beneath you, the cracked highway split into a blazing circle of ancient runes.',
          'Spinning rings of starlight and flame lifted your soul clear of the midnight road—rewriting ash into breath, and tearing open the veil toward an uncharted world of magic and iron.',
        ],
        blessing: 'Sealed in golden fire, your soul crosses the veil.',
      },
      {
        id: 'second_life',
        roman: 'IV',
        chapter: 'Chapter IV · Beyond the Veil',
        shortLabel: 'Rebirth',
        phaseLabel: 'The Awakening',
        title: mode === 'new_game' ? 'A Second Life Awaits' : `Dawn in ${realm}`,
        subtitle: 'Heartlands · Frostfang · Thornmire · Suncrest · Ashen Marches',
        imageSrc: introFrameDawnImg,
        imageAlt:
          'A reborn cloaked traveler with glowing ember sparks drifting from their shoulders stands on a wildflower ridge overlooking a medieval walled village, windmill, glowing tavern, rune waystone, river bridge, snow peaks, and distant volcanic spire under a giant crescent moon',
        accentTone: 'dawn',
        durationSec: SCENE_DURATIONS[3],
        captionLine: 'Five living provinces stretch beneath a twin-lit sky.',
        paragraphs: [
          'You wake to cool pine wind and wildflowers swaying beneath a twilight moon. Trails of Aurelion’s golden embers still drift from your shoulders as a glowing waystone hums along the ridge.',
          mode === 'new_game'
            ? 'Below lies a winding cobble road, a timber bridge, and five distinct provinces waiting beyond the hearth—each village shaped by its own land, workshops, herds, and lantern-lit taverns. Claim your new name and step into your second life.'
            : `Step back onto the roads of ${realm}${hero ? `, ${hero}` : ''}. Till terraced soil, forge masterwork arms, raise a mug beside the tavern hearth, and defend your realm when the Blood Moon rises.`,
        ],
        blessing:
          mode === 'new_game'
            ? 'Aurelion’s Hearthstone glows ahead—shape your new vessel.'
            : `May the hearth guard every league you wander${hero ? `, ${hero}` : ''}.`,
      },
    ],
    [hero, mode, realm]
  );

  // Preload all 4 frames immediately so seamless crossfades never flicker
  useEffect(() => {
    for (const s of scenes) {
      const img = new Image();
      img.referrerPolicy = 'no-referrer';
      img.src = s.imageSrc;
    }
  }, [scenes]);

  // Voice-act chronicle narration on each intro slide when playing
  useEffect(() => {
    if (!isPlaying || hasFinished || voiceState.mode === 'off' || sfx.muted) {
      if (!isPlaying || hasFinished) {
        voiceActing.stop();
      }
      return;
    }
    const activeScene = scenes[sceneIdx];
    if (!activeScene) return;
    void voiceActing.speakLine({
      text: `${activeScene.captionLine} ${activeScene.paragraphs.join(' ')}`,
      speakerName: 'Chronicle Narrator',
      isNarrator: true,
      introSceneId: activeScene.id,
      mood: activeScene.accentTone === 'ember' ? 'warm' : 'somber',
      muted: sfx.muted,
    });
  }, [sceneIdx, isPlaying, hasFinished, voiceState.mode, scenes]);

  const jumpToScene = useCallback((targetIdx: number, resumePlayback?: boolean) => {
    const clamped = Math.max(0, Math.min(SCENE_DURATIONS.length - 1, targetIdx));
    timelineRef.current = SCENE_STARTS[clamped];
    sceneIdxRef.current = clamped;
    setSceneIdx(clamped);
    hasFinishedRef.current = false;
    setHasFinished(false);
    if (resumePlayback !== undefined) {
      isPlayingRef.current = resumePlayback;
      setIsPlaying(resumePlayback);
    }
  }, []);

  const handleTogglePlay = useCallback(() => {
    if (hasFinishedRef.current) {
      jumpToScene(0, true);
      return;
    }
    setIsPlaying((prev) => {
      const next = !prev;
      isPlayingRef.current = next;
      return next;
    });
  }, [jumpToScene]);

  const handleNext = useCallback(() => {
    if (sceneIdxRef.current >= scenes.length - 1) {
      onComplete();
    } else {
      jumpToScene(sceneIdxRef.current + 1);
    }
  }, [jumpToScene, onComplete, scenes.length]);

  const handlePrev = useCallback(() => {
    const { localT, index } = getSceneAtTime(timelineRef.current);
    // If more than 1.6s into a scene and not holding back, rewind cleanly; otherwise go to prior scene
    if (index > 0 && localT < 1.6) {
      jumpToScene(index - 1);
    } else if (index > 0) {
      jumpToScene(index - 1);
    } else {
      jumpToScene(0);
    }
  }, [jumpToScene]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onComplete();
      } else if (e.key === 'p' || e.key === 'P') {
        e.preventDefault();
        handleTogglePlay();
      } else if (e.key === 'ArrowRight' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handlePrev();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleNext, handlePrev, handleTogglePlay, onComplete]);

  // Main 60fps animation loop: timeline, layered frame dissolves, Ken Burns camera, impact/pact flashes, and pixel-art atmospheric canvas
  useEffect(() => {
    const canvas = fxCanvasRef.current;
    const ctx = canvas ? canvas.getContext('2d') : null;
    let rafId = 0;
    let lastNow = performance.now();
    const startNow = lastNow;

    const W = 256;
    const H = 256;

    const px = (x: number, y: number, w: number, h: number, color: string) => {
      if (!ctx) return;
      ctx.fillStyle = color;
      ctx.fillRect(Math.floor(x), Math.floor(y), Math.max(1, Math.floor(w)), Math.max(1, Math.floor(h)));
    };

    const drawFallbackScene = (id: IntroScene['id'], ambientT: number) => {
      if (!ctx) return;
      if (id === 'final_crossing') {
        px(0, 0, W, H, '#08090e');
        px(0, 178, W, 78, '#22242d');
        px(36, 36, 184, 152, '#b9c0cc');
        px(54, 68, 148, 52, '#1a1f2b');
        px(50, 148, 36, 22, '#fff6b8');
        px(170, 148, 36, 22, '#fff6b8');
        px(110, 128, 36, 72, '#050507');
      } else if (id === 'ember_patron' || id === 'pact_of_ash') {
        px(0, 0, W, H, '#0a0a16');
        px(0, 180, W, 76, '#232534');
        px(0, 86, 102, 108, '#9599a8');
        px(142, 74, 72, 120, '#8f1f14');
        const fl = Math.sin(ambientT * 7) * 4;
        px(154, 42 + fl, 40, 42, '#ff7d1a');
        px(164, 52 + fl, 20, 24, '#ffe66d');
        if (id === 'pact_of_ash') {
          ctx.strokeStyle = 'rgba(255, 212, 92, 0.85)';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.ellipse(122, 198, 66, 18, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else {
        px(0, 0, W, 110, '#1e1c3a');
        px(0, 96, W, 42, '#7d414a');
        px(0, 130, W, 24, '#e6a856');
        px(0, 148, W, 108, '#234029');
      }
    };

    const drawFrame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - lastNow) / 1000));
      lastNow = now;
      const ambientT = (now - startNow) / 1000;

      if (isPlayingRef.current && !hasFinishedRef.current) {
        const nextT = timelineRef.current + dt;
        if (nextT >= TOTAL_DURATION) {
          timelineRef.current = TOTAL_DURATION;
          hasFinishedRef.current = true;
          isPlayingRef.current = false;
          setHasFinished(true);
          setIsPlaying(false);
        } else {
          timelineRef.current = nextT;
        }
      }

      const t = timelineRef.current;
      const { index, localT, localProgress } = getSceneAtTime(t);
      if (index !== sceneIdxRef.current) {
        sceneIdxRef.current = index;
        setSceneIdx(index);
      }

      // Update segmented timeline progress bars directly without React re-renders
      for (let i = 0; i < 4; i++) {
        const bar = progressBarRefs.current[i];
        if (!bar) continue;
        let fill = 0;
        if (t >= SCENE_STARTS[i] + SCENE_DURATIONS[i]) {
          fill = 1;
        } else if (t > SCENE_STARTS[i]) {
          fill = clamp01((t - SCENE_STARTS[i]) / SCENE_DURATIONS[i]);
        }
        bar.style.transform = `scaleX(${fill.toFixed(4)})`;
      }

      // Compute smooth layer opacities & Ken Burns camera motion for all 4 frames
      const rm = reducedMotionRef.current;
      const opacities = [0, 0, 0, 0];

      // Cut/dissolve timings:
      // 0 -> 1: sharp white headlight impact flash at SCENE_STARTS[1] (crossfade 0.25s hidden behind flash)
      // 1 -> 2: seamless slow pixel dissolve (0.95s) because Frame 2 & Frame 3 share the exact truck & Aurelion layout!
      // 2 -> 3: radiant golden-violet summoning portal dissolve (0.75s) paired with golden flash
      const t1 = SCENE_STARTS[1];
      const t2 = SCENE_STARTS[2];
      const t3 = SCENE_STARTS[3];

      if (t < t1 - 0.12) {
        opacities[0] = 1;
      } else if (t < t1 + 0.16) {
        const k = clamp01((t - (t1 - 0.12)) / 0.28);
        opacities[0] = 1 - k;
        opacities[1] = k;
      } else if (t < t2 - 0.45) {
        opacities[1] = 1;
      } else if (t < t2 + 0.5) {
        const k = easeInOutQuad((t - (t2 - 0.45)) / 0.95);
        opacities[1] = 1 - k;
        opacities[2] = k;
      } else if (t < t3 - 0.3) {
        opacities[2] = 1;
      } else if (t < t3 + 0.45) {
        const k = easeInOutQuad((t - (t3 - 0.3)) / 0.75);
        opacities[2] = 1 - k;
        opacities[3] = k;
      } else {
        opacities[3] = 1;
      }

      // Scene 0: oncoming truck push-in + escalating rumble shake in final 1.3s
      const p0 = clamp01(t / SCENE_DURATIONS[0]);
      const rumbleAmt = rm ? 0 : Math.pow(clamp01((p0 - 0.72) / 0.28), 2);
      const shakeX0 = rumbleAmt * Math.sin(ambientT * 64) * 4.5;
      const shakeY0 = rumbleAmt * Math.cos(ambientT * 53) * 3.0;
      const scale0 = rm ? 1 : 1.0 + Math.pow(p0, 1.35) * 0.11;

      // Scene 1: slow reverent settle toward Aurelion's outstretched hand (aligns neatly into Scene 2 at end!)
      const p1 = clamp01((t - t1) / SCENE_DURATIONS[1]);
      const scale1 = rm ? 1 : 1.045 - easeOutCubic(p1) * 0.045;
      const tx1 = rm ? 0 : (1 - easeOutCubic(p1)) * -1.2;

      // Scene 2: rises directly out of Scene 1 at scale 1.0 then swells with summoning circle energy
      const p2 = clamp01((t - t2) / SCENE_DURATIONS[2]);
      const pulse2 = rm ? 0 : Math.sin(ambientT * 4.2) * 0.004 * clamp01(p2 * 2);
      const scale2 = rm ? 1 : 1.0 + easeInOutQuad(p2) * 0.065 + pulse2;
      const ty2 = rm ? 0 : -easeInOutQuad(p2) * 1.4;

      // Scene 3: gentle sweeping isekai horizon pullback & breathing float
      const p3 = clamp01((t - t3) / SCENE_DURATIONS[3]);
      const drift3 = rm ? 0 : Math.sin(ambientT * 0.45) * 0.45;
      const scale3 = rm ? 1 : 1.065 - easeOutCubic(p3) * 0.055;
      const ty3 = rm ? 0 : (1 - easeOutCubic(p3)) * -1.8 + drift3 * 0.35;

      const transforms = [
        `translate3d(${shakeX0.toFixed(2)}px, ${shakeY0.toFixed(2)}px, 0) scale(${scale0.toFixed(4)})`,
        `translate3d(${tx1.toFixed(2)}%, 0, 0) scale(${scale1.toFixed(4)})`,
        `translate3d(0, ${ty2.toFixed(2)}%, 0) scale(${scale2.toFixed(4)})`,
        `translate3d(${drift3.toFixed(2)}%, ${ty3.toFixed(2)}%, 0) scale(${scale3.toFixed(4)})`,
      ];

      for (let i = 0; i < 4; i++) {
        const layer = imgLayerRefs.current[i];
        if (!layer) continue;
        const op = opacities[i];
        layer.style.opacity = op.toFixed(4);
        layer.style.transform = transforms[i];
        layer.style.visibility = op > 0.002 ? 'visible' : 'hidden';
      }

      // Transition Flash Overlay (headlight whiteout at t1, golden pact eruption at t2, arcane rebirth portal at t3)
      const flashEl = flashRef.current;
      if (flashEl) {
        const distT1 = Math.abs(t - t1);
        const distT2 = Math.abs(t - t2);
        const distT3 = Math.abs(t - t3);

        if (distT1 < 0.52) {
          // Sharp blinding white-gold headlight flash
          const strength = t < t1
            ? Math.pow(clamp01(1 - (t1 - t) / 0.38), 1.8)
            : Math.pow(clamp01(1 - (t - t1) / 0.52), 1.4);
          flashEl.style.opacity = (rm ? strength * 0.45 : strength * 0.96).toFixed(3);
          flashEl.style.background =
            'radial-gradient(circle at 50% 62%, #ffffff 0%, #fff7d1 46%, rgba(255,232,160,0.92) 100%)';
        } else if (distT2 < 0.55) {
          // Soft warm amber ignition shimmer when hands clasp
          const strength = Math.pow(clamp01(1 - distT2 / 0.55), 1.6);
          flashEl.style.opacity = (rm ? strength * 0.14 : strength * 0.34).toFixed(3);
          flashEl.style.background =
            'radial-gradient(circle at 46% 64%, rgba(255,234,138,0.95) 0%, rgba(255,134,36,0.65) 48%, rgba(160,34,12,0.12) 100%)';
        } else if (distT3 < 0.65) {
          // Radiant golden-violet isekai summoning burst
          const strength = Math.pow(clamp01(1 - distT3 / 0.65), 1.45);
          flashEl.style.opacity = (rm ? strength * 0.38 : strength * 0.88).toFixed(3);
          flashEl.style.background =
            'radial-gradient(circle at 50% 56%, #fff9db 0%, #ffd269 36%, rgba(154,96,216,0.72) 78%, rgba(30,22,58,0.45) 100%)';
        } else {
          flashEl.style.opacity = '0';
        }
      }

      // Crisp 256x256 pixel-art atmospheric particle & lighting overlay canvas
      if (ctx) {
        ctx.clearRect(0, 0, W, H);

        // Render fallback pixel art only if the current scene image failed to load
        const currentSceneId = (['final_crossing', 'ember_patron', 'pact_of_ash', 'second_life'] as const)[index];
        if (failedImagesRef.current[currentSceneId]) {
          drawFallbackScene(currentSceneId, ambientT);
        }

        const motionScale = rm ? 0.25 : 1;

        // Scene I FX: slanted midnight rain streaks, marker glow flicker, escalating volumetric headlight beams
        if (opacities[0] > 0.02) {
          ctx.save();
          ctx.globalAlpha = opacities[0];

          const flare = Math.pow(p0, 2.0);
          // Volumetric headlight bloom around both oncoming truck lamps (x=110,143, y=144)
          const lamps = [110, 143];
          for (const lx of lamps) {
            const r = 18 + flare * 56 + Math.sin(ambientT * 28 + lx) * 2.2 * motionScale;
            const grad = ctx.createRadialGradient(lx, 144, 2, lx, 144, r);
            grad.addColorStop(0, `rgba(255, 252, 224, ${(0.28 + flare * 0.56).toFixed(3)})`);
            grad.addColorStop(0.45, `rgba(255, 236, 158, ${(0.12 + flare * 0.32).toFixed(3)})`);
            grad.addColorStop(1, 'rgba(255, 220, 120, 0)');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(lx, 144, r, 0, Math.PI * 2);
            ctx.fill();
          }

          // Pulsing amber cab clearance lights
          const markerPulse = 0.22 + 0.14 * Math.sin(ambientT * 9);
          for (const mx of [110, 144]) {
            const g = ctx.createRadialGradient(mx, 118, 1, mx, 118, 12);
            g.addColorStop(0, `rgba(255, 178, 56, ${markerPulse.toFixed(3)})`);
            g.addColorStop(1, 'rgba(255, 140, 20, 0)');
            ctx.fillStyle = g;
            ctx.fillRect(mx - 12, 106, 24, 24);
          }

          // Animated pixel headlight streak beams tearing forward as impact approaches
          if (!rm) {
            for (let b = 0; b < 5; b++) {
              const angle = 0.72 + b * 0.14 + Math.sin(ambientT * 10 + b) * 0.02;
              const len = 26 + flare * 52 + ((ambientT * 70 + b * 17) % 16);
              ctx.strokeStyle = `rgba(255, 249, 205, ${(0.14 + flare * 0.36).toFixed(3)})`;
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.moveTo(143, 144);
              ctx.lineTo(143 + Math.cos(angle) * len, 144 + Math.sin(angle) * len);
              ctx.stroke();
            }
          }

          // Crisp pixel rain streaks cutting diagonally through the headlights
          const rainCount = rm ? 14 : 44;
          for (let i = 0; i < rainCount; i++) {
            const seed = i * 97.3;
            const rx = ((seed * 3.1 - ambientT * (65 * motionScale)) % (W + 40) + (W + 40)) % (W + 40) - 20;
            const ry = ((seed * 5.7 + ambientT * (260 * motionScale)) % (H + 24)) - 12;
            const inBeam = ry > 136 && ry < 214 && rx > 86 && rx < 176;
            ctx.fillStyle = inBeam
              ? 'rgba(255, 246, 202, 0.55)'
              : 'rgba(182, 204, 232, 0.24)';
            ctx.fillRect(Math.floor(rx), Math.floor(ry), 1, 6);
            ctx.fillRect(Math.floor(rx - 1), Math.floor(ry + 5), 1, 5);
          }

          ctx.restore();
        }

        // Scene II FX: Aurelion's palm firelight, quiet headlamp shimmer, rising square embers
        if (opacities[1] > 0.02) {
          ctx.save();
          ctx.globalAlpha = opacities[1];

          // Breathing amber-crimson aura around Aurelion's figure & extended burning palm (x=173, y=154)
          const pulse = 0.5 + 0.5 * Math.sin(ambientT * 4.5);
          const auraHead = ctx.createRadialGradient(204, 144, 4, 204, 144, 58 + pulse * 12);
          auraHead.addColorStop(0, `rgba(255, 198, 72, ${(0.12 + pulse * 0.08).toFixed(3)})`);
          auraHead.addColorStop(0.5, `rgba(235, 84, 22, ${(0.08 + pulse * 0.05).toFixed(3)})`);
          auraHead.addColorStop(1, 'rgba(160, 24, 8, 0)');
          ctx.fillStyle = auraHead;
          ctx.fillRect(136, 76, 120, 140);

          const auraHand = ctx.createRadialGradient(173, 154, 2, 173, 154, 30 + pulse * 8);
          auraHand.addColorStop(0, `rgba(255, 240, 148, ${(0.3 + pulse * 0.14).toFixed(3)})`);
          auraHand.addColorStop(1, 'rgba(255, 140, 28, 0)');
          ctx.fillStyle = auraHand;
          ctx.fillRect(135, 116, 76, 76);

          // Soft idling headlamp shimmer on the halted truck
          for (const lx of [96, 123]) {
            const g = ctx.createRadialGradient(lx, 156, 1, lx, 156, 16 + pulse * 3);
            g.addColorStop(0, `rgba(255, 240, 182, ${(0.14 + pulse * 0.06).toFixed(3)})`);
            g.addColorStop(1, 'rgba(255, 210, 120, 0)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(lx, 156, 18, 0, Math.PI * 2);
            ctx.fill();
          }

          // Rising crisp square pixel embers drifting upward from Aurelion's living flame
          const emberCount = rm ? 10 : 26;
          for (let i = 0; i < emberCount; i++) {
            const baseX = 152 + ((i * 29) % 58);
            const driftX = Math.sin(ambientT * 1.9 + i * 1.3) * 8 * motionScale;
            const ey = 166 - ((ambientT * (18 + (i % 5) * 6) * motionScale + i * 23) % 146);
            const size = i % 4 === 0 ? 3 : 2;
            const alpha = clamp01(ey / 38) * (0.42 + 0.45 * Math.sin(ambientT * 6 + i));
            const color =
              i % 3 === 0
                ? `rgba(255, 232, 128, ${alpha.toFixed(2)})`
                : `rgba(255, 118, 28, ${alpha.toFixed(2)})`;
            px(baseX + driftX, ey, size, size, color);
          }

          ctx.restore();
        }

        // Scene III FX: Golden arcane summoning circle eruption, spiraling sparks, pulsing clasped hands
        if (opacities[2] > 0.02) {
          ctx.save();
          ctx.globalAlpha = opacities[2];

          const energy = clamp01(0.25 + p2 * 0.95);
          const surge = 0.5 + 0.5 * Math.sin(ambientT * 6.5);

          // Glowing golden burst at the clasped hands (center ~176, 134) & offhand flame (226, 128)
          const claspGlow = ctx.createRadialGradient(176, 134, 2, 176, 134, 38 + energy * 24 + surge * 8);
          claspGlow.addColorStop(0, `rgba(255, 250, 198, ${(0.28 + energy * 0.22).toFixed(3)})`);
          claspGlow.addColorStop(0.45, `rgba(255, 188, 66, ${(0.14 + energy * 0.14).toFixed(3)})`);
          claspGlow.addColorStop(1, 'rgba(255, 110, 20, 0)');
          ctx.fillStyle = claspGlow;
          ctx.beginPath();
          ctx.arc(176, 134, 72, 0, Math.PI * 2);
          ctx.fill();

          const offGlow = ctx.createRadialGradient(226, 128, 1, 226, 128, 22 + surge * 6);
          offGlow.addColorStop(0, `rgba(255, 212, 102, ${(0.22 + surge * 0.12).toFixed(3)})`);
          offGlow.addColorStop(1, 'rgba(255, 110, 20, 0)');
          ctx.fillStyle = offGlow;
          ctx.beginPath();
          ctx.arc(226, 128, 28, 0, Math.PI * 2);
          ctx.fill();

          // Rotating golden pixel rune dots along the cobblestone summoning ellipse (center 170, 196)
          const runeCount = rm ? 12 : 24;
          for (let i = 0; i < runeCount; i++) {
            const a = ambientT * 0.95 * motionScale + (i * Math.PI * 2) / runeCount;
            const rx = 170 + Math.cos(a) * (74 + Math.sin(ambientT * 3 + i) * 2);
            const ry = 196 + Math.sin(a) * 22;
            const bright = 0.4 + 0.55 * Math.sin(ambientT * 5 + i * 0.9);
            px(
              rx,
              ry,
              i % 3 === 0 ? 3 : 2,
              2,
              `rgba(255, 232, 128, ${(bright * energy).toFixed(2)})`
            );
          }

          // Spiraling ascending golden & amber-ember sparks lifting into the night sky
          const sparkCount = rm ? 12 : 34;
          for (let i = 0; i < sparkCount; i++) {
            const cycle = ((ambientT * (0.28 + (i % 4) * 0.07) * motionScale + i * 0.13) % 1);
            const ang = cycle * Math.PI * 4 + i * 1.1;
            const radius = 52 * (1 - cycle * 0.35) + (i % 3) * 9;
            const sx = 170 + Math.cos(ang) * radius;
            const sy = 194 - cycle * 184;
            const alpha = Math.sin(cycle * Math.PI) * 0.9;
            const col =
              i % 3 === 0
                ? `rgba(255, 248, 190, ${alpha.toFixed(2)})`
                : i % 3 === 1
                  ? `rgba(255, 186, 64, ${alpha.toFixed(2)})`
                  : `rgba(255, 108, 32, ${alpha.toFixed(2)})`;
            px(sx, sy, i % 4 === 0 ? 3 : 2, i % 5 === 0 ? 3 : 2, col);
          }

          ctx.restore();
        }

        // Scene IV FX: Isekai twilight-dawn sky shimmer, trailing cloak embers, drifting mana motes, waystone glow
        if (opacities[3] > 0.02) {
          ctx.save();
          ctx.globalAlpha = opacities[3];

          // Gentle warm twilight rays sweeping from the upper valley horizon
          const dawnPulse = 0.5 + 0.5 * Math.sin(ambientT * 1.4);
          const horizonGlow = ctx.createRadialGradient(128, 92, 6, 128, 92, 98);
          horizonGlow.addColorStop(0, `rgba(255, 224, 140, ${(0.07 + dawnPulse * 0.06).toFixed(3)})`);
          horizonGlow.addColorStop(0.55, `rgba(186, 128, 222, ${(0.04 + dawnPulse * 0.03).toFixed(3)})`);
          horizonGlow.addColorStop(1, 'rgba(30, 22, 58, 0)');
          ctx.fillStyle = horizonGlow;
          ctx.fillRect(0, 0, W, 190);

          // Shimmering arcane rune waystone pulse (center-left cliff edge x=116, y=194 in Frame 4)
          const stonePulse = 0.5 + 0.5 * Math.sin(ambientT * 3.1);
          const stoneGlow = ctx.createRadialGradient(116, 194, 1, 116, 194, 24 + stonePulse * 8);
          stoneGlow.addColorStop(0, `rgba(130, 232, 255, ${(0.24 + stonePulse * 0.18).toFixed(3)})`);
          stoneGlow.addColorStop(1, 'rgba(110, 205, 255, 0)');
          ctx.fillStyle = stoneGlow;
          ctx.fillRect(82, 160, 68, 68);

          // Twinkling stars high in the indigo isekai sky
          const stars: Array<[number, number]> = [
            [26, 22], [58, 14], [94, 30], [168, 18], [218, 26], [238, 48], [38, 52], [116, 16],
          ];
          for (let i = 0; i < stars.length; i++) {
            const [sx, sy] = stars[i];
            const tw = 0.2 + 0.65 * Math.max(0, Math.sin(ambientT * 2.4 + i * 1.7));
            px(sx, sy, 2, 2, `rgba(255, 246, 214, ${tw.toFixed(2)})`);
          }

          // Trailing ember sparks drifting leftward off the reborn traveler's cloak
          const cloakSparks = rm ? 6 : 16;
          for (let i = 0; i < cloakSparks; i++) {
            const phase = (ambientT * (0.24 + (i % 3) * 0.06) * motionScale + i * 0.17) % 1;
            const sx = 66 - phase * 48;
            const sy = 198 - phase * 24 + Math.sin(phase * 8 + i) * 6;
            const alpha = Math.sin(phase * Math.PI) * 0.85;
            px(
              sx,
              sy,
              2,
              2,
              i % 2 === 0
                ? `rgba(255, 214, 102, ${alpha.toFixed(2)})`
                : `rgba(255, 136, 42, ${alpha.toFixed(2)})`
            );
          }

          // Soft drifting golden-cyan isekai mana motes across the valley
          const moteCount = rm ? 8 : 22;
          for (let i = 0; i < moteCount; i++) {
            const mx = ((i * 43 + ambientT * (7 + (i % 3) * 3) * motionScale) % (W + 12)) - 6;
            const my = ((i * 31 + Math.sin(ambientT * 1.1 + i * 1.4) * 14 - ambientT * 6 * motionScale) % H + H) % H;
            const alpha = 0.25 + 0.5 * (0.5 + 0.5 * Math.sin(ambientT * 2.8 + i * 2.1));
            const col =
              i % 3 === 0
                ? `rgba(154, 240, 255, ${alpha.toFixed(2)})`
                : `rgba(255, 228, 138, ${alpha.toFixed(2)})`;
            px(mx, my, 2, 2, col);
          }

          ctx.restore();
        }
      }

      // Silence unused local variable lint
      void localT;
      void localProgress;

      rafId = requestAnimationFrame(drawFrame);
    };

    rafId = requestAnimationFrame(drawFrame);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const current = scenes[sceneIdx];
  const isFirst = sceneIdx === 0;
  const isLast = sceneIdx === scenes.length - 1;

  const resolvedCta =
    ctaLabel ??
    (mode === 'new_game'
      ? 'Create Your Hero'
      : mode === 'preview'
        ? 'Return to Menu'
        : `Return to ${realm}`);

  const resolvedSkip =
    skipLabel ?? (mode === 'new_game' ? 'Skip to Creation' : 'Close');

  const frameGlowClass =
    current.accentTone === 'headlight'
      ? 'shadow-[inset_0_0_56px_rgba(255,244,185,0.18)]'
      : current.accentTone === 'ember'
        ? 'shadow-[inset_0_0_72px_rgba(240,104,24,0.3)]'
        : current.accentTone === 'summon'
          ? 'shadow-[inset_0_0_80px_rgba(255,192,68,0.34)]'
          : 'shadow-[inset_0_0_60px_rgba(148,198,255,0.2)]';

  const backdropAuraClass =
    current.accentTone === 'ember'
      ? 'bg-[radial-gradient(circle_at_35%_50%,rgba(196,62,18,0.22),transparent_62%)]'
      : current.accentTone === 'summon'
        ? 'bg-[radial-gradient(circle_at_35%_50%,rgba(232,148,34,0.26),transparent_64%)]'
        : current.accentTone === 'headlight'
          ? 'bg-[radial-gradient(circle_at_35%_50%,rgba(235,222,168,0.13),transparent_58%)]'
          : 'bg-[radial-gradient(circle_at_35%_50%,rgba(124,104,196,0.2),transparent_64%)]';

  return (
    <div className="fixed inset-0 z-50 bg-[#060508]/96 flex items-center justify-center p-3 md:p-5 overflow-y-auto">
      {/* Subtle atmospheric aura behind the panel */}
      <div
        className={`pointer-events-none fixed inset-0 transition-all duration-700 ${backdropAuraClass}`}
      />

      <div className="rpg-panel relative max-w-5xl w-full p-4 md:p-5 my-auto">
        <PixelCornerRivets size={14} tone="gold" />

        {/* Top Bar */}
        <div className="flex items-center justify-between gap-3 mb-3">
          <div className="flex items-center gap-3 min-w-0">
            <PixelWaxSeal
              variant={
                current.accentTone === 'ember' || current.accentTone === 'summon'
                  ? 'crimson'
                  : 'gold'
              }
              size={34}
            />
            <div className="min-w-0">
              <div className="text-[11px] font-mono-tabular uppercase tracking-[0.18em] text-[#e6c478] truncate">
                {current.chapter}
              </div>
              <h2 className="font-display text-lg md:text-2xl font-bold text-[#f7e7c0] truncate">
                {current.title}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                if (voiceState.mode === 'off') {
                  voiceActing.setMode('offline');
                } else {
                  voiceActing.setMode('off');
                }
              }}
              aria-label={voiceState.mode === 'off' ? 'Enable narrator voice' : 'Mute narrator voice'}
              className="rpg-btn px-2.5 py-2 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              {voiceState.mode === 'off' ? <VolumeX size={13} /> : <Volume2 size={13} />}
              {voiceState.mode === 'off' ? 'Voice Off' : 'Voice'}
            </button>

            <button
              type="button"
              onClick={handleTogglePlay}
              aria-label={hasFinished ? 'Replay intro' : isPlaying ? 'Pause intro' : 'Play intro'}
              className="rpg-btn px-3 py-2 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              {hasFinished ? (
                <>
                  <RotateCcw size={13} />
                  Replay
                </>
              ) : isPlaying ? (
                <>
                  <Pause size={13} />
                  Pause
                </>
              ) : (
                <>
                  <Play size={13} />
                  Play
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onComplete}
              className="rpg-btn px-3.5 py-2 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <SkipForward size={13} />
              {resolvedSkip}
            </button>
          </div>
        </div>

        <PixelFiligreeRule className="mb-3.5" />

        {/* Side-by-side layout on desktop so all four 1:1 pixel-art frames shine large and uncropped */}
        <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] gap-4 md:gap-5 items-stretch">
          {/* Animated Pixel-Art Stage */}
          <div className="rpg-inset p-1.5 bg-[#07060a] flex flex-col">
            <div className="relative aspect-square w-full max-h-[54vh] md:max-h-[62vh] mx-auto overflow-hidden bg-[#050508] border border-[#4a3723]/85">
              {/* All 4 pixel-art frames pre-mounted for flicker-free crossfades & camera motion */}
              {scenes.map((scene, idx) => (
                <div
                  key={scene.id}
                  ref={(el) => {
                    imgLayerRefs.current[idx] = el;
                  }}
                  className="absolute inset-0 will-change-transform"
                  style={{
                    opacity: idx === 0 ? 1 : 0,
                    visibility: idx === 0 ? 'visible' : 'hidden',
                  }}
                >
                  {!failedImages[scene.id] && (
                    <img
                      src={scene.imageSrc}
                      alt={idx === sceneIdx ? scene.imageAlt : ''}
                      aria-hidden={idx !== sceneIdx}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedImages((prev) => ({ ...prev, [scene.id]: true }))
                      }
                      className="w-full h-full object-cover block select-none pointer-events-none"
                    />
                  )}
                </div>
              ))}

              {/* Crisp pixel-art atmospheric particle & lighting overlay canvas */}
              <canvas
                ref={fxCanvasRef}
                width={256}
                height={256}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-10 w-full h-full block"
                style={{ imageRendering: 'pixelated' }}
              />

              {/* Subtle cinematic vignette */}
              <div
                className={`pointer-events-none absolute inset-0 z-20 transition-shadow duration-700 ${frameGlowClass}`}
                style={{
                  background:
                    'radial-gradient(circle at center, transparent 56%, rgba(4,3,8,0.62) 100%)',
                }}
              />

              {/* Headlight impact & golden summoning transition flash layer */}
              <div
                ref={flashRef}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-30"
                style={{ opacity: 0 }}
              />

              {/* Bottom letterbox subtitle caption */}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-[#050408]/92 via-[#050408]/58 to-transparent px-3.5 pt-8 pb-2.5">
                <p
                  key={current.id}
                  className="text-center font-serif italic text-[13px] md:text-[14px] text-[#f7e7c0] drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)] leading-snug"
                >
                  {current.captionLine}
                </p>
              </div>
            </div>

            {/* Interactive 4-chapter cinematic progress timeline */}
            <div
              className="mt-2 px-1 grid grid-cols-4 gap-1.5"
              role="tablist"
              aria-label="Cinematic scene timeline"
            >
              {scenes.map((s, idx) => {
                const isActive = idx === sceneIdx;
                return (
                  <button
                    key={s.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => jumpToScene(idx)}
                    className="group text-left cursor-pointer focus:outline-none"
                    title={`Jump to Scene ${s.roman}: ${s.title}`}
                  >
                    <div className="h-1.5 w-full bg-[#1a130d] border border-[#4a3723] overflow-hidden">
                      <div
                        ref={(el) => {
                          progressBarRefs.current[idx] = el;
                        }}
                        className={`h-full w-full origin-left ${
                          s.accentTone === 'ember'
                            ? 'bg-gradient-to-r from-[#b83b16] to-[#ff9b36]'
                            : s.accentTone === 'summon'
                              ? 'bg-gradient-to-r from-[#c7741a] to-[#ffe07d]'
                              : s.accentTone === 'dawn'
                                ? 'bg-gradient-to-r from-[#b58732] to-[#98e2ff]'
                                : 'bg-gradient-to-r from-[#a6925c] to-[#fff2b8]'
                        }`}
                        style={{ transform: 'scaleX(0)' }}
                      />
                    </div>
                    <div
                      className={`mt-1 text-[10px] font-mono-tabular uppercase tracking-wider truncate transition-colors ${
                        isActive
                          ? 'text-[#f5d684] font-bold'
                          : 'text-[#8c785c] group-hover:text-[#d4bc8e]'
                      }`}
                    >
                      {s.roman}. {s.shortLabel}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="mt-1 px-2 py-1 flex items-center justify-between gap-2 text-[11px] font-mono-tabular text-[#d4bc8e] border-t border-[#4a3723]/70">
              <span className="truncate">{current.subtitle}</span>
              <span className="text-[#f0c659] shrink-0">
                {reducedMotion ? 'Gentle · ' : ''}Scene {sceneIdx + 1} / {scenes.length}
              </span>
            </div>
          </div>

          {/* Right Column: Chronicle Copy & Controls */}
          <div className="flex flex-col justify-between gap-3.5">
            <div className="rpg-parchment p-5 md:p-6 text-[#2b1a0f] flex-1 flex flex-col justify-between gap-4">
              <div className="space-y-4">
                <div className="flex items-center justify-between border-b border-[#8c6b3f]/45 pb-2.5 text-[11px] font-mono-tabular uppercase tracking-[0.16em] text-[#6d451d]">
                  <span>Cinderbound Prologue</span>
                  <span>{current.phaseLabel}</span>
                </div>

                <div key={current.id} className="space-y-3.5">
                  {current.paragraphs.map((line, i) => (
                    <p
                      key={i}
                      className={`text-[15px] leading-relaxed font-serif ${
                        i === 0
                          ? 'first-letter:text-3xl first-letter:font-display first-letter:font-bold first-letter:text-[#7c2612] first-letter:mr-1 first-letter:float-left first-letter:leading-none'
                          : ''
                      }`}
                    >
                      {line}
                    </p>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-[#8c6b3f]/45 flex items-center gap-2 text-xs font-semibold text-[#6b3414]">
                {current.accentTone === 'ember' || current.accentTone === 'summon' ? (
                  <Flame size={14} className="shrink-0 text-[#a83614]" />
                ) : (
                  <Sparkles size={14} className="shrink-0 text-[#8a5a18]" />
                )}
                <span>{current.blessing}</span>
              </div>
            </div>

            {/* Bottom Controls */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5" aria-label="Scene selector">
                  {scenes.map((s, idx) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => jumpToScene(idx)}
                      aria-label={`Scene ${idx + 1}: ${s.title}`}
                      className={`h-8 px-2.5 text-[11px] font-mono-tabular font-bold border-2 cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                        idx === sceneIdx
                          ? 'bg-[#b57a29] border-[#f5d684] text-[#1c1008]'
                          : 'bg-[#1c140e] border-[#574028] text-[#c7ae84] hover:border-[#b57a29]'
                      }`}
                    >
                      {s.roman}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  {!isFirst && (
                    <button
                      type="button"
                      onClick={handlePrev}
                      className="rpg-btn px-3.5 py-2 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <ChevronLeft size={14} />
                      Back
                    </button>
                  )}
                  {!isLast ? (
                    <button
                      type="button"
                      onClick={handleNext}
                      className="rpg-btn-gold px-5 py-2 text-xs font-display tracking-wide inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      Continue
                      <ChevronRight size={14} />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={onComplete}
                      className={`rpg-btn-gold px-5 py-2 text-xs font-display tracking-wide inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                        hasFinished
                          ? 'ring-2 ring-[#f5d684]/80 shadow-[0_0_20px_rgba(245,196,86,0.45)]'
                          : ''
                      }`}
                    >
                      {resolvedCta}
                      <ChevronRight size={14} />
                    </button>
                  )}
                </div>
              </div>

              <div className="text-[11px] font-mono-tabular text-[#8f7b5d] text-right">
                P · Play/Pause &nbsp;·&nbsp; Enter / Space · Next &nbsp;·&nbsp; Arrows · Jump &nbsp;·&nbsp; Esc · Skip
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
