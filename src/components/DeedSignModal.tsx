import { useState } from 'react';
import { X, Home, Coins, HeartHandshake } from 'lucide-react';
import { FactionId, VillageBuilding } from '../types/game';
import { FACTION_META } from '../engine/catalog';

interface DeedSignModalProps {
  building: VillageBuilding;
  townName: string;
  factionId: FactionId;
  housingDemand?: number;
  townTreasury?: number;
  onUpdateListing: (
    buildingId: string,
    mode: VillageBuilding['mode'],
    priceGold: number,
    rentPerDay: number
  ) => void;
  onClose: () => void;
}

export function DeedSignModal({
  building,
  townName,
  factionId,
  housingDemand = 1,
  townTreasury,
  onUpdateListing,
  onClose,
}: DeedSignModalProps) {
  const [priceGold, setPriceGold] = useState(building.priceGold);
  const [rentPerDay, setRentPerDay] = useState(building.rentPerDay);
  const factionName = FACTION_META[factionId]?.name ?? townName;

  const statusLabel =
    building.mode === 'sold'
      ? `Sold to ${building.buyerOrTenantName ?? 'a villager'}`
      : building.mode === 'rented'
        ? `Rented to ${building.buyerOrTenantName ?? 'a tenant'} (${building.rentPerDay}g/day)`
        : building.mode === 'donated'
          ? `Donated to ${townName}`
          : building.mode === 'for_sale'
            ? `Listed For Sale (${building.priceGold}g)`
            : building.mode === 'for_rent'
              ? `Listed For Rent (${building.rentPerDay}g/day)`
              : 'Private · Unlisted';

  const isFinalized = building.mode === 'sold' || building.mode === 'donated';

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
      <div className="bg-[#12151e] border border-[#2f3647] rounded-xl max-w-md w-full p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-[#252b3a] pb-3">
          <div className="flex items-center gap-2.5">
            <Home className="w-5 h-5 text-amber-400" />
            <div>
              <h2 className="font-display text-lg font-bold text-[#f5efe4]">Property Deed Sign</h2>
              <p className="text-xs text-[#9fa4b5]">
                {townName} · {factionName}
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

        <div className="bg-[#0b0d12] border border-[#262c3b] rounded-lg p-3.5 space-y-2 text-xs font-mono-tabular">
          <div className="flex justify-between">
            <span className="text-[#9fa4b5]">Surveyed Footprint</span>
            <span className="text-[#f5efe4]">
              {building.tileCount} tiles · {building.floors} floor{building.floors > 1 ? 's' : ''}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#9fa4b5]">Housing Demand · Fair Appraisal</span>
            <span className="text-emerald-300">
              {housingDemand.toFixed(2)}x · ~{Math.max(40, Math.round((building.tileCount * 5 + building.floors * 28) * housingDemand))}g
            </span>
          </div>
          {townTreasury !== undefined && (
            <div className="flex justify-between">
              <span className="text-[#9fa4b5]">{townName} Treasury</span>
              <span className="text-amber-300">{townTreasury}g</span>
            </div>
          )}
          <div className="flex justify-between">
            <span className="text-[#9fa4b5]">Current Deed Status</span>
            <span className="text-amber-300 font-semibold">{statusLabel}</span>
          </div>
        </div>

        {isFinalized ? (
          <div className="bg-[#0b0d12] border border-[#262c3b] rounded-lg p-3.5 text-xs text-[#b8b3a8] leading-relaxed">
            This structure&apos;s deed has already been transferred to {townName}. Build another cottage or hall with walls, floors, a door, and a Deed Sign to expand the settlement further.
          </div>
        ) : (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-[#9fa4b5] mb-1">Sale Price (Gold)</label>
                <input
                  type="number"
                  min={15}
                  max={5000}
                  value={priceGold}
                  onChange={(e) => setPriceGold(Number(e.target.value) || 15)}
                  className="w-full bg-[#0b0d12] border border-[#32384a] rounded px-2.5 py-1.5 text-sm font-mono-tabular text-[#f5efe4]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#9fa4b5] mb-1">Daily Rent (Gold/day)</label>
                <input
                  type="number"
                  min={5}
                  max={500}
                  value={rentPerDay}
                  onChange={(e) => setRentPerDay(Number(e.target.value) || 5)}
                  className="w-full bg-[#0b0d12] border border-[#32384a] rounded px-2.5 py-1.5 text-sm font-mono-tabular text-[#f5efe4]"
                />
              </div>
            </div>

            <p className="text-[11px] text-[#9fa4b5] leading-relaxed">
              Unhomed villagers inspect signs and only buy or lease homes priced reasonably near appraisal ({townTreasury !== undefined ? `capped by ${townName}'s ${townTreasury}g treasury` : 'within village budget'}). Rent is collected automatically at each dawn.
            </p>

            <div className="space-y-2">
              <button
                type="button"
                onClick={() => {
                  onUpdateListing(building.id, 'for_sale', priceGold, rentPerDay);
                  onClose();
                }}
                className="w-full py-2.5 px-4 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#0d0f14] font-semibold text-xs inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Coins className="w-4 h-4" />
                Post For Sale ({priceGold}g)
              </button>
              <button
                type="button"
                onClick={() => {
                  onUpdateListing(building.id, 'for_rent', priceGold, rentPerDay);
                  onClose();
                }}
                className="w-full py-2.5 px-4 rounded-lg bg-[#1d2333] hover:bg-[#272f45] border border-[#353e56] text-[#f5efe4] font-semibold text-xs inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Home className="w-4 h-4 text-teal-300" />
                Post For Rent ({rentPerDay}g / Dawn)
              </button>
              <button
                type="button"
                onClick={() => {
                  onUpdateListing(building.id, 'donated', priceGold, rentPerDay);
                  onClose();
                }}
                className="w-full py-2.5 px-4 rounded-lg bg-emerald-900/45 hover:bg-emerald-800/55 border border-emerald-700/60 text-emerald-200 font-semibold text-xs inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <HeartHandshake className="w-4 h-4" />
                Donate to {townName} (+25 Reputation)
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
