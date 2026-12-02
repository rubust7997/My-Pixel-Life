export const COPPER_PER_SILVER = 100;
export const COPPER_PER_GOLD = 10_000;
export const COPPER_PER_DAGGER = 1_000_000;

export interface CurrencyBreakdown {
  daggers: number;
  gold: number;
  silver: number;
  copper: number;
}

export function splitCurrency(totalCopper: number): CurrencyBreakdown {
  const safe = Math.max(0, Math.round(totalCopper || 0));
  const daggers = Math.floor(safe / COPPER_PER_DAGGER);
  const remAfterDagger = safe % COPPER_PER_DAGGER;
  const gold = Math.floor(remAfterDagger / COPPER_PER_GOLD);
  const remAfterGold = remAfterDagger % COPPER_PER_GOLD;
  const silver = Math.floor(remAfterGold / COPPER_PER_SILVER);
  const copper = remAfterGold % COPPER_PER_SILVER;
  return { daggers, gold, silver, copper };
}

export function formatCurrency(
  totalCopper: number,
  options?: { verbose?: boolean; showZeroParts?: boolean }
): string {
  const { daggers, gold, silver, copper } = splitCurrency(totalCopper);
  const verbose = options?.verbose ?? false;
  const parts: string[] = [];

  if (daggers > 0) {
    parts.push(
      verbose
        ? `${daggers} Imperial Dagger${daggers > 1 ? 's' : ''}`
        : `${daggers} Imp.D`
    );
  }
  if (gold > 0) {
    parts.push(verbose ? `${gold} Gold` : `${gold}g`);
  }
  if (silver > 0) {
    parts.push(verbose ? `${silver} Silver` : `${silver}s`);
  }
  if (copper > 0 || parts.length === 0) {
    parts.push(verbose ? `${copper} Copper` : `${copper}c`);
  }

  return parts.join(' ');
}
