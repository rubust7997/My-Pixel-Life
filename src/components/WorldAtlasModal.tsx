import { useState } from 'react';
import { Compass, MapPin, Mountain, Snowflake, Sparkles, Trees, Flame, Droplets, Sun, X, Navigation } from 'lucide-react';
import { RegionId } from '../types/game';
import { REGION_DEFS, REGION_ORDER } from '../engine/regions';
import { getMonsterSettlementForRegion } from '../engine/isekaiSaga';
import { PixelCornerRivets, PixelFiligreeRule } from './MedievalChrome';

interface WorldAtlasModalProps {
  activeRegionId: RegionId;
  discoveredRegions: RegionId[];
  inOverworld: boolean;
  snowyTileCount: number;
  onTravelToRegion: (regionId: RegionId) => void;
  onClose: () => void;
}

const REGION_LINKS: Array<[RegionId, RegionId]> = [
  ['heartlands', 'frostfang_reach'],
  ['heartlands', 'thornmire_fen'],
  ['heartlands', 'suncrest_highlands'],
  ['heartlands', 'ashen_marches'],
  ['frostfang_reach', 'suncrest_highlands'],
  ['thornmire_fen', 'ashen_marches'],
];

function ClimateIcon({ climate }: { climate: string }) {
  if (climate === 'frigid') return <Snowflake className="w-3.5 h-3.5 text-[#8fd3f4]" />;
  if (climate === 'humid') return <Droplets className="w-3.5 h-3.5 text-[#6fd49e]" />;
  if (climate === 'highland') return <Sun className="w-3.5 h-3.5 text-[#f0cf7b]" />;
  if (climate === 'volcanic') return <Flame className="w-3.5 h-3.5 text-[#e8704f]" />;
  return <Compass className="w-3.5 h-3.5 text-[#d4b679]" />;
}

export function WorldAtlasModal({
  activeRegionId,
  discoveredRegions,
  inOverworld,
  snowyTileCount,
  onTravelToRegion,
  onClose,
}: WorldAtlasModalProps) {
  const [selectedId, setSelectedId] = useState<RegionId>(activeRegionId);
  const selected = REGION_DEFS[selectedId];
  const isCurrent = selectedId === activeRegionId;
  const isDiscovered = discoveredRegions.includes(selectedId);

  const climateLabel =
    selected.climate === 'frigid'
      ? 'Sub-Zero Alpine'
      : selected.climate === 'humid'
        ? 'Misty Bayou'
        : selected.climate === 'highland'
          ? 'Terraced Upland'
          : selected.climate === 'volcanic'
            ? 'Scorched Basalt'
            : 'Temperate Shire';

  return (
    <div
      className="fixed inset-0 z-40 bg-black/78 flex items-center justify-center p-3 md:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Realm Atlas"
    >
      <div className="rpg-panel w-full max-w-5xl max-h-[90vh] flex flex-col relative overflow-hidden">
        <PixelCornerRivets size={14} tone="gold" />

        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-[#4d3a24] bg-[#16110c]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rpg-slot flex items-center justify-center shrink-0">
              <Compass className="w-5 h-5 text-[#f0cf7b]" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-lg font-bold text-[#f5ead4] tracking-wide truncate">
                Realm Atlas — The Five Provinces
              </h2>
              <p className="text-xs text-[#bfa989] truncate">
                Bounded regional realms connected by Waystone Gates & chartered highroads
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rpg-btn px-3 py-1.5 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            <X className="w-3.5 h-3.5" />
            <span>Close (Esc)</span>
          </button>
        </div>

        {/* Main 2-column Atlas Layout */}
        <div className="flex-1 overflow-y-auto p-4 md:p-5 grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Interactive Parchment Province Map */}
          <div className="lg:col-span-6 flex flex-col gap-3">
            <div className="rpg-inset relative aspect-square w-full max-h-[450px] mx-auto overflow-hidden border border-[#5e472c]">
              {/* Engraved grid & vignette background */}
              <div
                aria-hidden="true"
                className="absolute inset-0 pointer-events-none"
                style={{
                  background:
                    'radial-gradient(circle at 50% 50%, rgba(72, 54, 34, 0.38) 0%, rgba(20, 15, 11, 0.94) 82%), repeating-linear-gradient(0deg, rgba(168,130,72,0.06) 0 1px, transparent 1px 28px), repeating-linear-gradient(90deg, rgba(168,130,72,0.06) 0 1px, transparent 1px 28px)',
                }}
              />

              {/* Compass Direction Labels */}
              <span className="absolute top-2 left-1/2 -translate-x-1/2 text-[10px] font-mono-tabular font-bold text-[#bfa47a] tracking-widest">
                NORTH
              </span>
              <span className="absolute bottom-2 left-1/2 -translate-x-1/2 text-[10px] font-mono-tabular font-bold text-[#bfa47a] tracking-widest">
                SOUTH
              </span>
              <span className="absolute left-2 top-1/2 -translate-y-1/2 text-[10px] font-mono-tabular font-bold text-[#bfa47a] tracking-widest">
                W
              </span>
              <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] font-mono-tabular font-bold text-[#bfa47a] tracking-widest">
                E
              </span>

              {/* Road & Gate Connections */}
              <svg
                viewBox="0 0 100 100"
                className="absolute inset-0 w-full h-full pointer-events-none"
                aria-hidden="true"
              >
                {REGION_LINKS.map(([aId, bId]) => {
                  const a = REGION_DEFS[aId].mapCoords;
                  const b = REGION_DEFS[bId].mapCoords;
                  const activeEdge = aId === selectedId || bId === selectedId;
                  return (
                    <line
                      key={`${aId}_${bId}`}
                      x1={a.x}
                      y1={a.y}
                      x2={b.x}
                      y2={b.y}
                      stroke={activeEdge ? '#e8c46b' : '#634d33'}
                      strokeWidth={activeEdge ? 0.9 : 0.55}
                      strokeDasharray="1.8 1.4"
                      opacity={activeEdge ? 0.95 : 0.65}
                    />
                  );
                })}
              </svg>

              {/* Province Crests */}
              {REGION_ORDER.map((rId) => {
                const reg = REGION_DEFS[rId];
                const isActiveHere = rId === activeRegionId;
                const isSel = rId === selectedId;
                const visited = discoveredRegions.includes(rId);

                return (
                  <button
                    key={rId}
                    type="button"
                    onClick={() => setSelectedId(rId)}
                    style={{ left: `${reg.mapCoords.x}%`, top: `${reg.mapCoords.y}%` }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 px-2.5 py-2 min-w-[128px] max-w-[152px] text-left cursor-pointer border transition-colors ${
                      isSel
                        ? 'bg-[#2a1f14] border-[#f0cf7b] shadow-[0_0_16px_rgba(240,207,123,0.28)] z-20'
                        : isActiveHere
                          ? 'bg-[#211912] border-[#cfa353] z-10'
                          : 'bg-[#17120d]/95 border-[#59442c] hover:border-[#b58e4c] z-10'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="inline-flex items-center gap-1 min-w-0">
                        <ClimateIcon climate={reg.climate} />
                        <span className="font-display text-[11px] font-bold text-[#f5ead4] truncate">
                          {reg.name}
                        </span>
                      </span>
                    </div>
                    <div className="mt-1 flex items-center justify-between gap-1 text-[10px] font-mono-tabular">
                      <span style={{ color: reg.bannerAccent }}>Tier {reg.dangerTier}</span>
                      {isActiveHere ? (
                        <span className="px-1 bg-[#3a2a16] border border-[#cfa353] text-[#f7db8e] text-[9px] font-bold">
                          HERE
                        </span>
                      ) : visited ? (
                        <span className="text-[#88cf97] text-[9px]">Visited</span>
                      ) : (
                        <span className="text-[#917d61] text-[9px]">Charted</span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="rpg-inset px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#cbb692]">
              <span>
                Discovered Provinces:{' '}
                <strong className="font-mono-tabular text-[#f5ead4]">
                  {discoveredRegions.length}/{REGION_ORDER.length}
                </strong>
              </span>
              <span className="font-mono-tabular text-[#9ebbd1]">
                Active Snowpack Tiles: {snowyTileCount}
              </span>
            </div>
          </div>

          {/* Selected Region Dossier */}
          <div className="lg:col-span-6 rpg-inset p-4 flex flex-col justify-between gap-4 border border-[#5e472c]">
            <div className="space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <ClimateIcon climate={selected.climate} />
                    <h3 className="font-display text-xl font-bold text-[#f7ead1]">{selected.name}</h3>
                  </div>
                  <p className="text-xs text-[#cbb692] mt-0.5">{selected.subtitle}</p>
                </div>
                <div className="flex items-center gap-1.5 text-[11px] font-mono-tabular">
                  <span className="px-2 py-0.5 bg-[#201811] border border-[#5a452b] text-[#e8cf9b]">
                    {climateLabel}
                  </span>
                  <span
                    className="px-2 py-0.5 bg-[#201811] border border-[#5a452b] font-semibold"
                    style={{ color: selected.bannerAccent }}
                  >
                    Danger Tier {selected.dangerTier}
                  </span>
                </div>
              </div>

              <PixelFiligreeRule tone="iron" />

              <p className="text-xs leading-relaxed text-[#dfd3bc]">{selected.lore}</p>

              {/* Settlements */}
              <div className="space-y-1.5">
                <div className="text-[11px] font-display font-semibold text-[#e6c989] flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5" />
                  <span>Chartered Settlements ({selected.settlements.length})</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {selected.settlements.map((s) => (
                    <div
                      key={s.name}
                      className="px-2.5 py-1.5 bg-[#15100b] border border-[#423220] text-[11px]"
                    >
                      <div className="font-semibold text-[#f5ead4] flex items-center justify-between gap-1">
                        <span className="truncate">{s.name}</span>
                        <span className="text-[9px] font-mono-tabular text-[#bfa47a] shrink-0">
                          {s.waterfront ? 'Wharf · ' : ''}({s.tx}, {s.ty})
                        </span>
                      </div>
                      <div className="text-[10px] text-[#9e8969] truncate">{s.subtitle}</div>
                    </div>
                  ))}
                </div>
                {(() => {
                  const warren = getMonsterSettlementForRegion(selected.id);
                  return (
                    <div className="px-2.5 py-1.5 bg-[#12170d] border border-[#4c6b2d] text-[11px]">
                      <div className="font-semibold text-[#cde89b] flex items-center justify-between gap-1">
                        <span className="truncate inline-flex items-center gap-1.5">
                          <span className="inline-block w-1.5 h-1.5 bg-[#a3d95b] shrink-0" />
                          {warren.name}
                          <span className="text-[9px] font-mono-tabular uppercase text-[#a3d95b]">
                            Monster Warren
                          </span>
                        </span>
                        <span className="text-[9px] font-mono-tabular text-[#a3d95b] shrink-0">
                          ({warren.tx}, {warren.ty})
                        </span>
                      </div>
                      <div className="text-[10px] text-[#9bb07a] truncate">
                        {warren.subtitle} · Chief: {warren.chiefName}
                      </div>
                    </div>
                  );
                })()}
              </div>

              {/* Landmarks & Waystone Gates */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <div className="text-[11px] font-display font-semibold text-[#e6c989] flex items-center gap-1.5">
                    <Mountain className="w-3.5 h-3.5" />
                    <span>Notable Sites</span>
                  </div>
                  <div className="space-y-1">
                    {selected.landmarks.map((lm) => (
                      <div
                        key={lm.name}
                        className="px-2 py-1 bg-[#15100b] border border-[#3a2c1c] text-[11px] text-[#d6c8b0] flex items-center justify-between gap-1"
                      >
                        <span className="truncate">{lm.name}</span>
                        <span className="text-[9px] font-mono-tabular text-[#8d7657] uppercase shrink-0">
                          {lm.kind.replace('_', ' ')}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="text-[11px] font-display font-semibold text-[#e6c989] flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Waystone Gates</span>
                  </div>
                  <div className="space-y-1">
                    {selected.gates.map((g) => (
                      <div
                        key={g.id}
                        className="px-2 py-1 bg-[#15100b] border border-[#3a2c1c] text-[11px] text-[#9ec8e6] flex items-center justify-between gap-1"
                      >
                        <span className="truncate">{g.label}</span>
                        <span className="text-[9px] font-mono-tabular text-[#bfa47a] shrink-0">
                          ({g.tx}, {g.ty})
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Native Trees & Wild Flora */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                <div className="px-2.5 py-1.5 bg-[#15100b] border border-[#3a2c1c] text-[11px]">
                  <div className="text-[#9fd6a8] font-semibold inline-flex items-center gap-1 mb-0.5">
                    <Trees className="w-3.5 h-3.5" />
                    <span>Timber Species</span>
                  </div>
                  <div className="text-[#d6c8b0]">{selected.signatureTrees.join(' · ')}</div>
                </div>
                <div className="px-2.5 py-1.5 bg-[#15100b] border border-[#3a2c1c] text-[11px]">
                  <div className="text-[#f0cf7b] font-semibold inline-flex items-center gap-1 mb-0.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Regional Flora</span>
                  </div>
                  <div className="text-[#d6c8b0]">{selected.signatureFlora.join(' · ')}</div>
                </div>
              </div>
            </div>

            {/* Footer Action Bar */}
            <div className="pt-3 border-t border-[#423220] flex flex-wrap items-center justify-between gap-3">
              <div className="text-[11px] text-[#bfa989] font-mono-tabular">
                {isCurrent
                  ? 'You are standing within this province.'
                  : !inOverworld
                    ? 'Exit the interior or crypt before traveling between provinces.'
                    : isDiscovered
                      ? 'Waystone fast-travel or border gate crossing ready.'
                      : 'Uncharted frontier — pioneer the Waystone road or fast-travel.'}
              </div>
              <button
                type="button"
                disabled={isCurrent || !inOverworld}
                onClick={() => onTravelToRegion(selectedId)}
                className={`px-4 py-2 text-xs font-display font-bold tracking-wide inline-flex items-center gap-2 whitespace-nowrap shrink-0 ${
                  isCurrent || !inOverworld
                    ? 'rpg-btn opacity-50 cursor-not-allowed'
                    : 'rpg-btn-gold cursor-pointer'
                }`}
              >
                <Navigation className="w-3.5 h-3.5" />
                <span>{isCurrent ? 'Current Province' : `Travel to ${selected.name}`}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
