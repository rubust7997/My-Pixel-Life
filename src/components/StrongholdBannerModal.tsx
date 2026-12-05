import { useState } from 'react';
import { Flag, Users, X, ShieldCheck, Package, Truck, Feather } from 'lucide-react';
import { StrongholdMarker, TradeCaravan } from '../types/game';
import { ITEM_CATALOG } from '../engine/catalog';
import { getCaravanCargoTotal } from '../engine/economy';
import { ITEM_SPRITES } from '../engine/pixelArt';
import { PixelCanvasIcon } from './PixelCanvasIcon';

interface StrongholdBannerModalProps {
  marker: StrongholdMarker;
  colonistCount: number;
  supplies?: Record<string, number>;
  inboundCaravans?: TradeCaravan[];
  onRename: (id: string, newName: string) => void;
  onRallyColonists: (id: string) => void;
  onWithdrawSupply?: (itemId: string, count: number) => { ok: boolean; message: string };
  onOpenMessenger?: () => void;
  onClose: () => void;
}

export function StrongholdBannerModal({
  marker,
  colonistCount,
  supplies = {},
  inboundCaravans = [],
  onRename,
  onRallyColonists,
  onWithdrawSupply,
  onOpenMessenger,
  onClose,
}: StrongholdBannerModalProps) {
  const [name, setName] = useState(marker.name);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const supplyEntries = Object.entries(supplies).filter(([, n]) => n > 0);

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
      <div className="rpg-panel max-w-lg w-full max-h-[90vh] overflow-y-auto p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-[#4a3b2a] pb-3">
          <div className="flex items-center gap-2.5">
            <div className="rpg-slot w-10 h-10 flex items-center justify-center">
              <PixelCanvasIcon grid={ITEM_SPRITES.stronghold_banner} size={28} />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-[#f6ecd7] flex items-center gap-1.5">
                <Flag className="w-4 h-4 text-[#e6c16c]" />
                Stronghold Banner
              </h2>
              <p className="text-xs text-[#b0a28b] font-mono-tabular">
                Banner Coords: ({marker.tx}, {marker.ty}) · 18m Claim Radius
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rpg-btn p-1.5 text-[#d6cab3] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="rpg-inset p-3 text-xs text-[#d6c8b0] flex items-start gap-2.5">
          <ShieldCheck className="w-4 h-4 text-[#86d496] shrink-0 mt-0.5" />
          <span>
            Marks your stronghold name on the frontier map, shields nearby chests, and receives supply deliveries from Merchants&apos; Guild trade caravans.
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
          <label className="block text-xs font-semibold text-[#efe5d1]">Stronghold Name</label>
          <div className="flex gap-2">
            <input
              type="text"
              maxLength={28}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Emberhold Bastion"
              className="flex-1 rpg-inset px-3 py-2 text-sm text-[#f5ead4] focus:outline-none focus:border-[#c49a58]"
            />
            <button
              type="submit"
              disabled={!name.trim()}
              className="rpg-btn-gold px-4 py-2 text-xs whitespace-nowrap shrink-0 cursor-pointer"
            >
              Rename
            </button>
          </div>
        </form>

        {/* Inbound Merchants' Guild Caravans */}
        {inboundCaravans.length > 0 && (
          <div className="rpg-inset border-[#8a6532] p-3 space-y-1.5">
            <div className="text-xs font-semibold text-[#f0cf7b] flex items-center gap-1.5">
              <Truck className="w-3.5 h-3.5" />
              Inbound Guild Supply Caravans
            </div>
            {inboundCaravans.map((c) => (
              <div key={c.id} className="text-[11px] text-[#e5d8bf] flex items-center justify-between">
                <span>
                  {c.homeTownName} Caravan ({c.guildOverseerName})
                </span>
                <span className="font-mono-tabular text-[#f5d896]">
                  {getCaravanCargoTotal(c.cargo)}/{c.capacity} crates
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Stronghold Caravan Supply Depot */}
        <div className="rpg-inset p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs font-semibold text-[#f5ead4] flex items-center gap-1.5">
              <Package className="w-3.5 h-3.5 text-[#f0cf7b]" />
              Stronghold Supply Depot ({supplyEntries.length})
            </div>
            {onOpenMessenger && (
              <button
                type="button"
                onClick={onOpenMessenger}
                className="rpg-btn inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-[#9fc7f0] cursor-pointer whitespace-nowrap shrink-0"
              >
                <Feather className="w-3 h-3" />
                Request Supplies
              </button>
            )}
          </div>
          {supplyEntries.length === 0 ? (
            <div className="text-[11px] text-[#9e8969] py-1">
              Depot empty. Dispatch a messenger bird to any village Elder to request a supply caravan here.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-40 overflow-y-auto pr-1">
              {supplyEntries.map(([itemId, count]) => (
                <div
                  key={itemId}
                  className="bg-[#17120e] border border-[#3a2d1e] px-2.5 py-1.5 flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    {ITEM_SPRITES[itemId] && <PixelCanvasIcon grid={ITEM_SPRITES[itemId]} size={18} />}
                    <div className="text-xs text-[#f5ead4] truncate">
                      {ITEM_CATALOG[itemId]?.name ?? itemId}{' '}
                      <span className="font-mono-tabular text-[#f0cf7b]">x{count}</span>
                    </div>
                  </div>
                  {onWithdrawSupply && (
                    <button
                      type="button"
                      onClick={() => {
                        const res = onWithdrawSupply(itemId, Math.min(4, count));
                        setSavedMsg(res.message);
                      }}
                      className="rpg-btn-gold px-2 py-0.5 text-[10px] whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Take {Math.min(4, count)}
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {savedMsg && (
          <div className="text-xs text-[#96e3ab] bg-[#16291c] border border-[#437851] px-3 py-2">
            {savedMsg}
          </div>
        )}

        <div className="flex items-center justify-between gap-3 pt-2 border-t border-[#4a3925]">
          <button
            type="button"
            disabled={colonistCount === 0}
            onClick={() => {
              onRallyColonists(marker.id);
              onClose();
            }}
            className="rpg-btn-emerald flex-1 py-2 px-3 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
          >
            <Users className="w-4 h-4" />
            Rally Colonists ({colonistCount})
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rpg-btn px-4 py-2 text-xs text-[#efe5d1] font-medium cursor-pointer whitespace-nowrap shrink-0"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
