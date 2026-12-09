import {
  CharacterGender,
  RaceId,
  TownSpecialization,
  WeatherType,
  WorldNPC,
} from '../types/game';
import { getGuildRankLabel } from './catalog';

export function getVoicePitchForSpeaker(opts: {
  speakerName?: string;
  gender?: CharacterGender;
  race?: RaceId;
  occupation?: WorldNPC['occupation'];
  isPatron?: boolean;
}): number {
  let pitch = opts.gender === 'female' ? 1.24 : 0.92;
  if (opts.isPatron) pitch = 0.72;
  else if (opts.race === 'dwarf' || opts.race === 'orc' || opts.race === 'bear') pitch *= 0.84;
  else if (opts.race === 'elf' || opts.race === 'ashborn') pitch *= 1.1;
  if (opts.occupation === 'elder' || opts.occupation === 'doctor') pitch *= 0.94;
  // Deterministic subtle voice variation per speaker name
  let h = 0;
  const s = opts.speakerName ?? '';
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  const jitter = ((Math.abs(h) % 9) - 4) * 0.014;
  return Math.max(0.65, Math.min(1.48, Number((pitch + jitter).toFixed(3))));
}

export interface MerchantPersona {
  name: string;
  title: string;
  gender: CharacterGender;
  race: RaceId;
  occupation: WorldNPC['occupation'];
}

export function resolveMerchantPersona(
  townName: string,
  spec: TownSpecialization,
  merchantNpc?: WorldNPC | null
): MerchantPersona {
  if (merchantNpc) {
    return {
      name: merchantNpc.name,
      title: merchantNpc.roleTitle ?? 'Frontier Merchant',
      gender: merchantNpc.gender ?? 'female',
      race: merchantNpc.race ?? 'human',
      occupation: merchantNpc.occupation ?? 'merchant',
    };
  }
  const bySpec: Record<TownSpecialization, { title: string; occupation: WorldNPC['occupation']; race: RaceId; gender: CharacterGender }> = {
    hearth_trade: { title: 'Guild Factor & Caravan Broker', occupation: 'merchant', race: 'human', gender: 'female' },
    mining_forge: { title: 'Master Assayer & Ingot Broker', occupation: 'blacksmith', race: 'dwarf', gender: 'male' },
    agrarian_mill: { title: 'Granary Steward & Provisioner', occupation: 'baker', race: 'human', gender: 'female' },
    marsh_apothecary: { title: 'Bog Apothecary & Vial Broker', occupation: 'doctor', race: 'elf', gender: 'female' },
  };
  const cfg = bySpec[spec];
  const shortTown = townName.split(' ')[0];
  return {
    name: `${shortTown} Counter Steward`,
    title: cfg.title,
    gender: cfg.gender,
    race: cfg.race,
    occupation: cfg.occupation,
  };
}

export function buildMerchantGreetingLine(params: {
  merchantName: string;
  townName: string;
  playerName: string;
  guildPoints: number;
  rep: number;
  standing: string;
  fluency: number;
  langName: string;
  weather: WeatherType;
  shortageNames: string[];
  surplusNames: string[];
}): string {
  const rank = getGuildRankLabel(params.guildPoints);
  if (params.rep < 0) {
    return `Keep your coin off my counter, ${params.playerName}. Standing with us is ${params.standing} — clear your debt or earn back the town's trust first.`;
  }
  if (params.fluency < 25) {
    return `"Coin speaks clearer than halting ${params.langName}, stranger. Point to the ration bowls or grab an illustrated Phrasebook off the top shelf — I'll weigh fair copper either way."`;
  }
  const weatherRemark =
    params.weather === 'blood_moon'
      ? 'Keep iron sharp under this Blood Moon — travelers are hoarding remedies and oil.'
      : params.weather === 'frost_gale'
        ? 'That frost gale froze half the passes; warm stews and wool fetch steep coin today.'
        : params.weather === 'rain'
          ? 'Rain-slick carts delayed the morning convoy — mind the wagon surcharge.'
          : '';
  const marketTip =
    params.shortageNames.length > 0
      ? ` ${params.townName} is aching for ${params.shortageNames[0]} — bring crates across the counter and I'll pay top copper.`
      : params.surplusNames.length > 0
        ? ` We've got brimming bins of ${params.surplusNames[0]} going cheap if you're hauling cargo elsewhere.`
        : '';
  if (params.rep >= 80 || params.guildPoints >= 200) {
    return `"Well met, ${rank} ${params.playerName}! Best shelves in ${params.townName} are yours. ${weatherRemark}${marketTip}"`;
  }
  return `"Step up to the scales, ${params.playerName}. Honest brass weights today in ${params.townName}. ${weatherRemark}${marketTip}"`;
}

export function buildMerchantCounterReaction(params: {
  event: 'inspect_buy' | 'inspect_sell' | 'bought' | 'sold' | 'failed';
  itemName: string;
  demandTag?: 'Shortage' | 'Surplus' | 'Balanced' | 'Tight';
  fluency: number;
  isStudyBook?: boolean;
  totalCopper?: number;
  count?: number;
  failReason?: string;
}): string {
  const { event, itemName, demandTag, fluency, isStudyBook, count = 1, failReason } = params;
  if (event === 'failed') {
    return `"Hold there — ${failReason ?? 'that bargain will not balance on my ledger.'}"`;
  }
  if (event === 'bought') {
    if (isStudyBook) {
      return `"Smart investment. Study those illuminated margins by campfire tonight and half the border towns will open their vaults to you."`;
    }
    if (demandTag === 'Shortage') {
      return `"Careful with ${count > 1 ? `those ${count} ` : 'that '}${itemName} — stocks are razor thin until the next caravan rolls in."`;
    }
    if (demandTag === 'Surplus') {
      return `"A shrewd haul! Carrying cheap ${itemName} to a starved mountain town will double your copper in a day's ride."`;
    }
    return `"Strapped tight and counted true — ${count}x ${itemName} weighed off my shelf. Safe roads ahead!"`;
  }
  if (event === 'sold') {
    if (demandTag === 'Shortage') {
      return `"Bless the hearth — ${itemName}! Townsfolk have been pacing the square for this. Here's full shortage silver!"`;
    }
    if (demandTag === 'Surplus') {
      return `"Shelves are already groaning with ${itemName}, mind you, so I can only offer cut-rate copper — deal struck all the same."`;
    }
    return `"Fine quality on ${count > 1 ? `those ${count} ` : 'that '}${itemName}. Into the bin, and straight to your purse."`;
  }
  if (event === 'inspect_buy') {
    if (isStudyBook && fluency < 50) {
      return `"You can buy ${itemName} just by tapping the spine — no need for fluent speech. Open it from your pack to drill phrases!"`;
    }
    if (demandTag === 'Shortage') {
      return `"${itemName} is in high demand here — local shortage pushes the counter tag up, unless you forage it yourself."`;
    }
    if (demandTag === 'Surplus') {
      return `"Caravans overfilled our bins with ${itemName}. Buy in bulk now if your pack can haul it!"`;
    }
    return `"Solid frontier stock: ${itemName}. Pick your weight on the brass scale and check your pack grid."`;
  }
  // inspect_sell
  if (demandTag === 'Shortage') {
    return `"Ah, ${itemName}! We're running dry in this ward — lay them on the scale and claim a shortage premium."`;
  }
  if (demandTag === 'Surplus') {
    return `"Too many wagons brought ${itemName} this week. Still, I'll buy what fits my bin if you're lightening your load."`;
  }
  return `"Let's put ${itemName} on the brass balance and check condition against the town ledger."`;
}
