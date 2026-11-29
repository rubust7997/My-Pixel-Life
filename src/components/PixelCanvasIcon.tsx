import { useEffect, useRef } from 'react';
import { PixelGrid16 } from '../types/game';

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
