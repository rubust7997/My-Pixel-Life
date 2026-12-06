import { X, MessageSquare, MapPin, Lock } from 'lucide-react';
import { CharacterSave, MountId, WorldMount, WorldNPC } from '../types/game';
import { FACTION_META, getFactionDiscount, getFactionStanding, MOUNTS } from '../engine/catalog';
import { getMountAccessGate } from '../engine/economy';
import { NAMED_SPRITES } from '../engine/pixelArt';
import { PaperDollPortrait, PixelCanvasIcon } from './PixelCanvasIcon';
import { CoinAmount } from './CoinAmount';
import { formatCurrency } from '../engine/currency';
import { TILE_SIZE } from '../engine/worldGen';
import { PixelCornerRivets } from './MedievalChrome';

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
    <div className="fixed inset-0 z-50 bg-black/82 flex items-center justify-center p-4">
      <div className="rpg-panel relative max-w-2xl w-full max-h-[90vh] overflow-y-auto p-5 space-y-4">
        <PixelCornerRivets size={8} />
        <div className="flex items-center justify-between border-b border-[#4a3925] pb-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="rpg-slot w-12 h-12 flex items-center justify-center shrink-0">
              <PaperDollPortrait
                id={vendor.id}
                name={vendor.name}
                spriteKey={vendor.spriteKey}
                occupation={vendor.occupation}
                race={vendor.race}
                gender={vendor.gender}
                guardKind={vendor.guardKind}
                isElder={vendor.isElder}
                size={40}
              />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-xl font-bold text-[#f6ecd7] truncate">{vendor.name}</h2>
              <p className="text-xs text-[#bfa989] flex flex-wrap items-center gap-1.5">
                {vendor.race && (
                  <>
                    <span className="capitalize text-[#efe5d1] font-medium">{vendor.race}</span>
                    <span aria-hidden="true">·</span>
                  </>
                )}
                <span>{vendor.roleTitle}</span>
                <span aria-hidden="true">·</span>
                <span className={discount.hostile ? 'text-[#ea867e] font-medium' : 'text-[#86d496] font-medium'}>
                  {factionMeta.shortName}: {standing} ({rep})
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  Treasury: <CoinAmount copper={character.gold} />
                </span>
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenAiDialogue}
              className="rpg-btn inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#efe5d1] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <MessageSquare className="w-3.5 h-3.5 text-[#f0cf7b]" />
              Converse
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rpg-btn p-1.5 text-[#d6cab3] cursor-pointer shrink-0"
              aria-label="Close stables"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <p className="rpg-inset text-xs text-[#d6c8b0] leading-relaxed p-3">
          {discount.hostile ? (
            <span className="text-[#ea867e]">
              Your standing with {factionMeta.name} is Unfriendly. Converse and offer tribute or aid before purchasing mounts from these stables.
            </span>
          ) : (
            <>
              &ldquo;Every steed here is flesh and bone, traveler. When you buy a mount, it stays stabled in the world beside you—walk up and press <span className="text-[#f0cf7b] font-semibold">V</span> or <span className="text-[#f0cf7b] font-semibold">E</span> to ride, and remember you cannot hide in stealth while mounted.&rdquo;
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
                className="bg-[#17120e] border border-[#4a3925] p-3.5 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="rpg-slot w-12 h-12 flex items-center justify-center shrink-0">
                    <PixelCanvasIcon grid={NAMED_SPRITES[def.spriteKey] || NAMED_SPRITES.ashwood_steed} size={36} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-[#f6ecd7] flex flex-wrap items-center gap-2">
                      <span>{def.name}</span>
                      {accessLock && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-medium text-[#f0cf7b] bg-[#2a1f12] border border-[#7a5b2d] px-1.5 py-0.5">
                          <Lock className="w-3 h-3" />
                          {accessLock}
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] font-mono-tabular text-[#f0cf7b] mt-0.5">
                      +{def.speedBonus} Speed · +{def.armorBonus} Rider Def · No Stealth While Mounted
                    </div>
                    <p className="text-xs text-[#bfa989] mt-1">{item.desc}</p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={!canAfford}
                  onClick={() => onBuyMount(item.id)}
                  className="rpg-btn-gold px-4 py-2 text-xs whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
                >
                  {discount.hostile ? 'Refused' : accessLock ? 'Locked' : `Buy (${formatCurrency(finalCost)})`}
                </button>
              </div>
            );
          })}
        </div>

        {/* Currently Owned Mount Entities in World */}
        <div className="rpg-inset p-3 space-y-2">
          <div className="text-xs font-semibold text-[#f6ecd7] flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-[#f0cf7b]" />
            <span>Your World Mounts</span>
          </div>
          {character.activeMount !== 'none' && (
            <div className="text-xs text-[#86d496] font-mono-tabular">
              Currently Riding: {MOUNTS[character.activeMount]?.name}
            </div>
          )}
          {ownedMounts.length === 0 && character.activeMount === 'none' ? (
            <div className="text-xs text-[#9e8969]">No mounts stationed in the world yet.</div>
          ) : (
            <div className="space-y-1">
              {ownedMounts.map((m) => {
                const distM = Math.round(Math.hypot(m.x - playerX, m.y - playerY) / TILE_SIZE);
                return (
                  <div key={m.id} className="flex items-center justify-between text-xs font-mono-tabular text-[#efe5d1]">
                    <span>{m.name}</span>
                    <span className="text-[#bfa989]">{distM}m away · HP {m.hp}/{m.maxHp}</span>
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
