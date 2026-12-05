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
            <p className="text-xs text-[#bfa989]">
              Presided by Elder {event.elderName} · {factionName}
            </p>
          </div>
        </div>

        <div className="rpg-inset p-4 space-y-2.5 text-sm text-[#efe5d1] leading-relaxed">
          <p>{event.summary}</p>
          {event.type === 'village_trial' && (
            <div className="pt-2 border-t border-[#4a3925] flex flex-wrap gap-3 text-xs font-mono-tabular text-[#bfa989]">
              <span>Victim: {event.victimName}</span>
              <span aria-hidden="true">·</span>
              <span>Witnesses Present: {event.witnessCount ?? 1}</span>
              <span aria-hidden="true">·</span>
              <span className="text-[#f0cf7b]">Purse: <CoinAmount copper={playerGold} /></span>
            </div>
          )}
          {event.type === 'elder_decree' && event.rewardGold && (
            <div className="pt-2 border-t border-[#4a3925] text-xs font-mono-tabular text-[#f0cf7b]">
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
              className="rpg-btn-gold w-full py-2.5 px-4 text-xs inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
            >
              <Coins className="w-4 h-4 shrink-0" />
              Pay Blood-Wergild Fine ({formatCurrency(fine)}) — Clear Bounty
            </button>
            <button
              type="button"
              onClick={() => onResolveTrial('trial_combat', event)}
              className="rpg-btn-crimson w-full py-2.5 px-4 text-xs font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <Swords className="w-4 h-4 shrink-0" />
              Demand Trial by Combat (Face {event.elderName.split(' ')[0]}&apos;s Warden)
            </button>
            <button
              type="button"
              onClick={() => onResolveTrial('accept_exile', event)}
              className="rpg-btn w-full py-2.5 px-4 text-[#efe5d1] text-xs font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <Footprints className="w-4 h-4 shrink-0" />
              Accept Exile to the Hearth (-45 Rep)
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={onDismissDecree}
            className="rpg-btn-gold w-full py-2.5 px-4 text-xs whitespace-nowrap cursor-pointer"
          >
            Accept Honored Decree
          </button>
        )}
      </div>
    </div>
  );
}
