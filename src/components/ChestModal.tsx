import { useState } from 'react';
import { Package, Coins, ArrowRight, ArrowLeft, X, ArchiveRestore } from 'lucide-react';
import { CharacterSave, ShieldDef, WeaponDef } from '../types/game';
import { BACKPACK_DEFS, getBackpackInventoryUsage, isWeaponEquipped, ITEM_CATALOG } from '../engine/catalog';
import { ITEM_SPRITES } from '../engine/pixelArt';
import { CoinAmount } from './CoinAmount';
import { PixelCanvasIcon } from './PixelCanvasIcon';
import { PixelCornerRivets, PixelHudIcon } from './MedievalChrome';

export interface ChestSessionData {
  key: string;
  title: string;
  containerNoun: string;
  storageHeading: string;
  emptyText: string;
  supportsGearStorage: boolean;
  supportsCoins: boolean;
  ownerLabel: string;
  isOwned: boolean;
  isPlayerChest: boolean;
  isDungeon: boolean;
  goldCopper: number;
  items: Array<{
    id: string;
    name: string;
    count: number;
    freshness?: number;
    weight: number;
    category: string;
  }>;
  weapons: WeaponDef[];
  shields: ShieldDef[];
}

interface ChestModalProps {
  session: ChestSessionData;
  character: CharacterSave;
  onTakeItem: (itemId: string, count: number) => { ok: boolean; moved: number; message: string };
  onStoreItem: (itemId: string, count: number) => { ok: boolean; moved: number; message: string };
  onTakeAll: () => { ok: boolean; itemsMoved: number; copperMoved: number; message: string };
  onTransferCoin: (direction: 'take' | 'store', copperAmount: number) => { ok: boolean; moved: number; message: string };
  onTakeGear?: (kind: 'weapon' | 'shield', id: string) => { ok: boolean; message: string };
  onStoreGear?: (kind: 'weapon' | 'shield', id: string) => { ok: boolean; message: string };
  onClose: () => void;
}

export function ChestModal({
  session,
  character,
  onTakeItem,
  onStoreItem,
  onTakeAll,
  onTransferCoin,
  onTakeGear,
  onStoreGear,
  onClose,
}: ChestModalProps) {
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const packDef = BACKPACK_DEFS[character.equippedBackpackId ?? 'satchel'] ?? BACKPACK_DEFS.satchel;
  const packUsage = getBackpackInventoryUsage(character);

  const packItems = character.inventory.filter((i) => i.count > 0);
  const storedWeapons = session.weapons ?? [];
  const storedShields = session.shields ?? [];
  const storedGearCount = storedWeapons.length + storedShields.length;
  const unequippedWeapons = session.supportsGearStorage
    ? character.weapons.filter((w) => !isWeaponEquipped(character, w.id))
    : [];
  const unequippedShields = session.supportsGearStorage
    ? character.shields.filter((s) => character.equippedShieldId !== s.id)
    : [];
  const packHasAnything = packItems.length > 0 || unequippedWeapons.length > 0 || unequippedShields.length > 0;
  const chestHasStackablesOrCoin = session.items.length > 0 || session.goldCopper > 0;
  const chestIsEmpty = session.items.length === 0 && storedGearCount === 0;
  const showCoinBar = session.supportsCoins || session.goldCopper > 0;
  const nounLower = session.containerNoun.toLowerCase();
  const moveSummary = session.supportsGearStorage
    ? session.supportsCoins
      ? 'items, gear, and coin'
      : 'items and gear'
    : session.supportsCoins
      ? 'items and coin'
      : 'items';

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
      <div className="rpg-panel max-w-5xl w-full max-h-[88vh] flex flex-col overflow-hidden">
        <PixelCornerRivets size={14} tone="gold" />
        {/* Header */}
        <div className="rpg-header-band flex items-center justify-between px-5 py-3.5 shrink-0 gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rpg-slot flex items-center justify-center shrink-0">
              <PixelHudIcon name="chest" size={24} />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-lg font-bold text-[#f5e7c6] truncate">{session.title}</h2>
              <p className="text-xs text-[#bfa989] truncate">
                {session.ownerLabel} · Move {moveSummary} freely between {nounLower} and pack.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={!chestHasStackablesOrCoin}
              onClick={() => {
                const res = onTakeAll();
                setMsg({ ok: res.ok, text: res.message });
              }}
              className="rpg-btn-gold px-3.5 py-1.5 text-xs whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer"
            >
              <ArchiveRestore className="w-3.5 h-3.5" />
              Take All
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rpg-btn w-9 h-9 flex items-center justify-center text-[#f0d394] cursor-pointer shrink-0"
              aria-label={`Close ${nounLower}`}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Coin Transfer Bar */}
        {showCoinBar && (
          <div className="px-5 py-2.5 rpg-tex-stone border-b border-[#4a3925] grid grid-cols-1 md:grid-cols-2 gap-3 shrink-0">
            <div className="rpg-inset flex items-center justify-between gap-2 px-3 py-2">
              <div className="flex items-center gap-2 min-w-0">
                <Coins className="w-4 h-4 text-amber-400 shrink-0" />
                <span className="text-xs text-[#9fa4b5] shrink-0">Stored Coin:</span>
                <CoinAmount copper={session.goldCopper} className="text-xs" />
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  disabled={session.goldCopper <= 0}
                  onClick={() => {
                    const res = onTransferCoin('take', 100);
                    setMsg({ ok: res.ok, text: res.message });
                  }}
                  className="px-2 py-1 rounded bg-[#1a2030] hover:bg-[#252e45] disabled:opacity-40 border border-[#2f3850] text-[11px] font-mono-tabular text-[#e5e1d8] whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
                >
                  Withdraw 1s
                </button>
                <button
                  type="button"
                  disabled={session.goldCopper <= 0}
                  onClick={() => {
                    const res = onTransferCoin('take', session.goldCopper);
                    setMsg({ ok: res.ok, text: res.message });
                  }}
                  className="px-2 py-1 rounded bg-[#1a2030] hover:bg-[#252e45] disabled:opacity-40 border border-[#2f3850] text-[11px] font-mono-tabular text-amber-300 whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
                >
                  All
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 bg-[#121621] border border-[#252c3d] rounded-lg px-3 py-2">
              <div className="flex items-center gap-2 min-w-0">
                <Coins className="w-4 h-4 text-amber-400 shrink-0" />
                <span className="text-xs text-[#9fa4b5] shrink-0">Your Purse:</span>
                <CoinAmount copper={character.gold} className="text-xs" />
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  disabled={!session.supportsCoins || character.gold < 100}
                  onClick={() => {
                    const res = onTransferCoin('store', 100);
                    setMsg({ ok: res.ok, text: res.message });
                  }}
                  className="px-2 py-1 rounded bg-[#1a2030] hover:bg-[#252e45] disabled:opacity-40 border border-[#2f3850] text-[11px] font-mono-tabular text-[#e5e1d8] whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
                >
                  Deposit 1s
                </button>
                <button
                  type="button"
                  disabled={!session.supportsCoins || character.gold < 10000}
                  onClick={() => {
                    const res = onTransferCoin('store', 10000);
                    setMsg({ ok: res.ok, text: res.message });
                  }}
                  className="px-2 py-1 rounded bg-[#1a2030] hover:bg-[#252e45] disabled:opacity-40 border border-[#2f3850] text-[11px] font-mono-tabular text-[#e5e1d8] whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
                >
                  Deposit 1g
                </button>
              </div>
            </div>
          </div>
        )}

        {msg && (
          <div
            className={`mx-5 mt-3 text-xs px-3 py-2 rounded border shrink-0 ${
              msg.ok
                ? 'text-emerald-300 bg-emerald-950/40 border-emerald-800/50'
                : 'text-amber-300 bg-amber-950/40 border-amber-800/50'
            }`}
          >
            {msg.text}
          </div>
        )}

        {/* Two-Pane Inventory Body */}
        <div className="grid grid-cols-1 md:grid-cols-12 flex-1 min-h-0 overflow-hidden">
          {/* Left Pane: Container Contents */}
          <div className="md:col-span-6 border-b md:border-b-0 md:border-r border-[#4a3925] overflow-y-auto p-4 space-y-2 max-h-[40vh] md:max-h-none bg-[#120e0b]">
            <div className="flex items-center justify-between text-[11px] text-[#8d93a6] px-1 pb-1 font-mono-tabular">
              <span className="font-semibold text-[#d4cfc4]">{session.storageHeading}</span>
              <span>
                {session.items.length} stack(s)
                {storedGearCount > 0 ? ` · ${storedGearCount} gear` : ''}
              </span>
            </div>

            {chestIsEmpty ? (
              <div className="text-xs text-[#8d93a6] bg-[#0b0d12] border border-[#222736] rounded-lg p-6 text-center">
                {session.emptyText}
              </div>
            ) : (
              <>
                {storedWeapons.map((w) => (
                  <div
                    key={`w_${w.id}`}
                    className="bg-[#0b0d12] border border-[#2a3145] rounded-lg px-3 py-2 flex items-center justify-between gap-2.5"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded bg-[#141824] border border-[#282f42] flex items-center justify-center shrink-0">
                        <PixelCanvasIcon grid={w.sprite} size={24} />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[#f5efe4] truncate">
                          {w.name}
                          {(w.temperLevel ?? 0) > 0 && (
                            <span className="text-amber-300 font-mono-tabular"> +{w.temperLevel}</span>
                          )}
                        </div>
                        <div className="text-[11px] font-mono-tabular text-[#8d93a6] truncate">
                          {w.damage} DMG · {w.speed.toFixed(1)} Spd · {w.kind}
                        </div>
                      </div>
                    </div>
                    {onTakeGear && (
                      <button
                        type="button"
                        onClick={() => {
                          const res = onTakeGear('weapon', w.id);
                          setMsg({ ok: res.ok, text: res.message });
                        }}
                        className="px-2 py-1 rounded bg-[#182030] hover:bg-amber-500 hover:text-[#0d0f14] border border-[#2f3952] text-[11px] font-semibold text-[#e5e1d8] flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                      >
                        Take <ArrowRight className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                ))}

                {storedShields.map((s) => (
                  <div
                    key={`s_${s.id}`}
                    className="bg-[#0b0d12] border border-[#2a3145] rounded-lg px-3 py-2 flex items-center justify-between gap-2.5"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded bg-[#141824] border border-[#282f42] flex items-center justify-center shrink-0">
                        <PixelCanvasIcon grid={s.sprite} size={24} />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[#f5efe4] truncate">
                          {s.name}
                          {(s.temperLevel ?? 0) > 0 && (
                            <span className="text-amber-300 font-mono-tabular"> +{s.temperLevel}</span>
                          )}
                        </div>
                        <div className="text-[11px] font-mono-tabular text-[#8d93a6] truncate">
                          {Math.round(s.blockMitigation * 100)}% Block · +{s.armorBonus} Def
                        </div>
                      </div>
                    </div>
                    {onTakeGear && (
                      <button
                        type="button"
                        onClick={() => {
                          const res = onTakeGear('shield', s.id);
                          setMsg({ ok: res.ok, text: res.message });
                        }}
                        className="px-2 py-1 rounded bg-[#182030] hover:bg-amber-500 hover:text-[#0d0f14] border border-[#2f3952] text-[11px] font-semibold text-[#e5e1d8] flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                      >
                        Take <ArrowRight className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                ))}

                {session.items.map((item) => {
                  const sprite = ITEM_SPRITES[item.id];
                  return (
                    <div
                      key={item.id}
                      className="bg-[#0b0d12] border border-[#222736] rounded-lg px-3 py-2 flex items-center justify-between gap-2.5"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-8 h-8 rounded bg-[#141824] border border-[#282f42] flex items-center justify-center shrink-0">
                          {sprite && <PixelCanvasIcon grid={sprite} size={24} />}
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-[#f5efe4] truncate">
                            {item.name}{' '}
                            <span className="text-amber-300 font-mono-tabular">x{item.count}</span>
                          </div>
                          <div className="text-[11px] font-mono-tabular text-[#8d93a6] truncate">
                            {item.weight} wt
                            {item.freshness !== undefined ? ` · ${Math.round(item.freshness)}% fresh` : ''}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            const res = onTakeItem(item.id, 1);
                            setMsg({ ok: res.ok, text: res.message });
                          }}
                          className="px-2 py-1 rounded bg-[#182030] hover:bg-amber-500 hover:text-[#0d0f14] border border-[#2f3952] text-[11px] font-semibold text-[#e5e1d8] flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                        >
                          Take <ArrowRight className="w-3 h-3" />
                        </button>
                        {item.count >= 5 && (
                          <button
                            type="button"
                            onClick={() => {
                              const res = onTakeItem(item.id, 5);
                              setMsg({ ok: res.ok, text: res.message });
                            }}
                            className="px-2 py-1 rounded bg-[#141926] hover:bg-[#232c42] border border-[#2a3347] text-[11px] font-mono-tabular text-[#d4cfc4] whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            5
                          </button>
                        )}
                        {item.count > 1 && (
                          <button
                            type="button"
                            onClick={() => {
                              const res = onTakeItem(item.id, item.count);
                              setMsg({ ok: res.ok, text: res.message });
                            }}
                            className="px-2 py-1 rounded bg-[#141926] hover:bg-[#232c42] border border-[#2a3347] text-[11px] font-mono-tabular text-amber-300 whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            All
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </>
            )}
          </div>

          {/* Right Pane: Player Backpack */}
          <div className="md:col-span-6 overflow-y-auto p-4 space-y-2 bg-[#16110e]">
            <div className="flex items-center justify-between text-[11px] text-[#8d93a6] px-1 pb-1 font-mono-tabular">
              <span className="font-semibold text-[#d4cfc4]">Your Backpack ({packDef.name})</span>
              <span>
                {packUsage.usedCells}/{packUsage.totalCells} cells
              </span>
            </div>

            {!packHasAnything ? (
              <div className="text-xs text-[#8d93a6] bg-[#121621] border border-[#222736] rounded-lg p-6 text-center">
                {session.supportsGearStorage
                  ? 'Your backpack has no unequipped gear or items to store.'
                  : 'Your backpack has no stackable items to store.'}
              </div>
            ) : (
              <>
                {session.supportsGearStorage && onStoreGear && (unequippedWeapons.length > 0 || unequippedShields.length > 0) && (
                  <>
                    <div className="text-[11px] font-mono-tabular text-[#8d93a6] px-1 pt-0.5">
                      Unequipped Weapons &amp; Shields
                    </div>
                    {unequippedWeapons.map((w) => (
                      <div
                        key={`pw_${w.id}`}
                        className="bg-[#121621] border border-[#2c344a] rounded-lg px-3 py-2 flex items-center justify-between gap-2.5"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-8 h-8 rounded bg-[#181d2b] border border-[#2c3448] flex items-center justify-center shrink-0">
                            <PixelCanvasIcon grid={w.sprite} size={24} />
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-[#f5efe4] truncate">
                              {w.name}
                              {(w.temperLevel ?? 0) > 0 && (
                                <span className="text-amber-300 font-mono-tabular"> +{w.temperLevel}</span>
                              )}
                            </div>
                            <div className="text-[11px] font-mono-tabular text-[#8d93a6] truncate">
                              {w.damage} DMG · {w.speed.toFixed(1)} Spd · {w.kind}
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const res = onStoreGear('weapon', w.id);
                            setMsg({ ok: res.ok, text: res.message });
                          }}
                          className="px-2 py-1 rounded bg-[#182030] hover:bg-emerald-500 hover:text-[#0d0f14] border border-[#2f3952] text-[11px] font-semibold text-[#e5e1d8] flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                        >
                          <ArrowLeft className="w-3 h-3" /> Store
                        </button>
                      </div>
                    ))}
                    {unequippedShields.map((s) => (
                      <div
                        key={`ps_${s.id}`}
                        className="bg-[#121621] border border-[#2c344a] rounded-lg px-3 py-2 flex items-center justify-between gap-2.5"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-8 h-8 rounded bg-[#181d2b] border border-[#2c3448] flex items-center justify-center shrink-0">
                            <PixelCanvasIcon grid={s.sprite} size={24} />
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-[#f5efe4] truncate">
                              {s.name}
                              {(s.temperLevel ?? 0) > 0 && (
                                <span className="text-amber-300 font-mono-tabular"> +{s.temperLevel}</span>
                              )}
                            </div>
                            <div className="text-[11px] font-mono-tabular text-[#8d93a6] truncate">
                              {Math.round(s.blockMitigation * 100)}% Block · +{s.armorBonus} Def
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const res = onStoreGear('shield', s.id);
                            setMsg({ ok: res.ok, text: res.message });
                          }}
                          className="px-2 py-1 rounded bg-[#182030] hover:bg-emerald-500 hover:text-[#0d0f14] border border-[#2f3952] text-[11px] font-semibold text-[#e5e1d8] flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                        >
                          <ArrowLeft className="w-3 h-3" /> Store
                        </button>
                      </div>
                    ))}
                  </>
                )}

                {packItems.map((item) => {
                  const def = ITEM_CATALOG[item.id];
                  const sprite = ITEM_SPRITES[item.id];
                  const perish = def?.perishDays ? Math.round(item.freshness ?? 100) : null;
                  return (
                    <div
                      key={item.id}
                      className="bg-[#121621] border border-[#252c3d] rounded-lg px-3 py-2 flex items-center justify-between gap-2.5"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-8 h-8 rounded bg-[#181d2b] border border-[#2c3448] flex items-center justify-center shrink-0">
                          {sprite && <PixelCanvasIcon grid={sprite} size={24} />}
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-[#f5efe4] truncate">
                            {item.name}{' '}
                            <span className="text-amber-300 font-mono-tabular">x{item.count}</span>
                          </div>
                          <div className="text-[11px] font-mono-tabular text-[#8d93a6] truncate">
                            {item.weight} wt{perish !== null ? ` · ${perish}% fresh` : ''}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            const res = onStoreItem(item.id, 1);
                            setMsg({ ok: res.ok, text: res.message });
                          }}
                          className="px-2 py-1 rounded bg-[#182030] hover:bg-emerald-500 hover:text-[#0d0f14] border border-[#2f3952] text-[11px] font-semibold text-[#e5e1d8] flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                        >
                          <ArrowLeft className="w-3 h-3" /> Store
                        </button>
                        {item.count >= 5 && (
                          <button
                            type="button"
                            onClick={() => {
                              const res = onStoreItem(item.id, 5);
                              setMsg({ ok: res.ok, text: res.message });
                            }}
                            className="px-2 py-1 rounded bg-[#141926] hover:bg-[#232c42] border border-[#2a3347] text-[11px] font-mono-tabular text-[#d4cfc4] whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            5
                          </button>
                        )}
                        {item.count > 1 && (
                          <button
                            type="button"
                            onClick={() => {
                              const res = onStoreItem(item.id, item.count);
                              setMsg({ ok: res.ok, text: res.message });
                            }}
                            className="px-2 py-1 rounded bg-[#141926] hover:bg-[#232c42] border border-[#2a3347] text-[11px] font-mono-tabular text-emerald-300 whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            All
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
