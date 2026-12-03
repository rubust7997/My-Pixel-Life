import { X, Shield, RefreshCw, CheckCircle2, Lock, Crown, Truck } from 'lucide-react';
import { CharacterSave, FactionId, Quest } from '../types/game';
import {
  getFactionStanding,
  getGuildRankLabel,
  UNIQUE_ITEMS,
} from '../engine/catalog';
import { PixelCanvasIcon } from './PixelCanvasIcon';
import { CoinAmount } from './CoinAmount';

interface GuildFactionModalProps {
  character: CharacterSave;
  contracts: Quest[];
  onClaimContract: (questId: string) => void;
  onRefreshContracts: () => void;
  onPledgeAllegiance: (factionId: FactionId) => void;
  onBuyUniqueWeapon: (weaponId: string, costGold: number) => boolean;
  onBuyUniqueArmor: (armorId: string, costGold: number) => boolean;
  onOpenMessenger?: () => void;
  onClose: () => void;
}

const FACTION_META: { id: FactionId; name: string; desc: string }[] = [
  {
    id: 'guild',
    name: "Adventurers' Guild",
    desc: 'Bounty contracts, guild relics, and frontier monster hunting.',
  },
  {
    id: 'hearthwardens',
    name: 'The Hearthwardens',
    desc: 'Bastion builders, smiths, and defenders of surviving towns.',
  },
  {
    id: 'ashen_order',
    name: 'The Ashen Order',
    desc: 'Necromantic covens of the Ashen Keeps. Pledge allegiance to walk unharmed among the risen.',
  },
];

export function GuildFactionModal({
  character,
  contracts,
  onClaimContract,
  onRefreshContracts,
  onPledgeAllegiance,
  onBuyUniqueWeapon,
  onBuyUniqueArmor,
  onOpenMessenger,
  onClose,
}: GuildFactionModalProps) {
  const rankLabel = getGuildRankLabel(character.guildPoints);

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
      <div className="bg-[#12151e] border border-[#2f3647] rounded-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#252b3a] pb-3">
          <div>
            <h2 className="font-display text-xl font-bold text-[#f5efe4]">
              Adventurers&apos; Guild &amp; Factions
            </h2>
            <p className="text-xs text-[#9fa4b5] font-mono-tabular">
              Guild Rank: <span className="text-amber-300 font-semibold">{rankLabel}</span> ({character.guildPoints} pts) · Treasury: <CoinAmount copper={character.gold} />
            </p>
          </div>
          <div className="flex items-center gap-2">
            {onOpenMessenger && (
              <button
                type="button"
                onClick={onOpenMessenger}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#182132] hover:bg-[#223047] border border-sky-600/50 text-xs font-semibold text-sky-200 cursor-pointer"
              >
                <Truck className="w-3.5 h-3.5 text-amber-300" />
                Merchants&apos; Guild Caravans &amp; Ravens
              </button>
            )}
            <button type="button" onClick={onClose} className="p-1.5 rounded hover:bg-[#1e2330] text-[#b8b3a8] cursor-pointer">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Faction Reputation Bars & Allegiance */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {FACTION_META.map((f) => {
            const rep = character.factions[f.id] ?? 0;
            const standing = getFactionStanding(rep);
            const pct = Math.min(100, Math.max(4, Math.round((rep / 150) * 100)));
            const isPledged = character.allegianceFaction === f.id;
            const canPledge = !isPledged && rep >= 0;
            return (
              <div
                key={f.id}
                className={`bg-[#0b0d12] border rounded-lg p-3 space-y-2 flex flex-col justify-between ${
                  isPledged
                    ? f.id === 'ashen_order'
                      ? 'border-purple-500/60'
                      : 'border-amber-500/60'
                    : 'border-[#252b3b]'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#f5efe4]">{f.name}</span>
                    <span className="font-mono-tabular text-amber-300">{standing} ({rep})</span>
                  </div>
                  <div className="h-2 bg-[#1a1f2d] rounded-sm overflow-hidden">
                    <div
                      className={`h-full ${f.id === 'ashen_order' ? 'bg-purple-500' : 'bg-amber-500'}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-[#9fa4b5] leading-snug">{f.desc}</p>
                </div>
                <div className="pt-1">
                  {isPledged ? (
                    <div
                      className={`w-full py-1 px-2 rounded text-[11px] font-semibold text-center ${
                        f.id === 'ashen_order'
                          ? 'bg-purple-950/60 text-purple-200 border border-purple-500/40'
                          : 'bg-amber-950/50 text-amber-200 border border-amber-500/40'
                      }`}
                    >
                      Pledged Allegiance
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={!canPledge}
                      onClick={() => onPledgeAllegiance(f.id)}
                      className={`w-full py-1 px-2 rounded text-[11px] font-semibold transition-colors ${
                        canPledge
                          ? f.id === 'ashen_order'
                            ? 'bg-purple-900/50 hover:bg-purple-800/70 text-purple-100 border border-purple-500/40 cursor-pointer'
                            : 'bg-[#1b202e] hover:bg-[#262d40] text-amber-200 border border-[#323a50] cursor-pointer'
                          : 'bg-[#151822] text-[#5c6378] cursor-not-allowed'
                      }`}
                    >
                      {rep < 0 ? 'Unfriendly (Cannot Pledge)' : `Pledge to ${f.id === 'ashen_order' ? 'Ashen Coven' : f.name}`}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
          {/* Guild Contracts (Offline Quest Generator) */}
          <div className="md:col-span-7 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#f5efe4]">Guild Bounty Contracts</h3>
              <button
                type="button"
                onClick={onRefreshContracts}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#1b202e] hover:bg-[#262d40] border border-[#323a50] text-xs font-medium text-amber-300 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Generate Contracts
              </button>
            </div>

            <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
              {contracts.map((q) => (
                <div
                  key={q.id}
                  className="bg-[#0b0d12] border border-[#252b3b] rounded-lg p-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[#f5efe4] flex items-center gap-2">
                      <span>{q.title}</span>
                      {q.claimed && (
                        <span className="text-[11px] text-emerald-400 inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Claimed
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#9fa4b5] mt-0.5">{q.description}</p>
                    <div className="text-[11px] font-mono-tabular text-amber-300 mt-1">
                      Progress: {q.progress}/{q.targetCount} · <CoinAmount copper={q.rewardGold} /> · {q.rewardXp} XP
                      {q.rewardRep ? ` · +${q.rewardRep.amount} ${q.rewardRep.faction.replace('_', ' ')} rep` : ''}
                    </div>
                  </div>
                  {q.completed && !q.claimed && (
                    <button
                      type="button"
                      onClick={() => onClaimContract(q.id)}
                      className="px-3 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shrink-0 cursor-pointer"
                    >
                      Claim
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Guild & Coven Vault: Unique Relics & Stable Notice */}
          <div className="md:col-span-5 space-y-3">
            <h3 className="text-sm font-semibold text-[#f5efe4]">Faction Vault &amp; Relics</h3>
            <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
              <div className="bg-[#0b0d12] border border-[#252b3b] rounded-lg p-3 text-xs text-[#9fa4b5] leading-relaxed">
                Looking for a horse or worg? Visit <span className="text-amber-300 font-semibold">Stablemaster Bran</span> at Oakhaven East Gate or <span className="text-amber-300 font-semibold">Ostler Mara</span> at Grimford Crossing.
              </div>

              {UNIQUE_ITEMS.weapons.map((uw) => {
                const owned = character.weapons.some((w) => w.id === uw.id);
                const isCoven = uw.id.includes('coven');
                const cost = isCoven ? 22000 : 24000;
                const reqMet = isCoven
                  ? character.allegianceFaction === 'ashen_order' || (character.factions.ashen_order ?? 0) >= 50
                  : character.guildPoints >= 50;
                const ok = !owned && character.gold >= cost && reqMet;
                return (
                  <div
                    key={uw.id}
                    className={`bg-[#0b0d12] border rounded-lg p-2.5 flex items-center justify-between gap-2 ${
                      isCoven ? 'border-purple-500/35' : 'border-amber-500/30'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <PixelCanvasIcon grid={uw.sprite} size={28} />
                      <div className="min-w-0">
                        <div className={`text-xs font-semibold truncate inline-flex items-center gap-1 ${isCoven ? 'text-purple-300' : 'text-amber-300'}`}>
                          <Crown className="w-3 h-3" /> {uw.name}
                        </div>
                        <div className="text-[11px] font-mono-tabular text-[#9fa4b5]">
                          {uw.damage} DMG · {isCoven ? 'Ashen Coven (50 Rep / Pledge)' : 'Unique Relic (50 Guild Pts)'}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={!ok}
                      onClick={() => onBuyUniqueWeapon(uw.id, cost)}
                      className={`px-3 py-1.5 rounded text-xs font-semibold shrink-0 ${
                        owned
                          ? 'bg-[#1a1f2d] text-emerald-300'
                          : ok
                            ? isCoven
                              ? 'bg-purple-600 hover:bg-purple-500 text-white cursor-pointer'
                              : 'bg-amber-500 hover:bg-amber-400 text-[#0d0f14] cursor-pointer'
                            : 'bg-[#181c26] text-[#5c6378] cursor-not-allowed'
                      }`}
                    >
                      {owned ? 'Owned' : !reqMet ? <Lock className="w-3.5 h-3.5" /> : <CoinAmount copper={cost} className={ok && !isCoven ? 'text-[#0d0f14]' : undefined} />}
                    </button>
                  </div>
                );
              })}

              {UNIQUE_ITEMS.armors.map((ua) => {
                const owned = character.armors.some((a) => a.id === ua.id);
                const isCoven = ua.id.includes('coven');
                const cost = isCoven ? 19000 : 20000;
                const reqMet = isCoven
                  ? character.allegianceFaction === 'ashen_order' || (character.factions.ashen_order ?? 0) >= 50
                  : character.guildPoints >= 50;
                const ok = !owned && character.gold >= cost && reqMet;
                return (
                  <div
                    key={ua.id}
                    className={`bg-[#0b0d12] border rounded-lg p-2.5 flex items-center justify-between gap-2 ${
                      isCoven ? 'border-purple-500/35' : 'border-amber-500/30'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <PixelCanvasIcon grid={ua.sprite} size={28} />
                      <div className="min-w-0">
                        <div className={`text-xs font-semibold truncate inline-flex items-center gap-1 ${isCoven ? 'text-purple-300' : 'text-amber-300'}`}>
                          <Shield className="w-3 h-3" /> {ua.name}
                        </div>
                        <div className="text-[11px] font-mono-tabular text-[#9fa4b5]">
                          +{ua.defense} Def · +{ua.hpBonus} HP · {isCoven ? 'Ashen Coven' : 'Unique Relic'}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={!ok}
                      onClick={() => onBuyUniqueArmor(ua.id, cost)}
                      className={`px-3 py-1.5 rounded text-xs font-semibold shrink-0 ${
                        owned
                          ? 'bg-[#1a1f2d] text-emerald-300'
                          : ok
                            ? isCoven
                              ? 'bg-purple-600 hover:bg-purple-500 text-white cursor-pointer'
                              : 'bg-amber-500 hover:bg-amber-400 text-[#0d0f14] cursor-pointer'
                            : 'bg-[#181c26] text-[#5c6378] cursor-not-allowed'
                      }`}
                    >
                      {owned ? 'Owned' : !reqMet ? <Lock className="w-3.5 h-3.5" /> : <CoinAmount copper={cost} className={ok && !isCoven ? 'text-[#0d0f14]' : undefined} />}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
