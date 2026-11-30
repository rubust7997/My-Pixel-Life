import { useEffect, useRef } from 'react';
import { CharacterSave, PixelGrid16 } from '../types/game';
import { drawHeroWithArmor, NAMED_SPRITES } from '../engine/pixelArt';

interface PixelCanvasIconProps {
  grid: PixelGrid16;
  size?: number;
  className?: string;
}

export function PixelCanvasIcon({ grid, size = 32, className = '' }: PixelCanvasIconProps) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, 16, 16);
    for (let i = 0; i < 256; i++) {
      const col = grid[i];
      if (!col) continue;
      ctx.fillStyle = col;
      ctx.fillRect(i % 16, Math.floor(i / 16), 1, 1);
    }
  }, [grid]);

  return (
    <canvas
      ref={ref}
      width={16}
      height={16}
      style={{ width: size, height: size }}
      className={`pixelated shrink-0 ${className}`}
    />
  );
}

interface LayeredHeroIconProps {
  character: CharacterSave;
  size?: number;
  className?: string;
}

export function LayeredHeroIcon({ character, size = 36, className = '' }: LayeredHeroIconProps) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  const helm = character.armors.find((a) => a.id === character.equippedArmor.helm)?.sprite;
  const chest = character.armors.find((a) => a.id === character.equippedArmor.chest)?.sprite;
  const legs = character.armors.find((a) => a.id === character.equippedArmor.legs)?.sprite;
  const base = character.sprite.length === 256 ? character.sprite : NAMED_SPRITES.hero;

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, 32, 32);
    drawHeroWithArmor(ctx, base, { helm, chest, legs }, 1, 2, 30, 29);
  }, [base, helm, chest, legs]);

  return (
    <canvas
      ref={ref}
      width={32}
      height={32}
      style={{ width: size, height: size }}
      className={`pixelated shrink-0 ${className}`}
    />
  );
}
