import { useEffect, useRef, useState } from 'react';
import { Fish, X } from 'lucide-react';
import { WeatherType } from '../types/game';

interface FishingMinigameProps {
  weather: WeatherType;
  onComplete: (caught: boolean, bonusRunestone: boolean) => void;
  onCancel: () => void;
}

export function FishingMinigame({ weather, onComplete, onCancel }: FishingMinigameProps) {
  const [cursor, setCursor] = useState(50);
  const [zoneCenter] = useState(() => 35 + Math.random() * 30);
  const dirRef = useRef(1);
  const cursorRef = useRef(50);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      cursorRef.current += dirRef.current * dt * 115;
      if (cursorRef.current >= 96) {
        cursorRef.current = 96;
        dirRef.current = -1;
      } else if (cursorRef.current <= 4) {
        cursorRef.current = 4;
        dirRef.current = 1;
      }
      setCursor(cursorRef.current);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const handleReel = () => {
    const halfWidth = weather === 'rain' ? 14 : 11;
    const hit = Math.abs(cursorRef.current - zoneCenter) <= halfWidth;
    const bonus = weather === 'rain' && Math.random() < 0.45;
    onComplete(hit, bonus);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4">
      <div className="bg-[#12151e] border border-[#2f3647] rounded-xl max-w-sm w-full p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Fish className="w-5 h-5 text-sky-400" />
            <h3 className="font-display text-lg font-bold text-[#f5efe4]">Cast Line</h3>
          </div>
          <button type="button" onClick={onCancel} className="p-1 rounded hover:bg-[#1e2330] text-[#b8b3a8] cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-[#9fa4b5]">
          Reel in when the bobber enters the glowing green strike zone.{' '}
          {weather === 'rain' && <span className="text-sky-300">Rain widens the bite zone!</span>}
        </p>

        <div className="relative h-8 bg-[#090b10] border border-[#2e3547] rounded-md overflow-hidden">
          <div
            className="absolute top-0 bottom-0 bg-emerald-500/35 border-x border-emerald-400"
            style={{
              left: `${zoneCenter - (weather === 'rain' ? 14 : 11)}%`,
              width: `${(weather === 'rain' ? 14 : 11) * 2}%`,
            }}
          />
          <div
            className="absolute top-1 bottom-1 w-2 bg-amber-400 rounded-sm"
            style={{ left: `calc(${cursor}% - 4px)` }}
          />
        </div>

        <button
          type="button"
          onClick={handleReel}
          className="w-full py-2.5 px-4 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-semibold text-sm cursor-pointer"
        >
          Reel In!
        </button>
      </div>
    </div>
  );
}
