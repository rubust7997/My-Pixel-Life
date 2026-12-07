import { useMemo, useState } from 'react';
import { X, Shield, Crown, Scale, MapPin, ScrollText, FilePlus2 } from 'lucide-react';
import { CharacterSave, FactionId } from '../types/game';
import {
  getFactionDiscount,
  getFactionStanding,
  getGuildRankLabel,
} from '../engine/catalog';
import {
  ALL_FACTION_IDS,
  FACTION_DETAILS,
  FactionGroup,
  getAnimalFactionStanding,
  getFactionRankTitle,
  isAnimalRace,
} from '../engine/isekaiSaga';
import { PixelCornerRivets, PixelFiligreeRule, PixelHudIcon, PixelWaxSeal } from './MedievalChrome';

interface GuildFactionModalProps {
  character: CharacterSave;
  onPledgeAllegiance: (factionId: FactionId) => void;
  onAcceptFactionQuest?: (factionId: FactionId) => void;
  onClose: () => void;
}

type FilterTab = 'all' | FactionGroup;

const FILTER_TABS: Array<{ id: FilterTab; label: string }> = [
  { id: 'all', label: `All (${ALL_FACTION_IDS.length})` },
  { id: 'civic', label: 'Civic & Crown' },
  { id: 'arcane_wild', label: 'Arcane & Wild' },
  { id: 'shadow_horde', label: 'Shadow & Horde' },
];

const STANDING_TIERS = [
  { label: 'Hostile / Unfriendly', range: 'Below 0', effect: 'Merchants refuse trade; cannot pledge allegiance' },
  { label: 'Neutral', range: '0 – 29', effect: 'Standard market prices (100%)' },
  { label: 'Friendly', range: '30 – 79', effect: '10% trade discount at faction stalls' },
  { label: 'Honored', range: '80 – 149', effect: '20% trade discount & diplomatic favor' },
  { label: 'Exalted', range: '150+', effect: '30% trade discount & highest realm renown' },
];

export function GuildFactionModal({
  character,
  onPledgeAllegiance,
  onAcceptFactionQuest,
  onClose,
}: GuildFactionModalProps) {
  const [groupFilter, setGroupFilter] = useState<FilterTab>('all');
  const [contractNotice, setContractNotice] = useState<string | null>(null);

  const rankLabel = getGuildRankLabel(character.guildPoints);
  const activeAllegiance = character.allegianceFaction
    ? FACTION_DETAILS[character.allegianceFaction] ?? null
    : null;

  const visibleFactions = useMemo(() => {
    const all = ALL_FACTION_IDS.map((id) => FACTION_DETAILS[id]);
    if (groupFilter === 'all') return all;
    return all.filter((f) => f.group === groupFilter);
  }, [groupFilter]);

  return (
    <div className="fixed inset-0 z-50 bg-black/82 flex items-center justify-center p-3 md:p-4">
      <div className="rpg-panel relative max-w-5xl w-full max-h-[92vh] overflow-y-auto flex flex-col">
        <PixelCornerRivets size={14} tone="gold" />

        {/* Header */}
        <div className="rpg-header-band px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rpg-slot flex items-center justify-center shrink-0">
              <PixelHudIcon name="guild" size={24} />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-xl font-bold text-[#f5e7c6]">
                Realm Factions &amp; Standings
              </h2>
              <p className="text-xs text-[#bfa989] font-mono-tabular">
                Guild Rank: <span className="text-[#f2cf78] font-semibold">{rankLabel}</span> ({character.guildPoints} pts)
                <span className="text-[#634f38] mx-1.5" aria-hidden="true">·</span>
                Allegiance:{' '}
                <span
                  className="font-semibold"
                  style={{ color: activeAllegiance ? activeAllegiance.accentColor : '#e8dcc5' }}
                >
                  {activeAllegiance ? activeAllegiance.name : 'Unpledged Freeblade'}
                </span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close factions"
            className="rpg-btn w-9 h-9 flex items-center justify-center text-[#f0d394] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Group Filter Strip */}
        <div className="px-5 py-2.5 bg-[#15100c] border-b border-[#4a3925] flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex flex-wrap items-center gap-1.5">
            {FILTER_TABS.map((t) => {
              const selected = groupFilter === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setGroupFilter(t.id)}
                  className={`px-3 py-1.5 text-xs font-display font-semibold border cursor-pointer whitespace-nowrap transition-colors ${
                    selected
                      ? 'bg-[#362617] border-[#cfa15a] text-[#f7e2a8]'
                      : 'bg-[#1c1510] border-[#3a2d1e] text-[#bfa989] hover:text-[#f5ead4] hover:border-[#6e5636]'
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>
          {contractNotice && (
            <span className="text-[11px] font-mono-tabular text-[#f2cf78]">
              {contractNotice}
            </span>
          )}
        </div>

        <div className="p-4 md:p-5 space-y-5">
          {isAnimalRace(character.race) && (() => {
            const dual = getAnimalFactionStanding(character.factions, character.animalDualFavor);
            return (
              <div className="rpg-inset p-4 space-y-3 border border-[#8a6a38]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-sm font-bold text-[#f5e7c6]">
                      The Wilds · Dual Faction Standing (0 – 100)
                    </h3>
                    <p className="text-[11px] text-[#bfa989] mt-0.5">
                      As a creature of the Wilds, you belong to neither side—yet both Kingdoms and Monster Warrens respect your favor without permanent lock-in.
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  <div className="bg-[#120e0b] border border-[#4a3925] p-3 space-y-2">
                    <div className="flex items-center justify-between text-xs font-mono-tabular">
                      <span className="font-display font-bold text-[#f2cf78]">
                        Kingdom Standing · {dual.kingdomTier}
                      </span>
                      <span className="text-[#f6ecd7] font-bold">{dual.kingdomRep} / 100</span>
                    </div>
                    <div className="h-2.5 bg-[#090705] border border-[#4a3925]">
                      <div
                        className="h-full"
                        style={{
                          width: `${dual.kingdomRep}%`,
                          background: 'linear-gradient(90deg, #8a6220 0%, #f2cf78 100%)',
                        }}
                      />
                    </div>
                    <div className="space-y-1 pt-1">
                      {dual.kingdomPerks.map((p) => (
                        <div key={p.threshold} className="text-[11px] flex items-start justify-between gap-2">
                          <span className={p.unlocked ? 'text-[#87d699] font-semibold' : 'text-[#7d6c56]'}>
                            [{p.threshold}] {p.title}
                          </span>
                          <span className="text-[10px] text-[#a89275] text-right">{p.desc}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="bg-[#120e0b] border border-[#4a3925] p-3 space-y-2">
                    <div className="flex items-center justify-between text-xs font-mono-tabular">
                      <span className="font-display font-bold text-[#a3d95b]">
                        Monster Standing · {dual.monsterTier}
                      </span>
                      <span className="text-[#f6ecd7] font-bold">{dual.monsterRep} / 100</span>
                    </div>
                    <div className="h-2.5 bg-[#090705] border border-[#4a3925]">
                      <div
                        className="h-full"
                        style={{
                          width: `${dual.monsterRep}%`,
                          background: 'linear-gradient(90deg, #3b5916 0%, #a3d95b 100%)',
                        }}
                      />
                    </div>
                    <div className="space-y-1 pt-1">
                      {dual.monsterPerks.map((p) => (
                        <div key={p.threshold} className="text-[11px] flex items-start justify-between gap-2">
                          <span className={p.unlocked ? 'text-[#a3d95b] font-semibold' : 'text-[#7d6c56]'}>
                            [{p.threshold}] {p.title}
                          </span>
                          <span className="text-[10px] text-[#a89275] text-right">{p.desc}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* 9 Faction Standing Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {visibleFactions.map((f) => {
              const rep = character.factions[f.id] ?? 0;
              const standing = getFactionStanding(rep);
              const rankTitle = getFactionRankTitle(f.id, rep);
              const discount = getFactionDiscount(rep);
              const pct = rep < 0 ? 0 : Math.min(100, Math.max(3, Math.round((rep / 150) * 100)));
              const isPledged = character.allegianceFaction === f.id;
              const canPledge = !isPledged && rep >= 0;
              const allyDetail = f.ally ? FACTION_DETAILS[f.ally] : null;
              const rivalDetail = f.rival ? FACTION_DETAILS[f.rival] : null;

              return (
                <div
                  key={f.id}
                  className="rpg-inset p-3.5 flex flex-col justify-between gap-3"
                  style={
                    isPledged
                      ? { borderWidth: 2, borderColor: f.borderColor }
                      : undefined
                  }
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3
                          className="font-display text-sm font-bold leading-tight truncate"
                          style={{ color: isPledged ? f.accentColor : '#f6ecd7' }}
                        >
                          {f.name}
                        </h3>
                        <p className="text-[11px] italic text-[#b39c7a] mt-0.5 truncate">
                          &ldquo;{f.motto}&rdquo;
                        </p>
                        <div className="text-[10px] font-mono-tabular text-[#cbb692] mt-0.5 truncate">
                          Rank: <span style={{ color: f.accentColor }}>{rankTitle}</span>
                        </div>
                      </div>
                      <PixelWaxSeal variant={f.sealVariant} size={28} title={f.name} />
                    </div>

                    {/* Standing & Progress Bar */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[11px] font-mono-tabular">
                        <span
                          className={
                            discount.hostile
                              ? 'text-[#f07668] font-semibold'
                              : rep >= 80
                                ? 'text-[#87d699] font-semibold'
                                : 'text-[#f2cf78] font-semibold'
                          }
                        >
                          {standing}
                        </span>
                        <span className="text-[#d6c8b0]">{rep} / 150 Rep</span>
                      </div>
                      <div className="h-2 bg-[#0a0806] border border-[#4a3925] overflow-hidden relative">
                        <div
                          className="h-full transition-all"
                          style={{ width: `${pct}%`, background: f.barColor }}
                        />
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0"
                          style={{
                            backgroundImage:
                              'linear-gradient(90deg, transparent 19.5%, rgba(10,7,5,0.75) 20%, transparent 20.5%, transparent 52.8%, rgba(10,7,5,0.75) 53.3%, transparent 53.8%)',
                          }}
                        />
                      </div>
                      <div className="text-[10px] font-mono-tabular text-[#a89275] flex flex-wrap items-center gap-x-1.5">
                        <span>{discount.label}</span>
                        {allyDetail && (
                          <>
                            <span className="text-[#5e4c36]" aria-hidden="true">·</span>
                            <span>
                              Ally: <span className="text-[#95db9f]">{allyDetail.shortName}</span>
                            </span>
                          </>
                        )}
                        {rivalDetail && (
                          <>
                            <span className="text-[#5e4c36]" aria-hidden="true">·</span>
                            <span>
                              Rival: <span className="text-[#ef8a7e]">{rivalDetail.shortName}</span>
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="text-[11px] text-[#a89275] inline-flex items-start gap-1.5">
                      <MapPin className="w-3 h-3 text-[#cfa15a] shrink-0 mt-0.5" />
                      <span className="leading-snug">{f.seat}</span>
                    </div>

                    <p className="text-[11px] text-[#d6cab3] leading-relaxed">{f.desc}</p>

                    <div className="border-t border-[#3b2d1f] pt-2 space-y-1 text-[10px] leading-snug">
                      <div className="text-[#c7b79d]">
                        <span className="text-[#f2cf78] font-semibold inline-flex items-center gap-1">
                          <Crown className="w-3 h-3" /> Oath:
                        </span>{' '}
                        {f.oathEffect}
                      </div>
                      <div className="text-[#a89275]">
                        <span className="text-[#d6cab3] font-semibold">Reputation:</span> {f.standingNotes}
                      </div>
                    </div>
                  </div>

                  <div className="pt-1 space-y-1.5">
                    {isPledged ? (
                      <div
                        className="w-full py-1.5 px-2 text-center text-[11px] font-display font-semibold text-[#f5e7c6] bg-[#2a1f14] border inline-flex items-center justify-center gap-1.5"
                        style={{ borderColor: f.borderColor }}
                      >
                        <Shield className="w-3.5 h-3.5" style={{ color: f.accentColor }} />
                        Sworn Allegiance
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={!canPledge}
                        onClick={() => onPledgeAllegiance(f.id)}
                        className={`w-full py-1.5 px-2.5 text-[11px] font-semibold whitespace-nowrap truncate ${
                          canPledge
                            ? 'rpg-btn text-[#f5e7c6] cursor-pointer'
                            : 'bg-[#120e0b] border border-[#2c2218] text-[#665644] cursor-not-allowed'
                        }`}
                        title={
                          canPledge && rivalDetail
                            ? `Pledging grants +15 ${f.shortName} Rep and applies -8 ${rivalDetail.shortName} Rep`
                            : undefined
                        }
                      >
                        {rep < 0
                          ? 'Hostile (Cannot Pledge)'
                          : rivalDetail
                            ? `Pledge (-8 ${rivalDetail.shortName} Rep)`
                            : `Pledge to ${f.shortName}`}
                      </button>
                    )}

                    {onAcceptFactionQuest && (
                      <button
                        type="button"
                        onClick={() => {
                          onAcceptFactionQuest(f.id);
                          setContractNotice(`Checked ${f.shortName} contract board — see Journal (M).`);
                        }}
                        className="w-full py-1 px-2.5 text-[11px] font-medium bg-[#1d150f] hover:bg-[#2c2016] border border-[#5c452a] text-[#e6cf99] inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
                      >
                        <FilePlus2 className="w-3 h-3 text-[#d9b462]" />
                        Take Contract
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <PixelFiligreeRule />

          {/* Diplomatic Standing Reference & World Guidance */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="md:col-span-7 rpg-inset p-3.5 space-y-2">
              <div className="font-display text-xs font-bold text-[#e6c478] inline-flex items-center gap-1.5">
                <Scale className="w-3.5 h-3.5" />
                Standing Tiers &amp; Trade Modifiers
              </div>
              <div className="divide-y divide-[#2e2318] text-[11px]">
                {STANDING_TIERS.map((tier) => (
                  <div key={tier.label} className="py-1.5 flex items-center justify-between gap-2">
                    <span className="text-[#e8dcc5] font-medium whitespace-nowrap">{tier.label}</span>
                    <span className="font-mono-tabular text-[#bfa989] whitespace-nowrap">{tier.range}</span>
                    <span className="text-[#a89275] text-right">{tier.effect}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="md:col-span-5 rpg-inset p-3.5 space-y-2 text-xs text-[#c7b79d] leading-relaxed">
              <div className="font-display text-xs font-bold text-[#e6c478] inline-flex items-center gap-1.5">
                <ScrollText className="w-3.5 h-3.5" />
                Oaths, Rivalries &amp; Warrens
              </div>
              <p>
                Taking an <span className="text-[#f5e7c6] font-semibold">Oath</span> grants an active combat, magic, harvest, or truce bonus (+15 Rep), while deducting <span className="text-[#ef8a7e] font-semibold">-8 Rep</span> from that order&apos;s rival.
              </p>
              <p>
                Up to two <span className="text-[#f5e7c6] font-semibold">Faction Contracts</span> may be held per order at once—even for hostile factions, allowing monster lineages to earn redemption in human realms.
              </p>
              <p>
                Every province shelters one independent <span className="text-[#a3d95b] font-semibold">Monster Settlement</span> loyal to the Ironfang Horde (shown in lime on your minimap).
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
