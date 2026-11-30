import { useState } from 'react';
import { X, Send, Sparkles, UserPlus, Coins, ScrollText, Shield, ShoppingBag, Backpack } from 'lucide-react';
import { BackpackId, CharacterSave, DMDialogueResponse, FactionId, Quest, WorldNPC } from '../types/game';
import {
  BACKPACK_DEFS,
  canFitItemInPack,
  FACTION_META,
  getFactionDiscount,
  getFactionStanding,
  ITEM_CATALOG,
} from '../engine/catalog';
import { ITEM_SPRITES, NAMED_SPRITES } from '../engine/pixelArt';
import { generateDialogue, getProfessionTradeCatalog } from '../engine/offlineDM';
import { PixelCanvasIcon } from './PixelCanvasIcon';

interface DialogueModalProps {
  npc: WorldNPC;
  character: CharacterSave;
  factionRep: number;
  playerName: string;
  playerLevel: number;
  playerGold: number;
  worldContext: {
    day: number;
    phase: string;
    weather: string;
    biome: string;
    structures: number;
    colonists: number;
    kills: number;
  };
  onAcceptQuest: (quest: Quest) => void;
  onExecuteTrade: (itemId: string, count: number, costGold: number) => boolean;
  onBuyBackpack: (backpackId: BackpackId, costGold: number) => boolean;
  onDonateFaction?: (factionId: FactionId, goldCost: number, repGain: number) => boolean;
  onRecruit: (npcId: string) => void;
  onClose: () => void;
}

interface ChatTurn {
  speaker: string;
  text: string;
  mood?: string;
}

export function DialogueModal({
  npc,
  character,
  factionRep,
  playerName,
  playerLevel,
  playerGold,
  worldContext,
  onAcceptQuest,
  onExecuteTrade,
  onBuyBackpack,
  onDonateFaction,
  onRecruit,
  onClose,
}: DialogueModalProps) {
  const factionMeta = FACTION_META[npc.factionId] ?? FACTION_META.hearthwardens;
  const standing = getFactionStanding(factionRep);
  const discount = getFactionDiscount(factionRep);
  const professionCatalog = npc.canTrade ? getProfessionTradeCatalog(npc) : [];
  const ownedPacks = character.ownedBackpacks ?? ['satchel'];

  const [turns, setTurns] = useState<ChatTurn[]>([
    {
      speaker: npc.name,
      text: discount.hostile
        ? `Keep your distance, outsider. Your standing with ${factionMeta.name} is poor—earn our trust or offer tribute before asking favors.`
        : npc.faction === 'patron'
          ? 'The ember flickers, child of another world. What burdens your spirit before the dark closes in?'
          : professionCatalog.length > 0
            ? `Well met under ${factionMeta.shortName} banners. My ${npc.occupation ?? 'trade'} wares are open to you, or we can speak of the frontier.`
            : 'Keep your lantern low. What brings you out past the palisades?',
      mood: discount.hostile ? 'Guarded' : 'Watchful',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [tradeFeedback, setTradeFeedback] = useState<string | null>(null);
  const [pendingQuest, setPendingQuest] = useState<DMDialogueResponse['questOffer']>(null);
  const [pendingTrade, setPendingTrade] = useState<DMDialogueResponse['tradeOffer']>(null);
  const [canJoinNow, setCanJoinNow] = useState(npc.canRecruit && !npc.recruited);

  const sendMessage = async (textToSend: string) => {
    if (!textToSend.trim() || loading) return;
    setErrorMsg(null);
    setTurns((prev) => [...prev, { speaker: playerName, text: textToSend }]);
    setInput('');
    setLoading(true);

    try {
      const dm = generateDialogue({
        npcName: npc.name,
        npcRole: npc.roleTitle,
        npcPersona: npc.persona,
        occupation: npc.occupation,
        faction: npc.faction,
        factionName: factionMeta.name,
        factionStanding: standing,
        factionRep,
        canTrade: npc.canTrade && !discount.hostile && professionCatalog.length > 0,
        canRecruit: npc.canRecruit && !npc.recruited && !discount.hostile,
        playerName,
        playerLevel,
        playerMessage: textToSend,
        worldContext,
      });
      setTurns((prev) => [...prev, { speaker: npc.name, text: dm.reply, mood: dm.mood }]);
      if (dm.questOffer) setPendingQuest(dm.questOffer);
      if (dm.tradeOffer && !discount.hostile) setPendingTrade(dm.tradeOffer);
      if (dm.willingToJoin && npc.canRecruit && !npc.recruited && !discount.hostile) {
        setCanJoinNow(true);
      }
    } catch {
      setErrorMsg('The Dungeon Master could not respond.');
    } finally {
      setLoading(false);
    }
  };

  const tradeCost = pendingTrade ? Math.max(1, Math.round(pendingTrade.costGold * discount.mult)) : 0;
  const pendingTradeFits = pendingTrade ? canFitItemInPack(character, pendingTrade.giveItemId) : true;

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
      <div className="bg-[#12151e] border border-[#2f3647] rounded-xl max-w-3xl w-full max-h-[92vh] overflow-y-auto p-5 space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#252b3a] pb-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-lg bg-[#090b10] border border-[#32384a] flex items-center justify-center">
              <PixelCanvasIcon grid={NAMED_SPRITES[npc.spriteKey] || NAMED_SPRITES.merchant} size={36} />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-[#f5efe4]">{npc.name}</h2>
              <p className="text-xs text-[#9fa4b5] flex flex-wrap items-center gap-1.5">
                <span>{npc.roleTitle}</span>
                <span aria-hidden="true">·</span>
                <span className={discount.hostile ? 'text-red-400 font-medium' : 'text-emerald-300 font-medium'}>
                  {factionMeta.name}: {standing} ({factionRep})
                </span>
                {discount.mult < 1 && (
                  <span className="text-amber-300 font-mono-tabular">({discount.label})</span>
                )}
                <span aria-hidden="true">·</span>
                <span className="text-amber-300 font-mono-tabular">{playerGold}g</span>
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded hover:bg-[#1e2330] text-[#b8b3a8] cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Conversation Log */}
        <div className="bg-[#0b0d12] border border-[#232838] rounded-lg p-3.5 max-h-48 overflow-y-auto space-y-2.5">
          {turns.map((t, i) => (
            <div key={i} className="space-y-0.5">
              <div className="flex items-center gap-2 text-xs">
                <span className={t.speaker === playerName ? 'font-semibold text-amber-300' : 'font-semibold text-[#f5efe4]'}>
                  {t.speaker}
                </span>
                {t.mood && <span className="text-[11px] text-[#7c8296]">· {t.mood}</span>}
              </div>
              <p className="text-sm text-[#d4cfc4] leading-relaxed">{t.text}</p>
            </div>
          ))}
          {loading && <div className="text-xs text-amber-300/80">Consulting the Dungeon Master...</div>}
        </div>

        {errorMsg && (
          <div className="p-3 rounded-lg bg-red-950/50 border border-red-800/60 text-xs text-red-200">
            {errorMsg}
          </div>
        )}

        {tradeFeedback && (
          <div className="p-2.5 rounded-lg bg-emerald-950/40 border border-emerald-800/50 text-xs text-emerald-200">
            {tradeFeedback}
          </div>
        )}

        {/* Dynamic Quest / Special Trade Offers */}
        {(pendingQuest || pendingTrade) && (
          <div className="flex flex-wrap gap-2">
            {pendingQuest && (
              <div className="w-full bg-[#161b26] border border-purple-500/40 rounded-lg p-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-purple-200 inline-flex items-center gap-1.5">
                    <ScrollText className="w-3.5 h-3.5" />
                    {pendingQuest.title}
                  </div>
                  <p className="text-xs text-[#b8b3a8] mt-0.5">{pendingQuest.description}</p>
                  <div className="text-[11px] font-mono-tabular text-amber-300 mt-1">
                    Reward: {pendingQuest.rewardGold}g · {pendingQuest.rewardXp} XP · +15 {factionMeta.shortName} Rep
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onAcceptQuest({
                      id: `q_dm_${Date.now().toString(36)}`,
                      giverName: npc.name,
                      title: pendingQuest.title,
                      description: pendingQuest.description,
                      objectiveType: pendingQuest.objectiveType,
                      targetKey: pendingQuest.targetKey,
                      targetCount: pendingQuest.targetCount,
                      progress: 0,
                      rewardGold: pendingQuest.rewardGold,
                      rewardXp: pendingQuest.rewardXp,
                      rewardRep: { faction: npc.factionId, amount: 15 },
                      completed: false,
                      claimed: false,
                    });
                    setPendingQuest(null);
                  }}
                  className="px-3 py-1.5 rounded bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold shrink-0 cursor-pointer"
                >
                  Accept Quest
                </button>
              </div>
            )}

            {pendingTrade && (
              <div className="w-full bg-[#161b26] border border-amber-500/40 rounded-lg p-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 text-xs text-[#e5e1d8]">
                  {ITEM_SPRITES[pendingTrade.giveItemId] && (
                    <PixelCanvasIcon grid={ITEM_SPRITES[pendingTrade.giveItemId]} size={24} />
                  )}
                  <div>
                    <span className="font-semibold text-amber-300">{pendingTrade.label}</span> —{' '}
                    {pendingTrade.giveCount}x {ITEM_CATALOG[pendingTrade.giveItemId]?.name ?? pendingTrade.giveItemId} for{' '}
                    <span className="font-mono-tabular font-semibold">{tradeCost}g</span>
                    {discount.mult < 1 && (
                      <span className="ml-1.5 text-[11px] text-emerald-300">(Faction Discount)</span>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={discount.hostile || playerGold < tradeCost || !pendingTradeFits}
                  onClick={() => {
                    if (onExecuteTrade(pendingTrade.giveItemId, pendingTrade.giveCount, tradeCost)) {
                      setTradeFeedback(`Purchased ${pendingTrade.giveCount}x ${pendingTrade.label} for ${tradeCost}g.`);
                      setPendingTrade(null);
                    }
                  }}
                  className="px-3 py-1.5 rounded bg-amber-500 hover:bg-amber-400 disabled:bg-[#232836] disabled:text-[#666d80] text-[#0d0f14] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed"
                >
                  <Coins className="w-3.5 h-3.5" />
                  {discount.hostile ? 'Refused' : !pendingTradeFits ? 'Pack Full' : `Buy (${tradeCost}g)`}
                </button>
              </div>
            )}
          </div>
        )}

        {/* Profession-Locked Shop Wares */}
        {npc.canTrade && professionCatalog.length > 0 && (
          <div className="bg-[#0b0d12] border border-[#252b3b] rounded-lg p-3 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#f5efe4]">
                <ShoppingBag className="w-4 h-4 text-amber-400" />
                <span className="capitalize">
                  {npc.occupation ?? npc.faction} Wares (Profession Stock Only)
                </span>
              </div>
              {discount.hostile && (
                <span className="text-[11px] text-red-400 font-semibold">Refused — Improve Standing</span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto pr-1">
              {professionCatalog.map((entry) => {
                const isPack = entry.kind === 'backpack' && entry.backpackId;
                const count = entry.defaultCount;
                const cost = Math.max(1, Math.round(entry.baseCost * count * (discount.hostile ? 1 : discount.mult)));
                const alreadyOwnedPack = isPack && entry.backpackId ? ownedPacks.includes(entry.backpackId) : false;
                const isEquippedPack = isPack && character.equippedBackpackId === entry.backpackId;
                const fitsPack = isPack ? true : canFitItemInPack(character, entry.id);
                const canAfford = playerGold >= cost;
                const disabled = discount.hostile || alreadyOwnedPack || !canAfford || !fitsPack;

                return (
                  <div
                    key={entry.id}
                    className="bg-[#121621] border border-[#272e40] rounded-lg px-2.5 py-2 flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {ITEM_SPRITES[entry.id] ? (
                        <PixelCanvasIcon grid={ITEM_SPRITES[entry.id]} size={24} />
                      ) : (
                        <Backpack className="w-5 h-5 text-amber-300 shrink-0" />
                      )}
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[#f5efe4] truncate">
                          {entry.label}{' '}
                          {!isPack && count > 1 && (
                            <span className="text-amber-300 font-mono-tabular">x{count}</span>
                          )}
                        </div>
                        <div className="text-[10px] text-[#8d93a6] truncate">
                          {entry.summary ?? (isPack && entry.backpackId ? BACKPACK_DEFS[entry.backpackId].description : '')}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => {
                        if (isPack && entry.backpackId) {
                          if (onBuyBackpack(entry.backpackId, cost)) {
                            setTradeFeedback(`Purchased & equipped ${entry.label} for ${cost}g!`);
                          }
                        } else if (onExecuteTrade(entry.id, count, cost)) {
                          setTradeFeedback(`Purchased ${count}x ${entry.label} for ${cost}g.`);
                        }
                      }}
                      className={`px-2.5 py-1 rounded text-[11px] font-semibold font-mono-tabular shrink-0 cursor-pointer ${
                        isEquippedPack
                          ? 'bg-emerald-950/60 text-emerald-300 border border-emerald-700/50 cursor-default'
                          : alreadyOwnedPack
                            ? 'bg-[#1a1e29] text-[#7c8296] cursor-default'
                            : disabled
                              ? 'bg-[#1a1e29] text-[#5c6378] cursor-not-allowed'
                              : 'bg-amber-500 hover:bg-amber-400 text-[#0d0f14]'
                      }`}
                    >
                      {isEquippedPack
                        ? 'Equipped'
                        : alreadyOwnedPack
                          ? 'Owned'
                          : !fitsPack
                            ? 'Pack Full'
                            : `${cost}g`}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Quick Prompts, Tribute & Recruitment */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => sendMessage('What task or quest do you have for me?')}
            className="px-2.5 py-1.5 rounded bg-[#181d2a] hover:bg-[#22293b] border border-[#2e3547] text-xs text-[#d4cfc4] inline-flex items-center gap-1 cursor-pointer"
          >
            <Sparkles className="w-3 h-3 text-amber-400" />
            Ask for Quest
          </button>
          {npc.canTrade && professionCatalog.length > 0 && (
            <button
              type="button"
              disabled={discount.hostile}
              onClick={() => sendMessage('Show me what supplies you have for trade.')}
              className="px-2.5 py-1.5 rounded bg-[#181d2a] hover:bg-[#22293b] disabled:opacity-50 border border-[#2e3547] text-xs text-[#d4cfc4] cursor-pointer disabled:cursor-not-allowed"
            >
              {discount.hostile ? 'Trade Refused (Low Rep)' : 'Request Special Stock'}
            </button>
          )}
          {onDonateFaction && (
            <button
              type="button"
              disabled={playerGold < 15}
              onClick={() => {
                if (onDonateFaction(npc.factionId, 15, 10)) {
                  setTurns((prev) => [
                    ...prev,
                    {
                      speaker: npc.name,
                      text: `Your 15g contribution to ${factionMeta.name} is well received.`,
                      mood: 'Appreciative',
                    },
                  ]);
                }
              }}
              className="px-2.5 py-1.5 rounded bg-[#181d2a] hover:bg-[#22293b] disabled:opacity-50 border border-[#2e3547] text-xs text-amber-300 inline-flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed"
            >
              <Shield className="w-3 h-3" />
              Gift 15g (+10 Rep)
            </button>
          )}
          {canJoinNow && (
            <button
              type="button"
              disabled={discount.hostile}
              onClick={() => {
                onRecruit(npc.id);
                onClose();
              }}
              className="px-3 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 disabled:bg-[#232836] disabled:text-[#666d80] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
            >
              <UserPlus className="w-3.5 h-3.5" />
              {discount.hostile ? 'Standing Too Low to Recruit' : 'Recruit to Stronghold'}
            </button>
          )}
        </div>

        {/* Custom Message Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage(input);
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={`Speak to ${npc.name.split(' ')[0]}...`}
            className="flex-1 bg-[#0b0d12] border border-[#303647] rounded-lg px-3 py-2 text-sm text-[#f5efe4] focus:outline-none focus:border-amber-500"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:bg-[#232836] text-[#0d0f14] font-semibold text-sm inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Send className="w-4 h-4" />
            Speak
          </button>
        </form>
      </div>
    </div>
  );
}
