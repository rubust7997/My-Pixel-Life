import { useState } from 'react';
import { Flag, Users, X, ShieldCheck } from 'lucide-react';
import { StrongholdMarker } from '../types/game';
import { ITEM_SPRITES } from '../engine/pixelArt';
import { PixelCanvasIcon } from './PixelCanvasIcon';

interface StrongholdBannerModalProps {
  marker: StrongholdMarker;
  colonistCount: number;
  onRename: (id: string, newName: string) => void;
  onRallyColonists: (id: string) => void;
  onClose: () => void;
}

export function StrongholdBannerModal({
  marker,
  colonistCount,
  onRename,
  onRallyColonists,
  onClose,
}: StrongholdBannerModalProps) {
  const [name, setName] = useState(marker.name);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
      <div className="bg-[#12151e] border border-[#2f3647] rounded-xl max-w-md w-full p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-[#252b3a] pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-lg bg-[#090b10] border border-[#32384a] flex items-center justify-center">
              <PixelCanvasIcon grid={ITEM_SPRITES.stronghold_banner} size={28} />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-[#f5efe4] flex items-center gap-1.5">
                <Flag className="w-4 h-4 text-amber-400" />
                Stronghold Banner
              </h2>
              <p className="text-xs text-[#9fa4b5] font-mono-tabular">
                Banner Coords: ({marker.tx}, {marker.ty}) · 18m Claim Radius
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded hover:bg-[#1e2330] text-[#b8b3a8] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="bg-[#0b0d12] border border-[#252b3b] rounded-lg p-3 text-xs text-[#b8b3a8] flex items-start gap-2.5">
          <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
          <span>
            Marks your stronghold name on the frontier map and shields chests placed within 18 tiles under your banner.
          </span>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim()) return;
            onRename(marker.id, name.trim());
            setSavedMsg(`Stronghold renamed to "${name.trim()}".`);
          }}
          className="space-y-2"
        >
          <label className="block text-xs font-semibold text-[#e5e1d8]">Stronghold Name</label>
          <div className="flex gap-2">
            <input
              type="text"
              maxLength={28}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Emberhold Bastion"
              className="flex-1 bg-[#0b0d12] border border-[#303647] rounded-lg px-3 py-2 text-sm text-[#f5efe4] focus:outline-none focus:border-amber-500"
            />
            <button
              type="submit"
              disabled={!name.trim()}
              className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:bg-[#232836] text-[#0d0f14] text-xs font-semibold cursor-pointer"
            >
              Rename
            </button>
          </div>
        </form>

        {savedMsg && (
          <div className="text-xs text-emerald-300 bg-emerald-950/40 border border-emerald-800/50 rounded px-3 py-2">
            {savedMsg}
          </div>
        )}

        <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#252b3a]">
          <button
            type="button"
            disabled={colonistCount === 0}
            onClick={() => {
              onRallyColonists(marker.id);
              onClose();
            }}
            className="flex-1 py-2 px-3 rounded-lg bg-[#182232] hover:bg-[#213047] disabled:opacity-45 border border-sky-700/50 text-xs font-semibold text-sky-200 inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
          >
            <Users className="w-4 h-4" />
            Rally Colonists ({colonistCount})
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-[#1b202e] hover:bg-[#252c3f] border border-[#2f3647] text-xs text-[#e5e1d8] font-medium cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
