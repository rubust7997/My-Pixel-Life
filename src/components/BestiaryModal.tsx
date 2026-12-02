import { useState } from 'react';
import { X, Skull, ShieldAlert, PawPrint } from 'lucide-react';
import { AnimalKind, CharacterSave, EnemyKind } from '../types/game';
import { BESTIARY_DEFS, ITEM_CATALOG, WILDLIFE_BESTIARY_DEFS } from '../engine/catalog';
import { ITEM_SPRITES, NAMED_SPRITES } from '../engine/pixelArt';
import { PixelCanvasIcon } from './PixelCanvasIcon';

interface BestiaryModalProps {
  character: CharacterSave;
  onClose: () => void;
}

const ENEMY_ORDER: EnemyKind[] = [
  'corpse',
  'bone_archer',
  'fog_stalker',
  'blight_hound',
  'crypt_knight',
  'wraith',
  'dire_bat',
  'necromancer',
  'plague_rider',
];

const WILDLIFE_ORDER: AnimalKind[] = [
  'deer',
  'rabbit',
  'boar',
  'wolf',
  'bear',
  'goat',
  'mire_croc',
  'crow',
  'bird',
  'cow',
  'sheep',
  'pig',
  'chicken',
  'cat',
  'rat',
];

export function BestiaryModal({ character, onClose }: BestiaryModalProps) {
  const [tab, setTab] = useState<'threats' | 'wildlife'>('threats');
  const bestiary = character.bestiary ?? {};
  const wildlifeBestiary = character.wildlifeBestiary ?? {};
  const totalDiscovered = ENEMY_ORDER.filter((k) => (bestiary[k]?.kills ?? 0) > 0).length;
  const totalSlain = ENEMY_ORDER.reduce((acc, k) => acc + (bestiary[k]?.kills ?? 0), 0);
  const wildlifeDiscovered = WILDLIFE_ORDER.filter((k) => (wildlifeBestiary[k]?.kills ?? 0) > 0).length;

  return (
    <div className="fixed inset-0 z-50 bg-black/78 flex items-center justify-center p-4">
      <div className="bg-[#12151e] border border-[#2f3647] rounded-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-[#252b3a] pb-3">
          <div className="flex items-center gap-2.5">
            {tab === 'threats' ? (
              <Skull className="w-5 h-5 text-red-400" />
            ) : (
              <PawPrint className="w-5 h-5 text-emerald-400" />
            )}
            <div>
              <h2 className="font-display text-xl font-bold text-[#f5efe4]">Bestiary &amp; Field Ledger</h2>
              <p className="text-xs text-[#9fa4b5] font-mono-tabular">
                Threats {totalDiscovered}/{ENEMY_ORDER.length} · Wildlife {wildlifeDiscovered}/{WILDLIFE_ORDER.length} · Total Slain {totalSlain}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-lg bg-[#0b0d12] border border-[#252b3a] p-0.5">
              <button
                type="button"
                onClick={() => setTab('threats')}
                className={`px-3 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                  tab === 'threats' ? 'bg-red-900/50 text-red-200 border border-red-700/50' : 'text-[#9fa4b5] hover:text-[#e5e1d8]'
                }`}
              >
                Undead &amp; Threats
              </button>
              <button
                type="button"
                onClick={() => setTab('wildlife')}
                className={`px-3 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                  tab === 'wildlife' ? 'bg-emerald-900/45 text-emerald-200 border border-emerald-700/50' : 'text-[#9fa4b5] hover:text-[#e5e1d8]'
                }`}
              >
                Regional Wildlife
              </button>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded hover:bg-[#1e2330] text-[#b8b3a8] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {tab === 'threats' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {ENEMY_ORDER.map((kind) => {
              const def = BESTIARY_DEFS[kind];
              const entry = bestiary[kind];
              const kills = entry?.kills ?? 0;
              const discovered = kills > 0;
              const sprite = NAMED_SPRITES[kind] || NAMED_SPRITES.corpse;

              const threatColor =
                def.threat === 'Boss'
                  ? 'text-purple-300'
                  : def.threat === 'High'
                    ? 'text-red-400'
                    : def.threat === 'Moderate'
                      ? 'text-amber-300'
                      : 'text-[#9fa4b5]';

              return (
                <div
                  key={kind}
                  className={`rounded-lg border p-3.5 space-y-2.5 ${
                    discovered
                      ? 'bg-[#0b0d12] border-[#293042]'
                      : 'bg-[#090b10] border-[#1c212e] opacity-85'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-14 h-14 rounded-lg bg-[#141824] border border-[#2d3548] flex items-center justify-center shrink-0 ${
                          discovered ? '' : 'brightness-0 opacity-45'
                        }`}
                      >
                        <PixelCanvasIcon grid={sprite} size={42} />
                      </div>
                      <div>
                        <div className="text-sm font-bold text-[#f5efe4]">
                          {discovered ? def.name : 'Uncharted Threat'}
                        </div>
                        <div className="text-[11px] font-mono-tabular flex items-center gap-1.5 mt-0.5">
                          <span className={threatColor}>{def.threat} Threat</span>
                          <span aria-hidden="true" className="text-[#4a5166]">·</span>
                          <span className="text-[#9fa4b5]">
                            {discovered ? `Slain ${kills}` : '0 Slain'}
                          </span>
                          {discovered && entry && (
                            <>
                              <span aria-hidden="true" className="text-[#4a5166]">·</span>
                              <span className="text-amber-300">Max Lv.{entry.highestLevel}</span>
                            </>
                          )}
                        </div>
                        {discovered && entry && (
                          <div className="text-[10px] text-[#7c8296] font-mono-tabular mt-0.5">
                            First sighted Day {entry.firstSeenDay}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {discovered ? (
                    <>
                      <p className="text-xs text-[#c9c4b9] leading-relaxed">{def.lore}</p>
                      <div className="bg-[#121620] border border-[#222838] rounded p-2 text-[11px] space-y-1">
                        <div className="text-[#9fa4b5]">
                          <span className="text-[#e5e1d8] font-semibold">Behavior:</span> {def.behavior}
                        </div>
                        <div className="text-emerald-300/90 flex items-start gap-1">
                          <ShieldAlert className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                          <span>
                            <strong className="font-semibold">Tactics:</strong> {def.weakness}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 pt-0.5 flex-wrap">
                        <span className="text-[11px] text-[#8d93a6]">Known Drops:</span>
                        <div className="flex items-center gap-2 flex-wrap">
                          {def.drops.map((dropId) => {
                            const icon = ITEM_SPRITES[dropId];
                            const label =
                              dropId === 'gold_coin'
                                ? 'Coins'
                                : dropId === 'soul_shard'
                                  ? 'Soul Shard'
                                  : ITEM_CATALOG[dropId]?.name ?? dropId;
                            return (
                              <div
                                key={dropId}
                                title={label}
                                className="inline-flex items-center gap-1 bg-[#141824] border border-[#262d3f] rounded px-1.5 py-0.5 text-[10px] text-[#d4cfc4]"
                              >
                                {icon && <PixelCanvasIcon grid={icon} size={14} />}
                                <span>{label}</span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </>
                  ) : (
                    <p className="text-xs text-[#7c8296] italic">
                      Defeat this creature in the wild or during night sieges to record its behavior, weaknesses, and spoils.
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {WILDLIFE_ORDER.map((kind) => {
              const def = WILDLIFE_BESTIARY_DEFS[kind];
              const entry = wildlifeBestiary[kind];
              const tracked = entry?.kills ?? 0;
              const sprite = NAMED_SPRITES[kind] || NAMED_SPRITES.deer;
              const tempColor =
                def.temperament === 'Predator'
                  ? 'text-red-400'
                  : def.temperament === 'Territorial'
                    ? 'text-amber-300'
                    : def.temperament === 'Skittish'
                      ? 'text-sky-300'
                      : 'text-emerald-300';

              return (
                <div
                  key={kind}
                  className="rounded-lg border bg-[#0b0d12] border-[#293042] p-3.5 space-y-2"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-14 h-14 rounded-lg bg-[#141824] border border-[#2d3548] flex items-center justify-center shrink-0">
                      <PixelCanvasIcon grid={sprite} size={42} />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-[#f5efe4]">{def.name}</div>
                      <div className="text-[11px] font-mono-tabular flex items-center gap-1.5 mt-0.5">
                        <span className={tempColor}>{def.temperament}</span>
                        <span aria-hidden="true" className="text-[#4a5166]">·</span>
                        <span className="text-[#9fa4b5]">{def.habitat}</span>
                      </div>
                      <div className="text-[10px] text-[#7c8296] font-mono-tabular mt-0.5">
                        {tracked > 0 ? `Hunted: ${tracked} · First logged Day ${entry?.firstSeenDay ?? 1}` : 'Not yet hunted'}
                      </div>
                    </div>
                  </div>
                  <p className="text-xs text-[#c9c4b9] leading-relaxed">{def.lore}</p>
                  <div className="bg-[#121620] border border-[#222838] rounded p-2 text-[11px] text-[#9fa4b5]">
                    <span className="text-[#e5e1d8] font-semibold">Ecology:</span> {def.behavior}
                  </div>
                  <div className="flex items-center gap-2 pt-0.5 flex-wrap">
                    <span className="text-[11px] text-[#8d93a6]">Harvests:</span>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {def.drops.map((dropId) => {
                        const icon = ITEM_SPRITES[dropId];
                        const label = ITEM_CATALOG[dropId]?.name ?? dropId;
                        return (
                          <div
                            key={dropId}
                            className="inline-flex items-center gap-1 bg-[#141824] border border-[#262d3f] rounded px-1.5 py-0.5 text-[10px] text-[#d4cfc4]"
                          >
                            {icon && <PixelCanvasIcon grid={icon} size={14} />}
                            <span>{label}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

