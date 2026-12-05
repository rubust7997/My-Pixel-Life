import { X, Shield, Crown, Scale, MapPin, ScrollText } from 'lucide-react';
import { CharacterSave, FactionId } from '../types/game';
import {
  getFactionDiscount,
  getFactionStanding,
  getGuildRankLabel,
} from '../engine/catalog';
import { PixelCornerRivets, PixelFiligreeRule, PixelHudIcon, PixelWaxSeal } from './MedievalChrome';

interface GuildFactionModalProps {
  character: CharacterSave;
  onPledgeAllegiance: (factionId: FactionId) => void;
  onClose: () => void;
}

const FACTION_LEDGER: Array<{
  id: FactionId;
  name: string;
  motto: string;
  seat: string;
  desc: string;
  oathEffect: string;
  standingNotes: string;
  sealVariant: 'gold' | 'emerald' | 'crimson';
  barColor: string;
}> = [
  {
    id: 'guild',
    name: "Adventurers' Guild",
    motto: 'Steel, Coin & Open Roads',
    seat: 'Oakhaven Guildhall & Frontier Outposts',
    desc: 'A chartered fellowship of scouts, caravan wardens, and artisans who safeguard trade routes and track threats across the mist.',
    oathEffect: 'Recognized as a sworn Guildsman. Grants +15 Guild standing on oath and unlocks merchant trust across frontier halls.',
    standingNotes: 'Improved by aiding Guild-aligned towns, defending roads from bandits and undead, and completing Elder tasks.',
    sealVariant: 'gold',
    barColor: 'linear-gradient(90deg, #8a6220 0%, #e6be67 100%)',
  },
  {
    id: 'hearthwardens',
    name: 'The Hearthwardens',
    motto: 'Keep the Ember Alight',
    seat: 'Sanctuary Hearth, Villages & Timber Bastions',
    desc: 'Stoic builders, millers, smiths, and militia defending surviving farming settlements and lighting watchfires against the night.',
    oathEffect: 'Sworn protector of the living settlements. Grants +15 Hearthwarden standing and deeper village market discounts.',
    standingNotes: 'Improved by slaying threats near village gates or your Hearth, supplying local market stalls, and building town homes.',
    sealVariant: 'emerald',
    barColor: 'linear-gradient(90deg, #2b663b 0%, #71c986 100%)',
  },
  {
    id: 'ashen_order',
    name: 'The Ashen Order',
    motto: 'What Rises Shall Endure',
    seat: 'The Ashen Keeps & Blighted Ruins',
    desc: 'Reclusive necromantic covens who bind drifting miasma within ancient barrows and rule the risen host of the frontier.',
    oathEffect: 'Walk unharmed among risen corpses, bone archers, and Coven necromancers unless you strike them first.',
    standingNotes: 'Slaying Coven undead while pledged loses standing (-8 Rep). Outlaw bandits and cavern spiders do not count as Coven forces.',
    sealVariant: 'crimson',
    barColor: 'linear-gradient(90deg, #522970 0%, #b178e6 100%)',
  },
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
  onClose,
}: GuildFactionModalProps) {
  const rankLabel = getGuildRankLabel(character.guildPoints);
  const activeAllegiance = FACTION_LEDGER.find((f) => f.id === character.allegianceFaction) ?? null;

  return (
    <div className="fixed inset-0 z-50 bg-black/82 flex items-center justify-center p-4">
      <div className="rpg-panel relative max-w-4xl w-full max-h-[90vh] overflow-y-auto flex flex-col">
        <PixelCornerRivets size={14} tone="gold" />

        {/* Header */}
        <div className="rpg-header-band px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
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
                <span className="text-[#e8dcc5] font-semibold">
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

        <div className="p-5 space-y-5">
          {/* Faction Standing Cards (Info & Standings Only) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {FACTION_LEDGER.map((f) => {
              const rep = character.factions[f.id] ?? 0;
              const standing = getFactionStanding(rep);
              const discount = getFactionDiscount(rep);
              const pct = rep < 0 ? 0 : Math.min(100, Math.max(3, Math.round((rep / 150) * 100)));
              const isPledged = character.allegianceFaction === f.id;
              const canPledge = !isPledged && rep >= 0;

              return (
                <div
                  key={f.id}
                  className={`rpg-inset p-4 flex flex-col justify-between gap-3 ${
                    isPledged
                      ? f.id === 'ashen_order'
                        ? 'border-2 border-[#9a63d6]'
                        : f.id === 'hearthwardens'
                          ? 'border-2 border-[#5fa872]'
                          : 'border-2 border-[#cfa15a]'
                      : ''
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="font-display text-base font-bold text-[#f6ecd7] leading-tight">
                          {f.name}
                        </h3>
                        <p className="text-[11px] italic text-[#b39c7a] mt-0.5">&ldquo;{f.motto}&rdquo;</p>
                      </div>
                      <PixelWaxSeal variant={f.sealVariant} size={30} title={f.name} />
                    </div>

                    {/* Standing & Progress Bar */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-xs font-mono-tabular">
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
                      <div className="h-2.5 bg-[#0a0806] border border-[#4a3925] overflow-hidden relative">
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
                      <div className="text-[10px] font-mono-tabular text-[#a89275]">
                        Trade Standing: {discount.label}
                      </div>
                    </div>

                    <div className="text-[11px] text-[#a89275] inline-flex items-start gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#cfa15a] shrink-0 mt-0.5" />
                      <span>{f.seat}</span>
                    </div>

                    <p className="text-xs text-[#d6cab3] leading-relaxed">{f.desc}</p>

                    <div className="border-t border-[#3b2d1f] pt-2 space-y-1.5 text-[11px] leading-snug">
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

                  <div className="pt-1">
                    {isPledged ? (
                      <div className="w-full py-1.5 px-2 text-center text-xs font-display font-semibold text-[#f5e7c6] bg-[#2a1f14] border border-[#b89152] inline-flex items-center justify-center gap-1.5">
                        <Shield className="w-3.5 h-3.5 text-[#f2cf78]" />
                        Sworn Allegiance
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={!canPledge}
                        onClick={() => onPledgeAllegiance(f.id)}
                        className={`w-full py-1.5 px-3 text-xs font-semibold whitespace-nowrap ${
                          canPledge
                            ? 'rpg-btn text-[#f5e7c6] cursor-pointer'
                            : 'bg-[#120e0b] border border-[#2c2218] text-[#665644] cursor-not-allowed'
                        }`}
                      >
                        {rep < 0
                          ? 'Unfriendly (Cannot Pledge)'
                          : `Pledge to ${f.id === 'ashen_order' ? 'Ashen Order' : f.name}`}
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
                Realm Etiquette
              </div>
              <p>
                Speak with <span className="text-[#f5e7c6] font-semibold">Village Elders</span> and townsfolk in person to accept local tasks, donate coin for goodwill, or arrange trade.
              </p>
              <p>
                To dispatch long-distance ravens, carrier pigeons, or supply caravans, visit a <span className="text-[#f5e7c6] font-semibold">Raven &amp; Pigeon Coop</span> in any town square or build one at a Carpenter Bench.
              </p>
              <p>
                Weapons and armor are forged by hand from templates and materials at a <span className="text-[#f5e7c6] font-semibold">Bastion Forge</span>, never bought through this ledger.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
