import { Scale, Swords, Footprints, Award, Coins, Lock } from 'lucide-react';
import { ScriptedEventState } from '../types/game';
import { FACTION_META } from '../engine/catalog';
import { PaperDollPortrait } from './PixelCanvasIcon';
import { CoinAmount } from './CoinAmount';
import { formatCurrency } from '../engine/currency';
import { PixelCornerRivets } from './MedievalChrome';

interface VillageTrialModalProps {
  event: ScriptedEventState;
  playerGold: number;
  onResolveTrial: (
    choice: 'pay_fine' | 'trial_combat' | 'serve_stockade' | 'accept_exile',
    ev: ScriptedEventState
  ) => void;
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
  const banishDays = event.banishDays ?? 3;
  const allowsTrialByCombat = event.allowsTrialByCombat !== false;
  const canServeStockade = Boolean(event.canServeStockade);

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
              <h2 className="font-display text-xl font-bold text-[#f5efe4] leading-tight">
                {event.type === 'village_trial'
                  ? event.isMonsterSettlement
                    ? `Clan Tribunal of ${event.townName}`
                    : `Plaza Trial of ${event.townName}`
                  : `Elder's Decree · ${event.townName}`}
              </h2>
            </div>
            <p className="text-xs text-[#bfa989]">
              Presided by {event.isMonsterSettlement ? '' : 'Elder '}
              {event.elderName} · {factionName}
            </p>
            {event.charterMotto && (
              <p className="text-[11px] italic text-[#9e8969] mt-0.5">
                &ldquo;{event.charterMotto}&rdquo;
              </p>
            )}
          </div>
        </div>

        <div className="rpg-inset p-4 space-y-2.5 text-sm text-[#efe5d1] leading-relaxed">
          {event.type === 'village_trial' && event.statuteTitle && (
            <div className="inline-flex items-center gap-1.5 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide bg-[#2e1211] border border-[#8f3834] text-[#f2a09a]">
              <Scale className="w-3 h-3 shrink-0" />
              {event.statuteTitle}
            </div>
          )}
          <p>{event.summary}</p>
          {event.type === 'village_trial' && (
            <div className="pt-2 border-t border-[#4a3925] flex flex-wrap gap-x-3 gap-y-1 text-xs font-mono-tabular text-[#bfa989]">
              {event.victimName && (
                <>
                  <span>Victim: {event.victimName}</span>
                  <span aria-hidden="true">·</span>
                </>
              )}
              <span>Witnesses Present: {event.witnessCount ?? 1}</span>
              <span aria-hidden="true">·</span>
              <span className="text-[#f0cf7b]">
                Purse: <CoinAmount copper={playerGold} />
              </span>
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
              className="rpg-btn-gold w-full py-2.5 px-4 text-xs inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Coins className="w-4 h-4 shrink-0" />
              Pay Restitution Fine ({formatCurrency(fine)}) — Clear Bounty
            </button>

            {canServeStockade && (
              <button
                type="button"
                onClick={() => onResolveTrial('serve_stockade', event)}
                className="rpg-btn w-full py-2.5 px-4 text-[#f0d8a8] border-[#7a5d33] text-xs font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <Lock className="w-4 h-4 shrink-0 text-[#e0b86b]" />
                Serve Stockade Sentence (1 Day Hard Labor — Clears Bounty)
              </button>
            )}

            <button
              type="button"
              disabled={!allowsTrialByCombat}
              onClick={() => onResolveTrial('trial_combat', event)}
              className={`w-full py-2.5 px-4 text-xs font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap ${
                allowsTrialByCombat
                  ? 'rpg-btn-crimson cursor-pointer'
                  : 'rpg-btn text-[#8a7964] opacity-55 cursor-not-allowed'
              }`}
            >
              <Swords className="w-4 h-4 shrink-0" />
              {allowsTrialByCombat
                ? `Demand Trial by Combat (Face ${event.elderName.split(' ')[0]}'s Champion)`
                : 'Trial by Combat — Forbidden under local charter'}
            </button>

            <button
              type="button"
              onClick={() => onResolveTrial('accept_exile', event)}
              className="rpg-btn w-full py-2.5 px-4 text-[#efe5d1] text-xs font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <Footprints className="w-4 h-4 shrink-0" />
              Accept Exile ({banishDays} {banishDays === 1 ? 'Day' : 'Days'} Banished)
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

