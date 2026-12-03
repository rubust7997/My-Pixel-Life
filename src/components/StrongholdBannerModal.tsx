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
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
      <div className="bg-[#12151e] border border-[#2f3647] rounded-xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-5 space-y-4">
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

        {/* Inbound Merchants' Guild Caravans */}
        {inboundCaravans.length > 0 && (
          <div className="bg-[#0b0d12] border border-amber-500/35 rounded-lg p-3 space-y-1.5">
            <div className="text-xs font-semibold text-amber-300 flex items-center gap-1.5">
              <Truck className="w-3.5 h-3.5" />
              Inbound Guild Supply Caravans
            </div>
            {inboundCaravans.map((c) => (
              <div key={c.id} className="text-[11px] text-[#d4cfc4] flex items-center justify-between">
                <span>
                  {c.homeTownName} Caravan ({c.guildOverseerName})
                </span>
                <span className="font-mono-tabular text-amber-200">
                  {getCaravanCargoTotal(c.cargo)}/{c.capacity} crates
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Stronghold Caravan Supply Depot */}
        <div className="bg-[#0b0d12] border border-[#252b3b] rounded-lg p-3 space-y-2">
          <div className="flex items-center justify-between">
            <div className="text-xs font-semibold text-[#f5efe4] flex items-center gap-1.5">
              <Package className="w-3.5 h-3.5 text-amber-400" />
              Stronghold Supply Depot ({supplyEntries.length})
            </div>
            {onOpenMessenger && (
              <button
                type="button"
                onClick={onOpenMessenger}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#182030] hover:bg-[#222d42] border border-sky-700/50 text-[11px] font-semibold text-sky-200 cursor-pointer"
              >
                <Feather className="w-3 h-3" />
                Request Supplies
              </button>
            )}
          </div>
          {supplyEntries.length === 0 ? (
            <div className="text-[11px] text-[#7c8296] py-1">
              Depot empty. Dispatch a messenger bird to any village Elder to request a supply caravan here.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-40 overflow-y-auto pr-1">
              {supplyEntries.map(([itemId, count]) => (
                <div
                  key={itemId}
                  className="bg-[#121622] border border-[#262d3e] rounded px-2.5 py-1.5 flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    {ITEM_SPRITES[itemId] && <PixelCanvasIcon grid={ITEM_SPRITES[itemId]} size={18} />}
                    <div className="text-xs text-[#e5e1d8] truncate">
                      {ITEM_CATALOG[itemId]?.name ?? itemId}{' '}
                      <span className="font-mono-tabular text-amber-300">x{count}</span>
                    </div>
                  </div>
                  {onWithdrawSupply && (
                    <button
                      type="button"
                      onClick={() => {
                        const res = onWithdrawSupply(itemId, Math.min(4, count));
                        setSavedMsg(res.message);
                      }}
                      className="px-2 py-0.5 rounded bg-amber-500 hover:bg-amber-400 text-[#0d0f14] text-[10px] font-semibold shrink-0 cursor-pointer"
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
