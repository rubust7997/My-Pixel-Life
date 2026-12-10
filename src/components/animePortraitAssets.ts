import heroMaleUrl from '../assets/images/anime_hero_male_1796894666771.jpg';
import guildFemaleUrl from '../assets/images/anime_guild_female_1796894668058.jpg';
import elfFemaleUrl from '../assets/images/anime_elf_female_1796894669188.jpg';
import craftsmanMaleUrl from '../assets/images/anime_craftsman_male_1796894669433.jpg';
import ashbornFemaleUrl from '../assets/images/anime_ashborn_female_1796894670162.jpg';
import goblinRogueUrl from '../assets/images/anime_goblin_rogue_1796894671894.jpg';
import ashbornMaleUrl from '../assets/images/anime_ashborn_male_1796895374875.jpg';
import valkyrieFemaleUrl from '../assets/images/anime_valkyrie_female_1796895377676.jpg';
import elfMaleUrl from '../assets/images/anime_elf_male_1796895376033.jpg';
import knightMaleUrl from '../assets/images/anime_knight_male_1796895378779.jpg';
import aurelionPatronUrl from '../assets/images/anime_aurelion_patron_1796895379061.jpg';
import orcWarriorUrl from '../assets/images/anime_orc_warrior_1796895378753.jpg';
import elderSageUrl from '../assets/images/anime_elder_sage_1796897509721.jpg';
import scholarMageUrl from '../assets/images/anime_scholar_mage_1796897510973.jpg';
import merchantInnkeepUrl from '../assets/images/anime_merchant_innkeep_1796897511396.jpg';
import maidenArtisanUrl from '../assets/images/anime_maiden_artisan_1796897512733.jpg';
import rangerFemaleUrl from '../assets/images/anime_ranger_female_1796897511644.jpg';
import mysticFemaleUrl from '../assets/images/anime_mystic_female_1796897510367.jpg';
import type { AnimePortraitBaseId } from '../engine/animePortraitSpecs';

export const ANIME_PORTRAIT_URLS: Record<AnimePortraitBaseId, string> = {
  hero_male: heroMaleUrl,
  guild_female: guildFemaleUrl,
  elf_female: elfFemaleUrl,
  craftsman_male: craftsmanMaleUrl,
  ashborn_female: ashbornFemaleUrl,
  goblin_rogue: goblinRogueUrl,
  ashborn_male: ashbornMaleUrl,
  valkyrie_female: valkyrieFemaleUrl,
  elf_male: elfMaleUrl,
  knight_male: knightMaleUrl,
  aurelion_patron: aurelionPatronUrl,
  orc_warrior: orcWarriorUrl,
  elder_sage: elderSageUrl,
  scholar_mage: scholarMageUrl,
  merchant_innkeep: merchantInnkeepUrl,
  maiden_artisan: maidenArtisanUrl,
  ranger_female: rangerFemaleUrl,
  mystic_female: mysticFemaleUrl,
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
