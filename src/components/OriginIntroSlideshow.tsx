import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, SkipForward, Sparkles } from 'lucide-react';
import {
  PixelCornerRivets,
  PixelFiligreeRule,
  PixelWaxSeal,
} from './MedievalChrome';

interface OriginIntroSlideshowProps {
  characterName: string;
  worldName: string;
  onComplete: () => void;
}

interface IntroSlide {
  chapter: string;
  title: string;
  subtitle: string;
  scene: 'former_death' | 'ember_veil' | 'five_provinces' | 'new_dawn';
  paragraphs: string[];
  blessing: string;
}

export function OriginIntroSlideshow({
  characterName,
  worldName,
  onComplete,
}: OriginIntroSlideshowProps) {
  const [slideIdx, setSlideIdx] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const hero = characterName.trim() || 'Traveler';
  const realm = worldName.trim() || 'Oakhaven';

  const slides: IntroSlide[] = [
    {
      chapter: 'Chapter I · Before the Veil',
      title: 'The End of Your Former Life',
      subtitle: 'Last Breath Upon Cold Stones',
      scene: 'former_death',
      paragraphs: [
        `Midnight rain drummed across wet cobblestones on the final night of your old life, ${hero}. When cold misfortune and failing breath extinguished your lantern, the clamor of that world faded into quiet silver mist.`,
        'Nothing remained of hearth, kin, or tomorrow—only an unbroken ember of resolve refusing to surrender to the dark.',
      ],
      blessing: 'A mortal chapter closed beneath falling rain.',
    },
    {
      chapter: 'Chapter II · Beyond the Veil',
      title: 'Summoned by the Ember Patron',
      subtitle: 'An Oath Forged Between Worlds',
      scene: 'ember_veil',
      paragraphs: [
        'Adrift between waking stars and ancient silence, your fading spirit crossed the path of Aurelion—keeper of the Last Ember.',
        'Rather than let your soul scatter into frost and shadow, Aurelion wove your memory into a living vessel of bone, iron, and will, granting you a second chance beneath a medieval sky.',
      ],
      blessing: 'Your spirit crossed the threshold unchained.',
    },
    {
      chapter: 'Chapter III · The Living Frontier',
      title: 'Five Provinces of Craft & Crown',
      subtitle: 'Timber, Grain, Steel & Song',
      scene: 'five_provinces',
      paragraphs: [
        'Beyond the Hearth stretch five distinct lands: verdant Heartlands, snow-crowned Frostfang Reach, misty Thornmire Fen, golden Suncrest Highlands, and cindered Ashen Marches.',
        'By sun and starlight the roads welcome peaceful travel, farming, baking, smithing, and trade—while only the dreaded Blood Moon stirs warbands from ancient keeps.',
      ],
      blessing: 'Quiet days reward the builder; Blood Moons test the brave.',
    },
    {
      chapter: 'Chapter IV · Dawn in ' + realm,
      title: 'Welcome to Your New Life',
      subtitle: 'May Fortune Walk Beside You',
      scene: 'new_dawn',
      paragraphs: [
        `Step now onto the morning soil of ${realm}, ${hero}. Mill grain for loaves, quench blades at the anvil, befriend townsfolk, and carve a lasting home across the provinces.`,
        'Welcome to this new world—may your hearth stay warm, your harvests stand tall, and good luck guard every league you wander.',
      ],
      blessing: `Good luck, ${hero}. Dawn awaits beyond the gate.`,
    },
  ];

  const current = slides[slideIdx];
  const isFirst = slideIdx === 0;
  const isLast = slideIdx === slides.length - 1;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onComplete();
      } else if (e.key === 'ArrowRight' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (slideIdx >= slides.length - 1) onComplete();
        else setSlideIdx((idx) => Math.min(slides.length - 1, idx + 1));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setSlideIdx((idx) => Math.max(0, idx - 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [slideIdx, slides.length, onComplete]);

  // Animated 160x96 pixel-art diorama renderer
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;

    const W = 160;
    const H = 96;
    let rafId = 0;
    const start = performance.now();

    const px = (x: number, y: number, w: number, h: number, color: string) => {
      ctx.fillStyle = color;
      ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    };

    const draw = (now: number) => {
      const t = (now - start) / 1000;
      ctx.clearRect(0, 0, W, H);

      if (current.scene === 'former_death') {
        // Midnight stormy sky
        px(0, 0, W, 62, '#0b0e18');
        px(0, 18, W, 24, '#111626');
        px(0, 42, W, 20, '#181f33');
        // Pale crescent moon behind storm clouds
        px(124, 10, 9, 9, '#d6deeb');
        px(127, 9, 8, 8, '#0b0e18');
        // Cloud bands
        const cShift = Math.floor(t * 2) % 30;
        px(12 + cShift, 14, 34, 4, '#1b2338');
        px(76 - Math.floor(cShift * 0.5), 20, 42, 5, '#171d30');
        // Old city silhouettes (gabled roofs & belfry)
        px(0, 38, 28, 24, '#080b12');
        px(6, 30, 14, 8, '#080b12');
        px(28, 44, 24, 18, '#0d111c');
        px(54, 34, 22, 28, '#090d16');
        px(62, 22, 6, 12, '#090d16');
        px(64, 18, 2, 4, '#090d16');
        px(80, 42, 34, 20, '#0d121f');
        px(118, 36, 42, 26, '#080b12');
        // Warm distant window specks going dark
        px(12, 44, 3, 4, '#6b4e2b');
        px(64, 39, 2, 3, '#826133');

        // Wet cobblestone street
        px(0, 62, W, 34, '#1a1e29');
        for (let y = 64; y < H; y += 5) {
          for (let x = ((y % 10) * 3); x < W; x += 12) {
            px(x, y, 10, 4, '#242938');
            px(x + 1, y, 8, 1, '#31384c');
          }
        }
        // Iron streetlamp post + warm amber halo
        px(36, 26, 2, 38, '#2d3342');
        px(35, 24, 6, 4, '#2d3342');
        px(38, 25, 3, 3, '#f7d66d');
        ctx.fillStyle = 'rgba(247, 214, 109, 0.14)';
        ctx.fillRect(28, 18, 22, 16);
        // Fallen traveler silhouette & sputtering hand lantern
        px(84, 70, 18, 5, '#12151f');
        px(80, 72, 6, 4, '#1f2536');
        px(100, 71, 6, 4, '#593b22');
        const lanternOn = Math.sin(t * 7) > -0.35;
        px(108, 71, 4, 4, '#2d3342');
        px(109, 72, 2, 2, lanternOn ? '#f59f3b' : '#573619');
        // Rising pale soul sparks drifting upward from your fallen body
        for (let s = 0; s < 10; s++) {
          const prog = ((t * 0.45 + s * 0.13) % 1);
          const sx = 90 + Math.sin(t * 2.5 + s) * 7 + s * 0.6;
          const sy = 68 - prog * 54;
          px(sx, sy, s % 2 === 0 ? 2 : 1, s % 2 === 0 ? 2 : 1, prog < 0.7 ? '#b8e8ff' : '#f7d66d');
        }
        // Slanted pixel rain streaks
        ctx.fillStyle = 'rgba(155, 194, 232, 0.45)';
        for (let r = 0; r < 24; r++) {
          const rx = (r * 17 + Math.floor(t * 28)) % W;
          const ry = (r * 13 + Math.floor(t * 64)) % 88;
          ctx.fillRect(rx, ry, 1, 5);
        }
      } else if (current.scene === 'ember_veil') {
        // Astral twilight gradient
        px(0, 0, W, H, '#0c0814');
        px(0, 20, W, 56, '#160d24');
        px(0, 34, W, 28, '#211233');
        // Twinkling starfield
        for (let i = 0; i < 36; i++) {
          const sx = (i * 29 + 7) % W;
          const sy = (i * 19 + 5) % H;
          const bright = Math.sin(t * 2.2 + i) > 0.25;
          px(sx, sy, 1, 1, bright ? '#f7e6b7' : '#6f6594');
        }
        // Aurelion's burning ember sigil at center-right
        const cx = 104;
        const cy = 46;
        for (let r = 24; r >= 6; r -= 6) {
          ctx.fillStyle = r === 24 ? 'rgba(217, 107, 43, 0.18)' : r === 18 ? 'rgba(245, 166, 66, 0.25)' : 'rgba(255, 226, 138, 0.35)';
          ctx.fillRect(cx - r, cy - Math.floor(r * 0.8), r * 2, Math.floor(r * 1.6));
        }
        // Geometric runic diamond & ember core
        px(cx - 10, cy - 10, 20, 20, '#78281d');
        px(cx - 8, cy - 8, 16, 16, '#c44b24');
        px(cx - 5, cy - 5, 10, 10, '#f29e38');
        const corePulse = Math.floor((Math.sin(t * 4) + 1) * 1.5);
        px(cx - 2, cy - 2 - corePulse, 4, 4 + corePulse * 2, '#fff0ad');
        // Cloaked golden figure of Aurelion
        px(cx - 4, cy + 8, 8, 22, '#5c1f16');
        px(cx - 3, cy + 10, 6, 18, '#a84624');
        px(cx - 2, cy + 3, 4, 5, '#f7d66d');
        // Player spirit stream pulled left -> right across the veil
        for (let s = 0; s < 16; s++) {
          const u = (t * 0.55 + s / 16) % 1;
          const x = 14 + u * 84;
          const y = 58 - Math.sin(u * Math.PI) * 20 + Math.sin(t * 5 + s) * 3;
          px(x, y, 2, 2, u > 0.65 ? '#f7d66d' : '#8ed9ff');
        }
        // Spirit traveler kneeling at left threshold
        px(20, 56, 6, 10, '#3a5778');
        px(21, 52, 4, 4, '#cfeaff');
        px(16, 66, 16, 3, '#332945');
      } else if (current.scene === 'five_provinces') {
        // Serene medieval valley panorama
        px(0, 0, W, 42, '#29486b');
        px(0, 18, W, 24, '#476e8f');
        px(0, 34, W, 14, '#7ea0a8');
        // Sun & distant snow-capped Frostfang range
        px(24, 12, 10, 10, '#fce397');
        px(0, 32, 34, 16, '#3b4a61');
        px(18, 22, 22, 26, '#4c5e78');
        px(25, 22, 8, 5, '#e8f3fa');
        px(40, 29, 32, 19, '#394b5e');
        px(110, 26, 50, 22, '#423645');
        px(124, 19, 20, 25, '#59424d');
        // Rolling Heartlands hills & river valley
        px(0, 48, W, 48, '#27472c');
        px(0, 56, W, 40, '#325934');
        // Winding stone road across valley
        for (let i = 0; i < 42; i++) {
          px(10 + i * 3.2, 62 + Math.sin(i * 0.25) * 6, 6, 5, '#7c766c');
        }
        // River & arched timber bridge
        px(72, 48, 18, 48, '#2c688f');
        px(76, 48, 8, 48, '#418ab5');
        px(68, 60, 26, 6, '#7d4a26');
        px(68, 59, 26, 2, '#b0713f');
        // Medieval windmill with animated sails!
        px(32, 36, 10, 20, '#857766');
        px(31, 32, 12, 5, '#6e3222');
        const phase = Math.floor(t * 2) % 2;
        if (phase === 0) {
          px(36, 24, 2, 24, '#e6dcc5');
          px(25, 35, 24, 2, '#e6dcc5');
        } else {
          for (let d = -8; d <= 8; d++) {
            px(36 + d, 36 + d, 2, 2, '#e6dcc5');
            px(36 + d, 36 - d, 2, 2, '#e6dcc5');
          }
        }
        // Timber cottage & guild banner
        px(104, 48, 22, 14, '#754627');
        px(102, 43, 26, 6, '#8c3123');
        px(113, 54, 5, 8, '#3b2112');
        px(107, 52, 4, 4, '#f7d66d');
        // Pine trees of varying heights
        const treeCoords = [10, 56, 134, 146];
        treeCoords.forEach((tx, idx) => {
          const th = idx % 2 === 0 ? 12 : 9;
          px(tx + 2, 54, 2, 6, '#4f301a');
          px(tx, 54 - th, 6, th, '#1b3b24');
          px(tx + 1, 52 - th, 4, 4, '#2b5734');
        });
      } else {
        // Warm golden sunrise at Oakhaven town gate & Hearth
        px(0, 0, W, 38, '#452b4f');
        px(0, 16, W, 24, '#8f4739');
        px(0, 30, W, 22, '#cf7d42');
        px(0, 44, W, 14, '#f0be67');
        // Rising golden sun
        px(70, 34, 20, 18, '#fce99f');
        px(73, 31, 14, 14, '#fff6c9');
        // Town stone walls & welcoming timber gatehouse
        px(0, 54, W, 42, '#2d4f32');
        px(0, 44, 52, 16, '#505669');
        px(108, 44, 52, 16, '#505669');
        for (let bx = 2; bx < W; bx += 8) {
          if (bx >= 52 && bx < 104) continue;
          px(bx, 41, 4, 3, '#676e85');
        }
        // Open town archway & cobble thoroughfare
        px(52, 34, 56, 26, '#5b6278');
        px(64, 42, 32, 18, '#211b19');
        px(62, 58, 36, 38, '#666b7d');
        px(66, 60, 28, 36, '#7a8094');
        // Twin lit hearth braziers flanking the gate
        px(54, 50, 6, 8, '#363b47');
        px(100, 50, 6, 8, '#363b47');
        const fH = 3 + (Math.floor(t * 7) % 3);
        px(55, 50 - fH, 4, fH, '#f59f3b');
        px(56, 51 - fH, 2, Math.max(1, fH - 1), '#fff0ad');
        px(101, 50 - fH, 4, fH, '#f59f3b');
        px(102, 51 - fH, 2, Math.max(1, fH - 1), '#fff0ad');
        // Crimson & gold heraldic banners
        px(50, 37, 5, 11, '#a82924');
        px(51, 39, 3, 5, '#f0c659');
        px(105, 37, 5, 11, '#a82924');
        px(106, 39, 3, 5, '#f0c659');
        // Reborn hero silhouette standing on cobbles facing the dawn
        const bob = Math.floor(Math.sin(t * 3) * 0.6);
        px(77, 68 + bob, 6, 9, '#2e4a73');
        px(78, 63 + bob, 4, 5, '#edd0ae');
        px(77, 62 + bob, 6, 2, '#59381f');
        px(83, 66 + bob, 2, 9, '#d6dce8');
        px(75, 69 + bob, 2, 6, '#8c552f');
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [current.scene]);

  return (
    <div className="fixed inset-0 z-50 bg-black/88 flex items-center justify-center p-3 md:p-6">
      <div className="rpg-panel max-w-3xl w-full max-h-[94vh] flex flex-col p-4 md:p-5 relative overflow-y-auto">
        <PixelCornerRivets size={14} tone="gold" />

        {/* Header */}
        <div className="flex items-center justify-between gap-3 mb-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <PixelWaxSeal variant="gold" size={32} />
            <div className="min-w-0">
              <div className="text-[11px] font-mono-tabular uppercase tracking-widest text-[#e6c478]">
                {current.chapter}
              </div>
              <h2 className="font-display text-lg md:text-xl font-bold text-[#f7e7c0] truncate">
                {current.title}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onComplete}
            className="rpg-btn px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            <SkipForward size={13} />
            Skip Intro
          </button>
        </div>

        <PixelFiligreeRule className="mb-3" />

        {/* Animated Pixel-Art Scene Frame */}
        <div className="rpg-inset p-1.5 bg-[#09080c] mb-3.5 relative">
          <canvas
            ref={canvasRef}
            width={160}
            height={96}
            className="w-full h-auto block aspect-[5/3]"
            style={{ imageRendering: 'pixelated' }}
          />
          <div className="mt-1.5 px-2 py-1 flex items-center justify-between gap-2 text-[11px] font-mono-tabular text-[#d4bc8e] border-t border-[#4a3723]/70">
            <span className="truncate">{current.subtitle}</span>
            <span className="text-[#f0c659] shrink-0">
              Slide {slideIdx + 1} / {slides.length}
            </span>
          </div>
        </div>

        {/* Parchment Chronicle Copy */}
        <div className="rpg-parchment p-4 md:p-5 text-[#2b1a0f] space-y-2.5 mb-3.5">
          {current.paragraphs.map((line, i) => (
            <p key={i} className="text-sm leading-relaxed font-serif">
              {line}
            </p>
          ))}
          <div className="pt-2 border-t border-[#8c6b3f]/40 flex items-center gap-2 text-xs font-semibold text-[#6b3414]">
            <Sparkles size={13} className="shrink-0" />
            <span>{current.blessing}</span>
          </div>
        </div>

        {/* Footer Slide Controls (square chapter markers, no pills) */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5" role="tablist" aria-label="Intro slides">
            {slides.map((s, idx) => (
              <button
                key={s.chapter}
                type="button"
                onClick={() => setSlideIdx(idx)}
                aria-label={`Go to slide ${idx + 1}: ${s.title}`}
                className={`w-7 h-7 text-[11px] font-mono-tabular font-bold border-2 cursor-pointer transition-colors ${
                  idx === slideIdx
                    ? 'bg-[#b57a29] border-[#f5d684] text-[#1c1008]'
                    : 'bg-[#221912] border-[#61482c] text-[#bfa57a] hover:border-[#b57a29]'
                }`}
              >
                {idx + 1}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            {!isFirst && (
              <button
                type="button"
                onClick={() => setSlideIdx((idx) => Math.max(0, idx - 1))}
                className="rpg-btn px-3.5 py-2 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <ChevronLeft size={14} />
                Back
              </button>
            )}
            {!isLast ? (
              <button
                type="button"
                onClick={() => setSlideIdx((idx) => Math.min(slides.length - 1, idx + 1))}
                className="rpg-btn-gold px-5 py-2 text-xs font-display tracking-wide inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                Next
                <ChevronRight size={14} />
              </button>
            ) : (
              <button
                type="button"
                onClick={onComplete}
                className="rpg-btn-gold px-5 py-2 text-xs font-display tracking-wide inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                Enter {realm}
                <ChevronRight size={14} />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
