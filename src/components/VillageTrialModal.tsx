import { Scale, Swords, Footprints, Award, Coins } from 'lucide-react';
import { ScriptedEventState } from '../types/game';
import { FACTION_META } from '../engine/catalog';
import { PaperDollPortrait } from './PixelCanvasIcon';
import { CoinAmount } from './CoinAmount';
import { formatCurrency } from '../engine/currency';
import { PixelCornerRivets } from './MedievalChrome';

interface VillageTrialModalProps {
  event: ScriptedEventState;
  playerGold: number;
  onResolveTrial: (choice: 'pay_fine' | 'trial_combat' | 'accept_exile', ev: ScriptedEventState) => void;
  onDismissDecree: () => void;
}

export function VillageTrialModal({
  event,
  playerGold,
  onResolveTrial,
  onDismissDecree,
}: VillageTrialModalProps) {
  const factionName = FACTION_META[event.factionId]?.name ?? event.townName;
  const fine = event.fineGold ?? 8000;
  const canPayFine = playerGold >= fine;

  return (
    <div className="fixed inset-0 z-50 bg-black/82 flex items-center justify-center p-4">
      <div
        className={`rpg-panel relative max-w-lg w-full p-5 space-y-4 ${
          event.type === 'village_trial' ? 'border-[#8f3834]' : 'border-[#b98d42]'
        }`}
      >
        <PixelCornerRivets size={7} />
        <div className="flex items-center gap-3.5 border-b border-[#4a3b2a] pb-3.5">
          <div className="rpg-slot w-12 h-12 flex items-center justify-center shrink-0">
            <PaperDollPortrait
              id={`elder_${event.townName}`}
              name={event.elderName}
              spriteKey={event.elderSpriteKey || 'guildmaster'}
              occupation="elder"
              isElder
              size={40}
            />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              {event.type === 'village_trial' ? (
                <Scale className="w-4 h-4 text-red-400 shrink-0" />
              ) : (
                <Award className="w-4 h-4 text-amber-400 shrink-0" />
              )}
              <h2 className="font-display text-xl font-bold text-[#f5efe4]">
                {event.type === 'village_trial'
                  ? `Plaza Trial of ${event.townName}`
                  : `Elder's Decree · ${event.townName}`}
              </h2>
            </div>
            <p className="text-xs text-[#9fa4b5]">
              Presided by Elder {event.elderName} · {factionName}
            </p>
          </div>
        </div>

        <div className="bg-[#0b0d12] border border-[#262c3b] rounded-lg p-4 space-y-2.5 text-sm text-[#e5e1d8] leading-relaxed">
          <p>{event.summary}</p>
          {event.type === 'village_trial' && (
            <div className="pt-2 border-t border-[#1e2330] flex flex-wrap gap-3 text-xs font-mono-tabular text-[#9fa4b5]">
              <span>Victim: {event.victimName}</span>
              <span aria-hidden="true">·</span>
              <span>Witnesses Present: {event.witnessCount ?? 1}</span>
              <span aria-hidden="true">·</span>
              <span className="text-amber-300">Purse: <CoinAmount copper={playerGold} /></span>
            </div>
          )}
          {event.type === 'elder_decree' && event.rewardGold && (
            <div className="pt-2 border-t border-[#1e2330] text-xs font-mono-tabular text-amber-300">
              Royal Stipend Granted: +<CoinAmount copper={event.rewardGold} />
            </div>
          )}
        </div>

        {event.type === 'village_trial' ? (
          <div className="space-y-2">
            <button
              type="button"
              disabled={!canPayFine}
              onClick={() => onResolveTrial('pay_fine', event)}
              className={`w-full py-2.5 px-4 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-2 ${
                canPayFine
                  ? 'bg-amber-500 hover:bg-amber-400 text-[#0d0f14] cursor-pointer'
                  : 'bg-[#1a1f2c] text-[#5c6378] cursor-not-allowed'
              }`}
            >
              <Coins className="w-4 h-4" />
              Pay Blood-Wergild Fine ({formatCurrency(fine)}) — Clear Bounty
            </button>
            <button
              type="button"
              onClick={() => onResolveTrial('trial_combat', event)}
              className="w-full py-2.5 px-4 rounded-lg bg-red-900/55 hover:bg-red-800/65 border border-red-700/60 text-red-100 text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Swords className="w-4 h-4" />
              Demand Trial by Combat (Face {event.elderName.split(' ')[0]}&apos;s Warden)
            </button>
            <button
              type="button"
              onClick={() => onResolveTrial('accept_exile', event)}
              className="w-full py-2.5 px-4 rounded-lg bg-[#191e2b] hover:bg-[#23293b] border border-[#30384e] text-[#d4cfc4] text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Footprints className="w-4 h-4" />
              Accept Exile to the Hearth (-45 Rep)
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={onDismissDecree}
            className="w-full py-2.5 px-4 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#0d0f14] text-xs font-semibold cursor-pointer"
          >
            Accept Honored Decree
          </button>
        )}
      </div>
    </div>
  );
}
