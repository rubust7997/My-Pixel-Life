import heroMaleUrl from '../assets/images/anime_dark_hero_1796900244995.jpg';
import guildFemaleUrl from '../assets/images/anime_crimson_lady_1796900242301.jpg';
import elfFemaleUrl from '../assets/images/anime_elf_female_1796894669188.jpg';
import craftsmanMaleUrl from '../assets/images/anime_craftsman_male_1796894669433.jpg';
import dwarfFemaleUrl from '../assets/images/anime_dwarf_maiden_1796900902026.jpg';
import ashbornFemaleUrl from '../assets/images/anime_tiefling_lady_1796900900587.jpg';
import ashbornRogueFemaleUrl from '../assets/images/anime_tiefling_rogue_1796900903156.jpg';
import goblinRogueUrl from '../assets/images/anime_goblin_rogue_1796894671894.jpg';
import ashbornMaleUrl from '../assets/images/anime_tiefling_lord_1796900900692.jpg';
import valkyrieFemaleUrl from '../assets/images/anime_valkyrie_female_1796895377676.jpg';
import elfMaleUrl from '../assets/images/anime_elf_male_1796895376033.jpg';
import knightMaleUrl from '../assets/images/anime_vanguard_paladin_1796900244721.jpg';
import aurelionPatronUrl from '../assets/images/anime_aurelion_patron_1796895379061.jpg';
import orcWarriorUrl from '../assets/images/anime_orc_warrior_1796895378753.jpg';
import orcFemaleUrl from '../assets/images/anime_orc_maiden_1796900903028.jpg';
import elderSageUrl from '../assets/images/anime_elder_sage_1796897509721.jpg';
import scholarMageUrl from '../assets/images/anime_arcane_scholar_1796900903479.jpg';
import merchantInnkeepUrl from '../assets/images/anime_roguish_noble_1796900246345.jpg';
import maidenArtisanUrl from '../assets/images/anime_hearth_maiden_1796900242319.jpg';
import rangerFemaleUrl from '../assets/images/anime_sylvan_huntress_1796900243347.jpg';
import mysticFemaleUrl from '../assets/images/anime_mystic_female_1796897510367.jpg';
import tavernBarmaidUrl from '../assets/images/anime_tavern_barmaid_1796901668021.jpg';
import apothecaryFemaleUrl from '../assets/images/anime_apothecary_lady_1796901668258.jpg';
import harvestMaidenUrl from '../assets/images/anime_harvest_maiden_1796901668234.jpg';
import woodwrightMaleUrl from '../assets/images/anime_woodwright_male_1796901670248.jpg';
import butcherArtisanMaleUrl from '../assets/images/anime_butcher_artisan_1796901667270.jpg';
import rangerMaleUrl from '../assets/images/anime_hunter_ranger_1796901669460.jpg';
import type { AnimePortraitBaseId } from '../engine/animePortraitSpecs';

export const ANIME_PORTRAIT_URLS: Record<AnimePortraitBaseId, string> = {
  hero_male: heroMaleUrl,
  guild_female: guildFemaleUrl,
  elf_female: elfFemaleUrl,
  craftsman_male: craftsmanMaleUrl,
  dwarf_female: dwarfFemaleUrl,
  ashborn_female: ashbornFemaleUrl,
  ashborn_rogue_female: ashbornRogueFemaleUrl,
  goblin_rogue: goblinRogueUrl,
  ashborn_male: ashbornMaleUrl,
  valkyrie_female: valkyrieFemaleUrl,
  elf_male: elfMaleUrl,
  knight_male: knightMaleUrl,
  aurelion_patron: aurelionPatronUrl,
  orc_warrior: orcWarriorUrl,
  orc_female: orcFemaleUrl,
  elder_sage: elderSageUrl,
  scholar_mage: scholarMageUrl,
  merchant_innkeep: merchantInnkeepUrl,
  maiden_artisan: maidenArtisanUrl,
  ranger_female: rangerFemaleUrl,
  mystic_female: mysticFemaleUrl,
  tavern_barmaid: tavernBarmaidUrl,
  apothecary_female: apothecaryFemaleUrl,
  harvest_maiden: harvestMaidenUrl,
  woodwright_male: woodwrightMaleUrl,
  butcher_artisan_male: butcherArtisanMaleUrl,
  ranger_male: rangerMaleUrl,
};

const decodedImageCache = new Map<AnimePortraitBaseId, Promise<HTMLImageElement>>();

export function loadAnimePortraitImage(baseId: AnimePortraitBaseId): Promise<HTMLImageElement> {
  const existing = decodedImageCache.get(baseId);
  if (existing) return existing;

  const p = new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = (err) => {
      decodedImageCache.delete(baseId);
      reject(err);
    };
    img.src = ANIME_PORTRAIT_URLS[baseId];
  });
  decodedImageCache.set(baseId, p);
  return p;
}

let preloaded = false;
export function preloadAllAnimePortraits(): void {
  if (preloaded || typeof Image === 'undefined') return;
  preloaded = true;
  (Object.keys(ANIME_PORTRAIT_URLS) as AnimePortraitBaseId[]).forEach((id) => {
    void loadAnimePortraitImage(id);
  });
}
