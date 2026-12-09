import { memo, useEffect, useMemo, useRef } from 'react';
import { EyeOff } from 'lucide-react';
import { drawMinimapCanvas, MinimapSnapshot } from '../engine/minimap';
import { PixelCornerRivets, PixelHudIcon } from './MedievalChrome';

interface MinimapPanelProps {
  open: boolean;
  onToggle: () => void;
  getSnapshot: () => MinimapSnapshot | null;
  tickKey: string;
}

const MINIMAP_PIXEL_SIZE = 152;

export const MinimapPanel = memo(function MinimapPanel({
  open,
  onToggle,
  getSnapshot,
  tickKey,
}: MinimapPanelProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const snapshot = useMemo(
    () => (open ? getSnapshot() : null),
    [open, getSnapshot, tickKey]
  );

  useEffect(() => {
    if (!open || !snapshot || !canvasRef.current) return;
    const ctx = canvasRef.current.getContext('2d');
    if (!ctx) return;
    drawMinimapCanvas(ctx, snapshot, MINIMAP_PIXEL_SIZE);
  }, [open, snapshot, tickKey]);

  if (!open) {
    return (
      <button
        type="button"
        onClick={onToggle}
        title="Open Frontier Chart (Tab)"
        className="pointer-events-auto rpg-hud-plate px-2.5 py-1.5 flex items-center gap-1.5 text-[11px] font-display text-[#ebd29d] hover:text-[#fff1c7] cursor-pointer whitespace-nowrap shrink-0"
      >
        <PixelHudIcon name="atlas" size={14} />
        <span>Chart (Tab)</span>
      </button>
    );
  }

  return (
    <div className="pointer-events-auto rpg-hud-plate p-2.5 w-[184px] space-y-1.5 relative">
      <PixelCornerRivets size={8} tone="gold" />
      <div className="flex items-center justify-between gap-1.5 px-0.5">
        <div className="flex items-center gap-1.5 min-w-0">
          <PixelHudIcon name="atlas" size={14} className="shrink-0" />
          <span className="font-display text-[11px] font-bold text-[#f5ead4] truncate">
            {snapshot?.zoneName ?? 'Frontier'}
          </span>
        </div>
        <button
          type="button"
          onClick={onToggle}
          title="Collapse Chart (Tab)"
          aria-label="Collapse Frontier Chart"
          className="rpg-btn px-1.5 py-0.5 text-[10px] font-mono-tabular text-[#d6c29d] hover:text-[#fff1c7] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
        >
          <EyeOff className="w-2.5 h-2.5" />
          <span>Tab</span>
        </button>
      </div>

      {/* Framed Pixel Cartographer Canvas */}
      <div className="relative rpg-inset p-1 flex items-center justify-center">
        <canvas
          ref={canvasRef}
          width={MINIMAP_PIXEL_SIZE}
          height={MINIMAP_PIXEL_SIZE}
          className="block w-[152px] h-[152px] [image-rendering:pixelated]"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-1 left-1/2 -translate-x-1/2 px-1 bg-[#140f0b]/85 border border-[#5a452b] text-[8px] font-mono-tabular font-bold text-[#f0cf7b] leading-tight"
        >
          N
        </span>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-1 left-1/2 -translate-x-1/2 px-1 bg-[#140f0b]/80 text-[8px] font-mono-tabular text-[#9e8969] leading-tight"
        >
          S
        </span>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-1 top-1/2 -translate-y-1/2 px-0.5 bg-[#140f0b]/80 text-[8px] font-mono-tabular text-[#9e8969] leading-tight"
        >
          W
        </span>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-1 top-1/2 -translate-y-1/2 px-0.5 bg-[#140f0b]/80 text-[8px] font-mono-tabular text-[#9e8969] leading-tight"
        >
          E
        </span>
      </div>

      {/* Directional Landmarks / Bearings */}
      {snapshot && snapshot.bearings.length > 0 && (
        <div className="space-y-0.5 px-0.5">
          {snapshot.bearings.map((b) => (
            <div
              key={`${b.kind}_${b.label}`}
              className="flex items-center justify-between gap-1 text-[10px] font-mono-tabular leading-tight"
            >
              <span className="inline-flex items-center gap-1 min-w-0 truncate text-[#d9ceb8]">
                <span
                  className="inline-block w-1.5 h-1.5 shrink-0"
                  style={{
                    backgroundColor:
                      b.kind === 'hearth'
                        ? '#ff9842'
                        : b.kind === 'monster_town'
                        ? '#a3d95b'
                        : b.kind === 'event'
                        ? '#ff5c4d'
                        : b.kind === 'stronghold'
                        ? '#6dd689'
                        : '#f2cf78',
                  }}
                />
                <span className="truncate">{b.label}</span>
              </span>
              <span className="text-[#f0cf7b] shrink-0">
                {b.dir} {b.dist}m
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Minimal Legend Swatches */}
      <div className="flex items-center justify-between px-0.5 pt-0.5 border-t border-[#3b2d1d] text-[9px] font-mono-tabular text-[#9e8969]">
        <span className="inline-flex items-center gap-1">
          <span className="inline-block w-1.5 h-1.5 bg-[#f2cf78]" />
          Town
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="inline-block w-1.5 h-1.5 bg-[#a3d95b]" />
          Warren
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="inline-block w-1.5 h-1.5 bg-[#6dd689]" />
          Ally
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="inline-block w-1.5 h-1.5 bg-[#c484f5]" />
          Crypt
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="inline-block w-1.5 h-1.5 bg-[#eb594d]" />
          Foe
        </span>
      </div>
    </div>
  );
});
