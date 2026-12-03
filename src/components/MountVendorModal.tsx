import { X, MessageSquare, MapPin, Lock } from 'lucide-react';
import { CharacterSave, MountId, WorldMount, WorldNPC } from '../types/game';
import { FACTION_META, getFactionDiscount, getFactionStanding, MOUNTS } from '../engine/catalog';
import { getMountAccessGate } from '../engine/economy';
import { NAMED_SPRITES } from '../engine/pixelArt';
import { PaperDollPortrait, PixelCanvasIcon } from './PixelCanvasIcon';
import { CoinAmount } from './CoinAmount';
import { formatCurrency } from '../engine/currency';
import { TILE_SIZE } from '../engine/worldGen';

interface MountVendorModalProps {
  vendor: WorldNPC;
  character: CharacterSave;
  worldMounts: WorldMount[];
  playerX: number;
  playerY: number;
  onBuyMount: (mountId: Exclude<MountId, 'none'>) => boolean;
  onOpenAiDialogue: () => void;
  onClose: () => void;
}

const MOUNT_STOCK: { id: Exclude<MountId, 'none'>; desc: string }[] = [
  {
    id: 'ashwood_steed',
    desc: 'Sure-footed frontier gelding bred for long patrols along mist-choked roads.',
  },
  {
    id: 'warhorse',
    desc: 'Barded destrier clad in riveted iron plates. Absorbs blows when charging the horde.',
  },
  {
    id: 'shadow_worg',
    desc: 'Tamed Gloomwood dire-worg. Swift over marsh and stone with keen night instincts.',
  },
];

export function MountVendorModal({
  vendor,
  character,
  worldMounts,
  playerX,
  playerY,
  onBuyMount,
  onOpenAiDialogue,
  onClose,
}: MountVendorModalProps) {
  const ownedMounts = worldMounts.filter((m) => m.ownerId === character.id);
  const factionMeta = FACTION_META[vendor.factionId] ?? FACTION_META.guild;
  const rep = character.factions[vendor.factionId] ?? 0;
  const standing = getFactionStanding(rep);
  const discount = getFactionDiscount(rep);

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
      <div className="bg-[#12151e] border border-[#2f3647] rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-[#252b3a] pb-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-lg bg-[#090b10] border border-[#32384a] flex items-center justify-center">
              <PaperDollPortrait
                id={vendor.id}
                name={vendor.name}
                spriteKey={vendor.spriteKey}
                occupation={vendor.occupation}
                race={vendor.race}
                guardKind={vendor.guardKind}
                isElder={vendor.isElder}
                size={40}
              />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold text-[#f5efe4]">{vendor.name}</h2>
              <p className="text-xs text-[#9fa4b5] flex flex-wrap items-center gap-1.5">
                {vendor.race && (
                  <>
                    <span className="capitalize text-[#d4cfc4] font-medium">{vendor.race}</span>
                    <span aria-hidden="true">·</span>
                  </>
                )}
                <span>{vendor.roleTitle}</span>
                <span aria-hidden="true">·</span>
                <span className={discount.hostile ? 'text-red-400 font-medium' : 'text-emerald-300 font-medium'}>
                  {factionMeta.shortName}: {standing} ({rep})
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  Treasury: <CoinAmount copper={character.gold} />
                </span>
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenAiDialogue}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#1b202e] hover:bg-[#262d40] border border-[#323a50] text-xs font-medium text-[#e5e1d8] cursor-pointer"
            >
              <MessageSquare className="w-3.5 h-3.5 text-amber-400" />
              Converse
            </button>
            <button type="button" onClick={onClose} className="p-1.5 rounded hover:bg-[#1e2330] text-[#b8b3a8] cursor-pointer">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <p className="text-xs text-[#b8b3a8] leading-relaxed bg-[#0b0d12] border border-[#242a3a] rounded-lg p-3">
          {discount.hostile ? (
            <span className="text-red-300">
              Your standing with {factionMeta.name} is Unfriendly. Converse and offer tribute or aid before purchasing mounts from these stables.
            </span>
          ) : (
            <>
              &ldquo;Every steed here is flesh and bone, traveler. When you buy a mount, it stays stabled in the world beside you—walk up and press <span className="text-amber-300 font-semibold">V</span> or <span className="text-amber-300 font-semibold">E</span> to ride, and remember you cannot hide in stealth while mounted.&rdquo;
            </>
          )}
        </p>

        {/* Mount Stock for Sale */}
        <div className="space-y-2.5">
          {MOUNT_STOCK.map((item) => {
            const def = MOUNTS[item.id];
            const accessLock = getMountAccessGate(item.id, character);
            const finalCost = discount.hostile ? def.costGold : Math.round(def.costGold * discount.mult);
            const canAfford = !discount.hostile && !accessLock && character.gold >= finalCost;
            return (
              <div
                key={item.id}
                className="bg-[#0b0d12] border border-[#252b3b] rounded-lg p-3.5 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-12 h-12 rounded bg-[#141824] border border-[#2c3347] flex items-center justify-center shrink-0">
                    <PixelCanvasIcon grid={NAMED_SPRITES[def.spriteKey] || NAMED_SPRITES.ashwood_steed} size={36} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-[#f5efe4] flex flex-wrap items-center gap-2">
                      <span>{def.name}</span>
                      {accessLock && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-medium text-amber-300 bg-amber-950/50 border border-amber-700/50 px-1.5 py-0.5 rounded">
                          <Lock className="w-3 h-3" />
                          {accessLock}
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] font-mono-tabular text-amber-300 mt-0.5">
                      +{def.speedBonus} Speed · +{def.armorBonus} Rider Def · No Stealth While Mounted
                    </div>
                    <p className="text-xs text-[#9fa4b5] mt-1">{item.desc}</p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={!canAfford}
                  onClick={() => onBuyMount(item.id)}
                  className={`px-4 py-2 rounded-lg text-xs font-semibold shrink-0 ${
                    canAfford
                      ? 'bg-amber-500 hover:bg-amber-400 text-[#0d0f14] cursor-pointer'
                      : 'bg-[#1a1e29] text-[#5c6378] cursor-not-allowed'
                  }`}
                >
                  {discount.hostile ? 'Refused' : accessLock ? 'Locked' : `Buy (${formatCurrency(finalCost)})`}
                </button>
              </div>
            );
          })}
        </div>

        {/* Currently Owned Mount Entities in World */}
        <div className="bg-[#0b0d12] border border-[#252b3b] rounded-lg p-3 space-y-2">
          <div className="text-xs font-semibold text-[#f5efe4] flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-amber-400" />
            <span>Your World Mounts</span>
          </div>
          {character.activeMount !== 'none' && (
            <div className="text-xs text-emerald-300 font-mono-tabular">
              Currently Riding: {MOUNTS[character.activeMount]?.name}
            </div>
          )}
          {ownedMounts.length === 0 && character.activeMount === 'none' ? (
            <div className="text-xs text-[#8d93a6]">No mounts stationed in the world yet.</div>
          ) : (
            <div className="space-y-1">
              {ownedMounts.map((m) => {
                const distM = Math.round(Math.hypot(m.x - playerX, m.y - playerY) / TILE_SIZE);
                return (
                  <div key={m.id} className="flex items-center justify-between text-xs font-mono-tabular text-[#d4cfc4]">
                    <span>{m.name}</span>
                    <span className="text-[#9fa4b5]">{distM}m away · HP {m.hp}/{m.maxHp}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
