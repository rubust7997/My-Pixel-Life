import { useEffect, useState } from 'react';
import {
  Flag,
  Users,
  X,
  ShieldCheck,
  Package,
  Truck,
  Feather,
  Crown,
  Compass,
  Map as MapIcon,
  Sparkles,
} from 'lucide-react';
import {
  BannerCrest,
  PlayerFactionProfile,
  StrongholdMarker,
  TradeCaravan,
} from '../types/game';
import { ITEM_CATALOG } from '../engine/catalog';
import { getCaravanCargoTotal } from '../engine/economy';
import { ITEM_SPRITES } from '../engine/pixelArt';
import {
  BANNER_COLOR_PRESETS,
  BANNER_PATTERN_OPTIONS,
  BANNER_SHAPE_OPTIONS,
  BANNER_SIGIL_OPTIONS,
  createDefaultBannerCrest,
} from '../engine/strongholdFactions';
import { HeraldicCrestPreview } from './HeraldicCrestPreview';
import { PixelCanvasIcon } from './PixelCanvasIcon';

interface StrongholdBannerModalProps {
  marker: StrongholdMarker;
  colonistCount: number;
  supplies?: Record<string, number>;
  inboundCaravans?: TradeCaravan[];
  playerFaction?: PlayerFactionProfile | null;
  onRename: (id: string, newName: string) => void;
  onUpdateBannerConfig?: (
    id: string,
    opts: { name?: string; crest?: BannerCrest; setRespawnDefault?: boolean }
  ) => void;
  onFoundFaction?: (opts: {
    name: string;
    motto?: string;
    crest: BannerCrest;
    capitalStrongholdId?: string;
  }) => void;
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
  playerFaction = null,
  onRename,
  onUpdateBannerConfig,
  onFoundFaction,
  onRallyColonists,
  onWithdrawSupply,
  onOpenMessenger,
  onClose,
}: StrongholdBannerModalProps) {
  const [name, setName] = useState(marker.name);
  const [draftCrest, setDraftCrest] = useState<BannerCrest>(() => ({
    ...(marker.crest ?? playerFaction?.crest ?? createDefaultBannerCrest()),
  }));
  const [factionName, setFactionName] = useState(playerFaction?.name ?? marker.factionName ?? '');
  const [factionMotto, setFactionMotto] = useState(playerFaction?.motto ?? marker.motto ?? '');
  const [isRespawnDefault, setIsRespawnDefault] = useState(Boolean(marker.isRespawnDefault));
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    setName(marker.name);
    setDraftCrest({ ...(marker.crest ?? playerFaction?.crest ?? createDefaultBannerCrest()) });
    setFactionName(playerFaction?.name ?? marker.factionName ?? '');
    setFactionMotto(playerFaction?.motto ?? marker.motto ?? '');
    setIsRespawnDefault(Boolean(marker.isRespawnDefault));
  }, [marker, playerFaction]);

  const supplyEntries = Object.entries(supplies).filter(([, n]) => n > 0);
  const cb = marker.claimBounds;
  const claimW = cb ? cb.maxTx - cb.minTx + 1 : 24;
  const claimH = cb ? cb.maxTy - cb.minTy + 1 : 24;

  return (
    <div className="fixed inset-0 z-50 bg-black/82 flex items-center justify-center p-3 md:p-4">
      <div className="rpg-panel max-w-2xl w-full max-h-[92vh] overflow-y-auto p-5 space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[#4a3b2a] pb-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="rpg-slot w-12 h-12 flex items-center justify-center shrink-0">
              <HeraldicCrestPreview crest={draftCrest} size={38} />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-lg font-bold text-[#f6ecd7] flex items-center gap-1.5 truncate">
                <Flag className="w-4 h-4 text-[#e6c16c] shrink-0" />
                <span className="truncate">{marker.name}</span>
              </h2>
              <p className="text-xs text-[#b0a28b] font-mono-tabular">
                Banner ({marker.tx}, {marker.ty}) · Claimed Land {claimW}×{claimH} tiles
                {cb ? ` (${cb.minTx}..${cb.maxTx}, ${cb.minTy}..${cb.maxTy})` : ''}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close stronghold banner"
            className="rpg-btn p-1.5 text-[#d6cab3] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Land Claim & Respawn Beacon Summary */}
        <div className="rpg-inset p-3 flex flex-wrap items-center justify-between gap-3 text-xs text-[#d6c8b0]">
          <div className="flex items-start gap-2.5 flex-1 min-w-[220px]">
            <ShieldCheck className="w-4 h-4 text-[#86d496] shrink-0 mt-0.5" />
            <span>
              Guards your claimed <strong className="text-[#f5ead4]">{claimW}×{claimH} frontier plot</strong> against night monster spawns, receives supply caravans, and serves as a Stronghold Respawn Beacon.
            </span>
          </div>
          {onUpdateBannerConfig && (
            <button
              type="button"
              onClick={() => {
                const next = !isRespawnDefault;
                setIsRespawnDefault(next);
                onUpdateBannerConfig(marker.id, { setRespawnDefault: next });
                setSavedMsg(
                  next
                    ? `${marker.name} set as your preferred Stronghold Respawn Beacon.`
                    : `${marker.name} default respawn marker cleared.`
                );
              }}
              className={`px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 border ${
                isRespawnDefault
                  ? 'bg-[#2a3820] border-[#7fc474] text-[#b9f0ad]'
                  : 'rpg-btn text-[#e8dcc5]'
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              {isRespawnDefault ? 'Default Respawn Beacon' : 'Set as Respawn Beacon'}
            </button>
          )}
        </div>

        {/* Stronghold Name */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim()) return;
            onRename(marker.id, name.trim());
            setSavedMsg(`Stronghold renamed to "${name.trim()}".`);
          }}
          className="space-y-1.5"
        >
          <label className="block text-xs font-semibold text-[#efe5d1]">Stronghold Settlement Name</label>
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

        {/* Heraldic Crest Customizer */}
        <div className="rpg-inset p-3.5 space-y-3 border border-[#5e472c]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#3a2d1e] pb-2">
            <div className="font-display text-xs font-bold text-[#f2cf78] inline-flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              Customize Banner Crest
            </div>
            {onUpdateBannerConfig && (
              <button
                type="button"
                onClick={() => {
                  onUpdateBannerConfig(marker.id, { crest: { ...draftCrest } });
                  setSavedMsg('Heraldic crest emblazoned onto your banners and hulls.');
                }}
                className="rpg-btn-gold px-3 py-1 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
              >
                Apply Crest to Banners
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
            <div className="md:col-span-4 flex flex-col items-center justify-center bg-[#120d09] border border-[#3a2d1e] py-3 px-2 gap-2">
              <HeraldicCrestPreview crest={draftCrest} size={84} />
              <div className="text-[11px] font-mono-tabular text-[#cbb692] text-center">
                {BANNER_SHAPE_OPTIONS.find((s) => s.id === draftCrest.shape)?.label} ·{' '}
                {BANNER_SIGIL_OPTIONS.find((s) => s.id === draftCrest.sigil)?.label}
              </div>
            </div>

            <div className="md:col-span-8 space-y-2.5 text-xs">
              {/* Banner Cut */}
              <div>
                <div className="text-[11px] text-[#bfa989] mb-1">Banner Cut</div>
                <div className="flex flex-wrap gap-1.5">
                  {BANNER_SHAPE_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setDraftCrest((c) => ({ ...c, shape: opt.id }))}
                      className={`px-2.5 py-1 text-[11px] border cursor-pointer whitespace-nowrap ${
                        draftCrest.shape === opt.id
                          ? 'bg-[#362617] border-[#cfa15a] text-[#f7e2a8] font-semibold'
                          : 'bg-[#17110c] border-[#3a2d1e] text-[#cbb692] hover:border-[#6e5636]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Field Division */}
              <div>
                <div className="text-[11px] text-[#bfa989] mb-1">Field Division</div>
                <div className="flex flex-wrap gap-1.5">
                  {BANNER_PATTERN_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setDraftCrest((c) => ({ ...c, pattern: opt.id }))}
                      className={`px-2.5 py-1 text-[11px] border cursor-pointer whitespace-nowrap ${
                        draftCrest.pattern === opt.id
                          ? 'bg-[#362617] border-[#cfa15a] text-[#f7e2a8] font-semibold'
                          : 'bg-[#17110c] border-[#3a2d1e] text-[#cbb692] hover:border-[#6e5636]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Sigil */}
              <div>
                <div className="text-[11px] text-[#bfa989] mb-1">Sigil Charge</div>
                <div className="grid grid-cols-4 gap-1.5">
                  {BANNER_SIGIL_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setDraftCrest((c) => ({ ...c, sigil: opt.id }))}
                      className={`px-2 py-1 text-[11px] border cursor-pointer flex items-center justify-center gap-1 whitespace-nowrap ${
                        draftCrest.sigil === opt.id
                          ? 'bg-[#362617] border-[#cfa15a] text-[#f7e2a8] font-semibold'
                          : 'bg-[#17110c] border-[#3a2d1e] text-[#cbb692] hover:border-[#6e5636]'
                      }`}
                    >
                      <span>{opt.glyph}</span>
                      <span>{opt.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Tincture Presets & Custom Colors */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#322619]">
            <div className="flex flex-wrap items-center gap-1.5">
              {BANNER_COLOR_PRESETS.map((preset) => (
                <button
                  key={preset.name}
                  type="button"
                  title={preset.name}
                  onClick={() =>
                    setDraftCrest((c) => ({
                      ...c,
                      primaryColor: preset.primary,
                      secondaryColor: preset.secondary,
                      sigilColor: preset.sigil,
                    }))
                  }
                  className="px-2 py-1 bg-[#16100b] border border-[#4a3925] hover:border-[#cfa15a] text-[10px] text-[#e5d8bf] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <span
                    className="inline-block w-2.5 h-2.5 border border-black"
                    style={{ backgroundColor: preset.primary }}
                  />
                  <span
                    className="inline-block w-2.5 h-2.5 border border-black"
                    style={{ backgroundColor: preset.secondary }}
                  />
                  <span>{preset.name.split(' ')[0]}</span>
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2.5 text-[11px] text-[#cbb692]">
              <label className="inline-flex items-center gap-1 cursor-pointer">
                <span>Main</span>
                <input
                  type="color"
                  value={draftCrest.primaryColor}
                  onChange={(e) => setDraftCrest((c) => ({ ...c, primaryColor: e.target.value }))}
                  className="w-6 h-5 bg-transparent border border-[#5a452b] cursor-pointer"
                />
              </label>
              <label className="inline-flex items-center gap-1 cursor-pointer">
                <span>Trim</span>
                <input
                  type="color"
                  value={draftCrest.secondaryColor}
                  onChange={(e) => setDraftCrest((c) => ({ ...c, secondaryColor: e.target.value }))}
                  className="w-6 h-5 bg-transparent border border-[#5a452b] cursor-pointer"
                />
              </label>
              <label className="inline-flex items-center gap-1 cursor-pointer">
                <span>Sigil</span>
                <input
                  type="color"
                  value={draftCrest.sigilColor}
                  onChange={(e) => setDraftCrest((c) => ({ ...c, sigilColor: e.target.value }))}
                  className="w-6 h-5 bg-transparent border border-[#5a452b] cursor-pointer"
                />
              </label>
            </div>
          </div>
        </div>

        {/* Player Faction Charter */}
        {onFoundFaction && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!factionName.trim()) return;
              onFoundFaction({
                name: factionName.trim(),
                motto: factionMotto.trim() || undefined,
                crest: { ...draftCrest },
                capitalStrongholdId: marker.id,
              });
              setSavedMsg(
                playerFaction
                  ? `Updated charter for ${factionName.trim()}.`
                  : `Founded your faction "${factionName.trim()}" and claimed this ${claimW}×${claimH} charter!`
              );
            }}
            className="rpg-inset p-3.5 space-y-2.5 border border-[#73562d] bg-[#19130d]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-display text-xs font-bold text-[#f5d882] inline-flex items-center gap-1.5">
                <Crown className="w-3.5 h-3.5" />
                {playerFaction
                  ? `Your Founded Faction · ${playerFaction.name}`
                  : 'Found Your Own Faction'}
              </div>
              <span className="text-[11px] font-mono-tabular text-[#bfa989] inline-flex items-center gap-1">
                <MapIcon className="w-3 h-3 text-[#f0cf7b]" />
                Chartered {claimW}×{claimH} Settlement Plot
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                maxLength={32}
                value={factionName}
                onChange={(e) => setFactionName(e.target.value)}
                placeholder="Faction Name (e.g. Order of the Pale Ember)"
                className="rpg-inset px-3 py-1.5 text-xs text-[#f5ead4] focus:outline-none focus:border-[#c49a58]"
              />
              <input
                type="text"
                maxLength={64}
                value={factionMotto}
                onChange={(e) => setFactionMotto(e.target.value)}
                placeholder="Banner Motto (optional)"
                className="rpg-inset px-3 py-1.5 text-xs text-[#f5ead4] focus:outline-none focus:border-[#c49a58]"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] text-[#bfa989]">
                Every Stronghold Banner you plant flies this crest and claims frontier land for your settlement.
              </span>
              <button
                type="submit"
                disabled={!factionName.trim()}
                className="rpg-btn-gold px-4 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
              >
                {playerFaction ? 'Update Faction & Crest' : 'Found Faction'}
              </button>
            </div>
          </form>
        )}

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
