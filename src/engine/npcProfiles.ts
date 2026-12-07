import { CharacterGender, DialoguePromptOption, RaceId, WorldNPC } from '../types/game';
import { inferNpcGender } from './paperDoll';

export type NpcVoiceArchetype =
  | 'warm_hearth'
  | 'gruff_veteran'
  | 'witty_rogue'
  | 'scholarly_sage'
  | 'shy_dreamer'
  | 'stoic_warden'
  | 'boisterous_merry'
  | 'mystic_grim';

export type GenderPairTag = 'mf' | 'fm' | 'mm' | 'ff';

export interface NpcCharacterProfile {
  archetype: NpcVoiceArchetype;
  traitLabel: string;
  favoriteDish: string;
  hobby: string;
  treasuredMemory: string;
  petPeeve: string;
  secret: string;
  animalNote: string;
  musicTaste: string;
  nightFear: string;
  greetings: string[];
  tavernGreetings?: string[];
  identity: string[];
  personal: string[];
  craft: string[];
  rumors: string[];
  flirt: string[];
  spouse: string[];
  duel: string[];
  farewell: string[];
  signatureQuestions: DialoguePromptOption[];
}

export interface ArchetypeMeta {
  label: string;
  lowHpLines: string[];
  nightLines: string[];
  complimentTags: string[];
  farewellClose: string[];
  opinionPrompts: string[];
}

export function hashProfileSeed(text: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

export function resolveNpcGender(
  npcId?: string,
  npcName?: string,
  explicit?: CharacterGender
): CharacterGender {
  if (explicit === 'male' || explicit === 'female') return explicit;
  return inferNpcGender(npcId ?? 'npc', npcName ?? 'Villager');
}

export function resolvePlayerGender(explicit?: CharacterGender): CharacterGender {
  return explicit === 'female' ? 'female' : 'male';
}

export function getGenderPairTag(
  npcGender: CharacterGender,
  playerGender: CharacterGender
): GenderPairTag {
  if (npcGender === 'male' && playerGender === 'female') return 'mf';
  if (npcGender === 'female' && playerGender === 'male') return 'fm';
  if (npcGender === 'female' && playerGender === 'female') return 'ff';
  return 'mm';
}

/**
 * Returns race- and gender-accurate grooming, pronoun, honorific, spouse,
 * parent, and stage-direction tokens so NO female NPC or elf NPC ever mentions
 * having a beard, and every player gender is addressed naturally.
 */
export function buildGenderTokens(params: {
  playerGender?: CharacterGender;
  npcGender?: CharacterGender;
  npcRace?: RaceId;
  playerRace?: RaceId;
  isSpouse?: boolean;
}): Record<string, string> {
  const pG = resolvePlayerGender(params.playerGender);
  const nG = params.npcGender ?? 'male';
  const nRace = params.npcRace ?? 'human';
  const pIsF = pG === 'female';
  const nIsF = nG === 'female';
  const isBeardedMale = !nIsF && (nRace === 'dwarf' || nRace === 'human');

  const nHair = nIsF
    ? nRace === 'dwarf'
      ? 'iron-clasped braids'
      : nRace === 'elf'
      ? 'ribbon-bound hair'
      : nRace === 'ashborn'
      ? 'ember-streaked braid'
      : 'pinned-up braid'
    : nRace === 'dwarf'
    ? 'braided beard'
    : nRace === 'elf'
    ? 'silver-pinned hair'
    : nRace === 'ashborn'
    ? 'ash-dusted hair'
    : 'short-trimmed beard';

  const nGrooming = isBeardedMale
    ? 'Sawdust in my beard'
    : nIsF
    ? 'Sawdust in my braid'
    : 'Sawdust down my collar';

  const nEar = nRace === 'elf' ? 'pointed ear' : 'ear';
  const nEmoteThink = isBeardedMale
    ? nRace === 'dwarf'
      ? '*tugs his braided beard thoughtfully*'
      : '*strokes his beard thoughtfully*'
    : nIsF
    ? nRace === 'elf'
      ? '*tucks a stray lock behind her pointed ear*'
      : nRace === 'dwarf'
      ? '*smooths one iron-clasped braid thoughtfully*'
      : '*tucks a loose lock behind her ear*'
    : nRace === 'elf'
    ? '*rests a finger beside his chin thoughtfully*'
    : '*rubs the back of his neck thoughtfully*';

  const nEmoteLaugh = nIsF
    ? '*laughs warmly, brushing back a loose strand*'
    : isBeardedMale
    ? '*lets out a low rumble of laughter*'
    : '*chuckles softly under his breath*';

  const nEmoteWipe = nIsF
    ? '*brushes dust from her apron*'
    : '*wipes his hands along his apron*';

  const nEmoteNod = nIsF ? '*tilts her head with a knowing look*' : '*gives a slow, steady nod*';
  const nEmoteBlush = nIsF
    ? '*hides a rosy smile behind her fingers*'
    : '*clears his throat, ears tinting red*';

  return {
    // Player-gendered addressing & pronouns
    pLad: pIsF ? 'lass' : 'lad',
    PLad: pIsF ? 'Lass' : 'Lad',
    pMan: pIsF ? 'woman' : 'man',
    PMan: pIsF ? 'Woman' : 'Man',
    pGuy: pIsF ? 'good woman' : 'good man',
    pSir: pIsF ? "ma'am" : 'sir',
    PSir: pIsF ? "Ma'am" : 'Sir',
    pLord: pIsF ? 'my lady' : 'my lord',
    PLord: pIsF ? 'My lady' : 'My lord',
    pKin: pIsF ? 'sister' : 'brother',
    PKin: pIsF ? 'Sister' : 'Brother',
    pShield: pIsF ? 'shield-sister' : 'shield-brother',
    pSpouse: pIsF ? 'wife' : 'husband',
    PSpouse: pIsF ? 'Wife' : 'Husband',
    pDear: params.isSpouse
      ? pIsF
        ? 'my lovely wife'
        : 'my handsome husband'
      : pIsF
      ? 'my fair friend'
      : 'my good friend',
    pParent: pIsF ? 'Mama' : 'Papa',
    pParentFormal: pIsF ? 'mother' : 'father',
    pSon: pIsF ? 'daughter' : 'son',
    pBoy: pIsF ? 'girl' : 'boy',
    pKing: pIsF ? 'queen' : 'king',
    pBlade: pIsF ? 'swordswoman' : 'swordsman',
    pPretty: pIsF ? 'lovely' : 'handsome',
    pCharm: pIsF ? 'radiant' : 'dashing',
    pBold: pIsF ? 'fierce lady' : 'bold fellow',
    pSweet: pIsF ? 'sweetheart' : 'dearheart',
    pHe: pIsF ? 'she' : 'he',
    PHe: pIsF ? 'She' : 'He',
    pHim: pIsF ? 'her' : 'him',
    pHis: pIsF ? 'her' : 'his',
    pSelf: pIsF ? 'herself' : 'himself',

    // NPC-gendered self-reference, grooming, & third-person cues
    nHe: nIsF ? 'she' : 'he',
    NHe: nIsF ? 'She' : 'He',
    nHim: nIsF ? 'her' : 'him',
    nHis: nIsF ? 'her' : 'his',
    NHis: nIsF ? 'Her' : 'His',
    nSelf: nIsF ? 'herself' : 'himself',
    nMan: nIsF ? 'woman' : 'man',
    nLad: nIsF ? 'lass' : 'lad',
    nKin: nIsF ? 'sister' : 'brother',
    nSpouse: nIsF ? 'wife' : 'husband',
    nParent: nIsF ? 'mother' : 'father',
    nHair,
    nGrooming,
    nEar,
    nEmoteThink,
    nEmoteLaugh,
    nEmoteWipe,
    nEmoteNod,
    nEmoteBlush,
  };
}

export const ARCHETYPE_META: Record<NpcVoiceArchetype, ArchetypeMeta> = {
  warm_hearth: {
    label: 'Hearth-Warm',
    lowHpLines: [
      'Mercy, {player} — you are bruised and bleeding! Sit by the fire and tend those wounds before you take another step, {pLad}.',
      'Look at your cloak, {pDear} — torn clean through! Promise me you will drink a remedy or visit the infirmary soon.',
    ],
    nightLines: [
      'When the lanterns flicker low at night, I always leave an extra wedge of bread on the sill just in case a cold neighbor knocks.',
      'The dark stretches long past midnight, {pLad}, yet hearing shutters latch across {town} reminds me none of us endure it alone.',
    ],
    complimentTags: [
      'Bless your generous heart, {player} — words like that keep a hearth bright through frost.',
      'You always know how to lift an entire room, {pLad}.',
    ],
    farewellClose: [
      'Keep your cloak dry and your belly warm, {pLad}.',
      'Door is always unlatched for you whenever the road runs cold.',
    ],
    opinionPrompts: [
      'Between a roaring winter hearth and a sunlit spring meadow, which comforts you most?',
      'Do you think a village thrives more on full granaries or forgiving neighbors?',
    ],
  },
  gruff_veteran: {
    label: 'Gruff Veteran',
    lowHpLines: [
      'Hmph. You are leaking red onto my floorboards, {pLad}. Patch yourself up before the buzzards start charging rent.',
      'Do not play tough with me, {player} — I know a bad stagger when I see one. Wrap those ribs and eat something hot.',
    ],
    nightLines: [
      'Old knees ache whenever the night damp settles in. Still beats sleeping beneath a mound of ash.',
      'First rule of a night watch: trust the wolf that growls in front of you over the quiet bush behind your back.',
    ],
    complimentTags: [
      'Save the silver tongue for a court banquet, {pLad}... though I will not pretend it was unwelcome.',
      'Hmph. High praise from a {pMan} who actually pulls {pHis} own weight.',
    ],
    farewellClose: [
      'Keep your shield up and your boots dry.',
      'Do not get eaten before you owe me another round.',
    ],
    opinionPrompts: [
      'Sharp blade or thick shield — which saved your hide more often out there?',
      'Do you fight for coin, glory, or the folks sleeping behind these timbers?',
    ],
  },
  witty_rogue: {
    label: 'Sharp-Witted',
    lowHpLines: [
      'Trying out a bold new shade of crimson on your tunic, {player}? Charming, truly — now go bind that cut before you faint on me!',
      'Looking a little rattled there, {pPretty} {pLad}. Tell me the monster at least looks worse!',
    ],
    nightLines: [
      'Moonlight makes every honest merchant look like a smuggler and every smuggler look like a poet.',
      'Best conversations happen after sundown — fewer elders listening and twice as much candor.',
    ],
    complimentTags: [
      'Oh, careful now, {pCharm} {player} — keep talking like that and I might forget to charge you full price!',
      'Flattery? At this hour? *grins* Do go on, {pLad}.',
    ],
    farewellClose: [
      'Try not to start more trouble than you can outrun, {pLad}!',
      'Walk clever, {player} — and leave the dull roads to duller folk.',
    ],
    opinionPrompts: [
      'Quick wit or heavy coin — which opens more locked doors in your old world?',
      'If you could steal one treasure from a wyvern nest without a scratch, what would it be?',
    ],
  },
  scholarly_sage: {
    label: 'Bookish Sage',
    lowHpLines: [
      'Good heavens, {player}, your pulse must be racing — you have taken quite a battering! Tend your injuries before fever takes hold.',
      'Empirical observation tells me you are in no fit shape for another skirmish, {pLad}. Please seek willow-bark and rest.',
    ],
    nightLines: [
      'Stars over {region} drift in patterns no charter from before the Ash Cataclysm predicted. Every clear night feels like reading half a torn book.',
      'Quiet hours after dusk are a scholar’s true gold — only the scratch of ink and the occasional owl.',
    ],
    complimentTags: [
      'A thoughtful remark from an observant {pMan} — I shall remember that warmly, {player}.',
      'Most travelers pass by without a second glance at careful craft; your notice means a great deal.',
    ],
    farewellClose: [
      'May curiosity light your lantern, {player}.',
      'Record what you see out there — knowledge outlives iron.',
    ],
    opinionPrompts: [
      'Did scholars in your former world map the heavens as obsessively as we do?',
      'Would you rather recover a lost library or an ancient vault of runesteel?',
    ],
  },
  shy_dreamer: {
    label: 'Quiet Dreamer',
    lowHpLines: [
      'Oh — {player}, you are hurt! Please be gentler with yourself out there... {town} would feel awfully empty without you.',
      '*gasps softly* Those bruises look terrible, {pLad}. Do you have a poultice left in your satchel?',
    ],
    nightLines: [
      'Sometimes I sit by the window counting fireflies until my worries feel small enough to fold away.',
      'Do the clouds in your old world ever glow pink right before dawn like they do over {region}?',
    ],
    complimentTags: [
      '{nEmoteBlush} Oh, goodness... you really mean that, {player}? Thank you, truly.',
      'Nobody has said anything half so kind to me all week, {pLad}.',
    ],
    farewellClose: [
      'Please come back in one piece, {player}.',
      'Walk softly under the trees, {pLad}.',
    ],
    opinionPrompts: [
      'If peace returned tomorrow, would you stay in a quiet cottage or sail past the horizon?',
      'Do you ever still dream about the sky from your old life?',
    ],
  },
  stoic_warden: {
    label: 'Stoic Warden',
    lowHpLines: [
      'You are wounded, {player}. Courage without discipline is merely haste toward a grave — bind your cuts first.',
      'Stand down for an hour and heal, {pShield}. Even runesteel cracks when struck white-cold.',
    ],
    nightLines: [
      'Every oath is tested in the quiet hours when no crowd watches.',
      'The mist presses hardest before dawn, yet dawn has never once failed to rise.',
    ],
    complimentTags: [
      'Respect given cleanly is respect returned, {player}. You honor this lane.',
      'You carry yourself like a true {pBlade}, {pLad}. My thanks.',
    ],
    farewellClose: [
      'Hold the line wherever you tread, {player}.',
      'Steady footing and clear sight, {pShield}.',
    ],
    opinionPrompts: [
      'What keeps your resolve unbroken when the fog rolls in thick?',
      'Is mercy to a fallen foe wisdom or weakness on the frontier?',
    ],
  },
  boisterous_merry: {
    label: 'Hearty & Merry',
    lowHpLines: [
      'By the hearth-stones, {player}, did you try headbutting a troll?! Sit down, gulp a stew, and patch that hide right now!',
      'Easy there, {pBold}! You look half-chewed by the frontier — take a breather before you swing again!',
    ],
    nightLines: [
      'Darkness hates two things: a roaring blaze and a loud chorus sung slightly off-key!',
      'If the fog tries sneaking under my door tonight, I will scare it off with my snoring!',
    ],
    complimentTags: [
      'HA! Now that is a {pMan} with fine taste and clear eyes! Drink is on my grin today, {player}!',
      'Say that louder so the folks down by the square hear you, {pLad}!',
    ],
    farewellClose: [
      'Give the monsters hell for me, {player}!',
      'Bring back a tall tale worth two mugs of mead, {pLad}!',
    ],
    opinionPrompts: [
      'What is the grandest feast you ever tasted — here or in your old life?',
      'Ale, cider, or golden honey mead — what fills a champion’s cup?',
    ],
  },
  mystic_grim: {
    label: 'Solemn Mystic',
    lowHpLines: [
      'Your lifethread frays red at the edges, {player}. Mending flesh is simpler than summoning a soul twice.',
      'I smell fresh iron on your cloak, {pLad}. Do not let the ash drink what you still need.',
    ],
    nightLines: [
      'The veil between living breath and cold memory thins whenever the wind drops after midnight.',
      'Listen to the runestones after dusk — they remember monarchs whose names even dust forgot.',
    ],
    complimentTags: [
      'A bright spark offered in a dim age. I accept your kindness, {player}.',
      'Rare is the mortal who speaks gently to shadows, {pLad}.',
    ],
    farewellClose: [
      'May your shadow always remember whom it serves, {player}.',
      'Tread lightly where the ash runs deep.',
    ],
    opinionPrompts: [
      'Do you believe fate pulled you to this realm, or stubborn chance?',
      'Which frightens you more — a beast of bone, or being forgotten?',
    ],
  },
};

// ============================================================================
// HANDCRAFTED PROFILES FOR ALL 36 NAMED NPCS IN THE WORLD
// ============================================================================
export const NAMED_NPC_PROFILES: Record<string, NpcCharacterProfile> = {
  npc_aurelion: {
    archetype: 'mystic_grim',
    traitLabel: 'Keeper of the First Ember',
    favoriteDish: 'offering cakes brushed with heather honey and warm ash-salt',
    hobby: 'weighing the quiet prayers carried up from every lit chimney across the five provinces',
    treasuredMemory: 'the first autumn villagers hung paper lanterns around the Hearthstone without being asked',
    petPeeve: 'mortals who extinguish a warm fire out of pride before the frost has passed',
    secret: 'I spent nearly half my remaining flame pulling your soul intact across the veil — I could not afford to lose you.',
    animalNote: 'Small hearth-crickets gather where my flame lingers; I have always preferred their song to thunder.',
    musicTaste: 'slow bronze chimes and low choirs sung before a winter solstice',
    nightFear: 'that one dawn I will blink and find the last village hearth gone cold and silent',
    greetings: [
      'The First Ember leans toward your step, {player}. Reborn {pSon} of another sky, what weighs upon your spirit on Day {day}?',
      'Warmth remembers every hand that shields it from the wind. Speak freely before my flame, {pLad}.',
      'I pulled your thread from the dark because iron alone could not mend {region}. How fares your journey today, {player}?',
    ],
    identity: [
      'Before the Ash Cataclysm shattered the old crown, men called me Aurelion, Witness of the Hearth. Now only this ember-bound vessel remains to guide the living.',
      'I am neither king nor tyrant, {player}. A god of the hearth only grows strong when ordinary folk share soup, mend roofs, and sleep unafraid.',
    ],
    personal: [
      'Mortals think immortality feels like stone. In truth it feels like holding a candle cupped in your palms through a century-long gale.',
      'Whenever you raise a timber wall or share a laugh in a taproom, {pLad}, I feel a spark return to ribs that froze long ago.',
    ],
    craft: [
      'Every hearth-fire you kindle, every crop you seed, and every friend you bind with trust pushes the grey fog back another pace.',
      'Remember that steel breaks beasts, yet trade, shelter, and kinship break despair.',
    ],
    rumors: [
      'Beyond the western caldera, old embers stir that never answered my voice. An Ashen Phoenix nests where the sky bleeds orange.',
      'The Coven whispers that undeath is mercy. Do not mock their grief — even twisted roots once reached for sunlight.',
    ],
    flirt: [
      '*the golden coals flare with startled warmth* A bold mortal indeed, offering sweet words to a dying ember! Keep that tender heart for someone whose hands will never fade with the dawn, {player}.',
      'You make an ancient spirit recall how fiercely mortals love. My flame is pledged to the whole frontier, {pLad} — yet your smile warms it all the same.',
    ],
    spouse: [
      'Even were vows permitted to an ember-god, I could only offer eternal warmth beside the stone.',
    ],
    duel: [
      'Were we to cross blades, little mortal, you would scorch your boots before drawing steel. Save your fire for the Crypts.',
    ],
    farewell: [
      'Carry a spark beneath your ribs, {player}. The dark has no power over a {pMan} who refuses to grow cold.',
      'Go with the blessing of the Hearth, {pLad}. Return whenever the veil weighs heavy.',
    ],
    signatureQuestions: [
      { id: 'sig_aur_1', label: 'Why choose me?', text: 'Why did you pull me through the veil instead of a great general?', category: 'personal', topicHint: 'isekai_origin' },
      { id: 'sig_aur_2', label: 'Your hidden burden?', text: 'What is your greatest secret or worry as the Ember Patron?', category: 'personal', topicHint: 'past_memory' },
    ],
  },

  npc_bram: {
    archetype: 'witty_rogue',
    traitLabel: 'Silver-Tongued Survivor',
    favoriteDish: 'smoked boar jerky washed down with sharp ginger cider',
    hobby: 'tallying every copper piece in his tin box while humming dwarf caravan jigs',
    treasuredMemory: 'outrunning a blizzard through Frostfang Pass on a borrowed mule with three barrels of salted pork intact',
    petPeeve: 'travelers who haggle for ten minutes over a single bundle of flint arrows',
    secret: 'I still keep the cracked brass buckle of my old wagon-master inside my left boot for luck.',
    animalNote: 'Stubborn mules beat fancy warhorses on muddy switchbacks — never met a mule foolish enough to walk off a cliff.',
    musicTaste: 'fast concertina tunes that keep wagon wheels bouncing in rhythm',
    nightFear: 'hearing cart wheels creak down an empty road when my own wagon is long burned',
    greetings: [
      '*pats his strapped iron pack* Well look who walked out of the fog upright! Coin jingling in your purse today, {player}?',
      'Bram Ironpack at your service, {pLad} — survived two ambushes and one dreadful turnip soup just to trade with you!',
      'Step right up, {pPretty} traveler! Ore, seeds, arrows, salves, and the freshest road gossip south of Frostwatch.',
    ],
    tavernGreetings: [
      '*raises a tin mug high* Ah, {player}! Sit here — I was just telling the table how a {pBlade} like you buys twice as smart as any noble!',
      'Off ledger until sunrise, {pLad}! Though if you brought shiny trinkets, my pocket never truly sleeps.',
    ],
    identity: [
      'I am Bram Ironpack, last quartermaster of the Red-Axle Caravan. A Blood Moon took my wagons six winters back, so now I carry my whole shop across my dwarf shoulders.',
      'Folks think a wandering merchant cares only for silver. Truth is, an arrow sold in time saves a neighbor — I just prefer getting paid for the heroism!',
    ],
    personal: [
      'Most evenings I grease my pack buckles, count every nail, and sketch little maps of shortcuts no guild scribe has ever seen.',
      'One day I swear I will buy a stone warehouse with a leak-free roof and three fat hearth-cats. Till then, the gravel road suits me fine, {pLad}.',
    ],
    craft: [
      'Never haul cheap raw lumber between towns when you can pack smoked meats, honey jars, or forged iron tips — value per pound is a merchant’s gospel!',
      'Always keep two spare bandages and one torch past what you think you need. Dead customers are dreadful for repeat business.',
    ],
    rumors: [
      'A Grimford rider swore he saw a merchant strongbox bobbing intact down the Thornmire reeds — guarded by a basilisk the length of two carts.',
      'Factor Kaelen says spice prices triple before deep frost. Smart folk stock dried garlic and honey right now.',
    ],
    flirt: [
      '{nEmoteLaugh} Flirting with a dwarf quartermaster for a discount, {pCharm} {player}? Wait... you are NOT just after a discount? *blinks, beard twitching red* Well stone me sideways!',
      'Careful tossing sweet smiles my way, {pLad} — I appraise rare treasures for a living, and you are dangerously close to priceless.',
    ],
    spouse: [
      'Ha! I traded across five provinces and still struck my grandest bargain the day you became my {pSpouse}, {player}!',
      'Come give your old dwarf a hug, {pDear}. I tucked away a sweet honey-cake behind the ledger just for you.',
    ],
    duel: [
      'You want to spar with Bram Ironpack? Fine — just do not dent my sample kettle or I am billing you ten silver!',
    ],
    farewell: [
      'Keep your purse buttoned and your eyes sharper than your dagger, {pLad}!',
      'Safe roads, {player}! Come back heavy with loot and ready to spend!',
    ],
    signatureQuestions: [
      { id: 'sig_bram_1', label: 'The Red-Axle Caravan?', text: 'What memory do you treasure most from your old caravan days?', category: 'personal', topicHint: 'past_memory' },
      { id: 'sig_bram_2', label: 'Favorite road snack?', text: 'What is your favorite food to eat on the trail?', category: 'personal', topicHint: 'food_favorite' },
    ],
  },

  npc_thorne: {
    archetype: 'stoic_warden',
    traitLabel: 'Iron-Willed Commander',
    favoriteDish: 'black-pepper mutton stew with thick crusty barley bread',
    hobby: 'carving tiny wooden chessmen from scrap ironwood whenever the watch reports come in quiet',
    treasuredMemory: 'the morning Oakhaven’s south gate closed intact after our very first Blood Moon siege',
    petPeeve: 'bounty hunters who brag in the tavern before bringing back proof of the kill',
    secret: 'I keep a folded parchment listing the name of every recruit who did not walk back inside my desk drawer, and I read it every frost-eve.',
    animalNote: 'Courier ravens have finer discipline than half the raw mercenaries who march through my gate.',
    musicTaste: 'steady war-drums and old garrison marching ballads',
    nightFear: 'outliving another generation of young defenders who trusted my orders',
    greetings: [
      '*straightens the ledger across his palm* Stand tall, {player}. Oakhaven holds because folk like you refuse to blink. Report.',
      'Good timing, {pLad}. The guild bell has stayed silent since dawn, which means trouble is merely saving its breath.',
      'Welcome to Oakhaven Guildhall, {player}. Seeking a bounty, counsel on the provinces, or a moment out of the {weather}?',
    ],
    tavernGreetings: [
      '*relaxes his shoulders beside a single tankard* Even a commander unbuckles his sword belt after dusk, {player}. Pull up a bench.',
      'One dark ale, no speeches — that is my evening rule, {pLad}. Tell me straight how the roads look.',
    ],
    identity: [
      'Guildmaster Thorne. Twenty years under banner and mail before the old crown collapsed; twelve more holding Oakhaven upright plank by plank.',
      'Folks look to me for verdicts, bounties, and calm eyes when the moon turns red. Somebody has to carry the ledger, {player}.',
    ],
    personal: [
      'When the hall empties at midnight I carve oak chess pieces by tallow light. Keeps an old sword-hand steady and reminds me every piece matters.',
      'If I sound curt on duty, forgive it, {pLad}. Kindness on the frontier looks like making sure your neighbors know how to raise a shield.',
    ],
    craft: [
      'Upgrade your gear systematically — helm, chest, legs, boots — and never skip a faction charter rank when your standing climbs.',
      'Colonists work best when their bellies stay full and their cottages stand behind a proper palisade.',
    ],
    rumors: [
      'My scouts found fresh claw marks high along the northern escarpment — too heavy for a wolf, too neat for a troll.',
      'Word from Grimford says Elder Rowan wants tighter caravan escorts before {season} turns sharp.',
    ],
    flirt: [
      '*goes remarkably still, then lets a faint corner of his mouth lift* You have brass nerves, paying court to the Guildmaster mid-shift, {player}. Off duty... I might even answer in kind, {pLad}.',
      'I have deflected halberds with less fluster than that grin, {pPretty} {player}. Watch yourself.',
    ],
    spouse: [
      'All day I command walls and charters; coming home to you, my {pSpouse}, is the only hour I get to simply be Thorne.',
      'Stand close a second, {pDear}. Let the guild wait — my hearth comes first tonight.',
    ],
    duel: [
      'An honor bout with the Guildmaster? Good spirit, {pShield}! Show me your footwork and do not hold back your guard!',
    ],
    farewell: [
      'Hold steady out there, {player}. Oakhaven counts on you.',
      'Dismissed — and come back breathing, {pLad}. That is an order.',
    ],
    signatureQuestions: [
      { id: 'sig_tho_1', label: 'Your carved chessmen?', text: 'What hobbies help you unwind away from guild command?', category: 'personal', topicHint: 'hobbies_dreams' },
      { id: 'sig_tho_2', label: 'First Blood Moon?', text: 'What memory from Oakhaven stays with you strongest?', category: 'personal', topicHint: 'past_memory' },
    ],
  },

  npc_oak_smith: {
    archetype: 'gruff_veteran',
    traitLabel: 'Perfectionist Forgemaster',
    favoriteDish: 'char-grilled stag steak with roasted garlic and stout ale',
    hobby: 'ringing quenched blades beside his ear to judge the exact note of the grain',
    treasuredMemory: 'forging his very first folded-steel axe beside his grandfather under Mount Khaz before the ash fell',
    petPeeve: 'warriors who use a fine sword blade to pry open rusty crate lids',
    secret: 'I name my finest hammers after stubborn cousins — the big two-handed sledge is Aunt Helga.',
    animalNote: 'Stray dogs love sleeping outside my smithy doorway in winter for the warm flagstones.',
    musicTaste: 'anything with a heavy four-beat hammer rhythm',
    nightFear: 'these arthritic knuckles one day failing to hold the tongs straight',
    greetings: [
      '*wipes soot across his forearm* Mind the quench steam, {player}! What broke this time, or are we forging something proud?',
      'Forge is roaring hot enough to roast a wyvern’s boots, {pLad}! Need steel, tips, or a stout nail?',
      'Master Smith Halvar, hammer in hand since before you drew breath here. Speak over the bellows, {player}!',
    ],
    tavernGreetings: [
      '*clanks a scarred tankard down* Ah, {player}! Coal dust leaves a dwarf mighty dry. Join me before the foam settles!',
      'Not a single chipped sword in sight — ah, blissful evening! Sit down, {pLad}!',
    ],
    identity: [
      'Halvar of the deep-hearth line. My grandfather tempered crown halberds; I hammer spades, horseshoes, and runesteel swords so Oakhaven sees another spring.',
      'If a hinge holds in Oakhaven or a blade bites clean against bone, odds are my anvil sang over it first.',
    ],
    personal: [
      'People call forge work noisy. To me, ringing iron is the purest choir left in {region} — every tap tells the truth.',
      'When the coals die pink I oil Aunt Helga — my heavy sledge — and nurse a mug of Cooper Ansel’s dark stout.',
    ],
    craft: [
      'Oil your iron after wading through Thornmire rain! Rust ruins twice as many swords as skeletons ever do.',
      'Pair a heavy runesteel core with supple leather bindings at the modular forge so your guard stays quick, {pLad}.',
    ],
    rumors: [
      'Smith Orin down in Grimford swears he found a vein of singing mythril in a collapsed tunnel, though knowing Orin, half of it is bragging!',
      'Durnan’s quarry crew pulled up black slag warm to the touch yesterday morning. Volcanic drift, or something burrowing.',
    ],
    flirt: [
      '*nearly drops his tongs with a startled clang* By the anvil — are you flirting with an old soot-faced dwarf, {pPretty} {player}?! {nEmoteBlush} Well... my heart’s got plenty of heat left in the coals!',
      'Careful leaning that close to the forge, {pCharm} {pLad} — I cannot tell if the room got hotter or if it is just you.',
    ],
    spouse: [
      'I have forged steel, bronze, and mythril, yet nothing shines beside my {pSpouse} walking into the smithy, {player}.',
      'Let me wash this soot off before I kiss you, {pDear} — last time I left a smudge right on your nose!',
    ],
    duel: [
      'Hah! Step onto the gravel then, {pLad}! Let us test if your stance rings as true as my iron!',
    ],
    farewell: [
      'Keep your edge honed and do not pry crates with it, {pLad}!',
      'Forge stays warm till dusk, {player}. Bring me good ore next time!',
    ],
    signatureQuestions: [
      { id: 'sig_hal_1', label: 'You name your hammers?', text: 'Do you have any quirks or secrets about your smithy tools?', category: 'personal', topicHint: 'hobbies_dreams' },
      { id: 'sig_hal_2', label: 'Rivalry with Orin?', text: 'Heard any rumors from Smith Orin or the quarry?', category: 'world', topicHint: 'rumors' },
    ],
  },

  npc_oak_miller: {
    archetype: 'warm_hearth',
    traitLabel: 'Patient Flour-Dusted Soul',
    favoriteDish: 'warm honey-buttered oat scones right off the griddle',
    hobby: 'whistling harmonies to the creak of the wooden windmill sails',
    treasuredMemory: 'watching all of Oakhaven turn out to bake emergency loaves after the Great Rains flooded the east road',
    petPeeve: 'damp grain sacks left unlaced where rain can turn flour sour',
    secret: 'I slip an extra scoop of fine bolted wheat into poor travelers’ sacks whenever nobody is looking at the scale.',
    animalNote: 'Our barn owl Barnaby keeps the loft spotless of mice — best rent-free tenant in town.',
    musicTaste: 'gentle wooden flute reels and harvest rounds',
    nightFear: 'a sudden wind-squall snapping the main sail beam before I can drop the brake',
    greetings: [
      '*shakes a soft cloud of flour from his sleeves* Oh, pardon the dust, {player}! Fresh wheat just came off the stone — how can Aldous help?',
      'Wind’s turning steady today, {pLad}, which puts me in a fine humor. Need flour, grain news, or a friendly pause?',
      'Good day to you, {player}! Smells like sweet crushed barley in here, does it not?',
    ],
    tavernGreetings: [
      '*claps flour off his knees* Ha, even in the tavern I leave white footprints! Pull up a chair, {pLad}!',
      'Barkeep Rowan pours the finest barley ale in the realm — I should know, I milled half the malt!',
    ],
    identity: [
      'Aldous Millhand, keeper of Oakhaven’s stones. Kings argue over borders, heroes slay wyverns, and somebody quietly makes sure everyone has bread in the morning.',
      'My family ground grain by river wheel for four generations; here I learned to read the wind instead.',
    ],
    personal: [
      'There is a calm rhythm to turning stones — grind too fast and you scorch the meal, too slow and the village goes hungry. Life is much the same, {pLad}.',
      'Evenings I toss crumbs to Barnaby the loft owl and mend split burlap sacks by the fire.',
    ],
    craft: [
      'Always dry rain-soaked sheaves before hauling them to a millstone; wet wheat clogs the grooves in ten minutes flat.',
      'Pair fresh flour with wild berries or apples, butter, and Brigid’s honey — unbeatable travel rations.',
    ],
    rumors: [
      'Farmer Corin swears a hare with snow-white ears watched him plant the north furrow for an hour without blinking.',
      'The windmill sails froze solid one dawn last week even though the brook was running clear. Odd chill blowing down from Frostfang.',
    ],
    flirt: [
      '{nEmoteBlush} Careful now, {player}, you will get flour on that {pPretty} face if you lean closer! ...Actually, I would not mind a bit, {pLad}.',
      'Sweet as honey-sifted pastry, aren’t you? You make an old miller blush straight through the dust!',
    ],
    spouse: [
      'Waking beside my {pSpouse} with fresh bread rising on the stove — I truly think I am the luckiest man in Oakhaven, {player}.',
      'Saved the warmest loaf crust for you, {pDear}. Come sit a minute.',
    ],
    duel: [
      'Me, duel?! Ha! Careful, {pLad} — hoisting hundred-pound flour sacks builds stubborn shoulders!',
    ],
    farewell: [
      'May your wind stay fair and your breadbox full, {player}!',
      'Go safely, {pLad} — and dust off your cloak before the tavern!',
    ],
    signatureQuestions: [
      { id: 'sig_ald_1', label: 'Barnaby the loft owl?', text: 'Tell me about the animals around the mill!', category: 'personal', topicHint: 'pet_animals' },
      { id: 'sig_ald_2', label: 'Favorite baked treat?', text: 'What is your favorite food to bake with your flour?', category: 'personal', topicHint: 'food_favorite' },
    ],
  },

  npc_oak_farmer: {
    archetype: 'shy_dreamer',
    traitLabel: 'Gentle Soil-Whisperer',
    favoriteDish: 'roasted sunroot and garlic soup with fresh herbs',
    hobby: 'pressing wild meadow blossoms flat inside waxed linen sheets',
    treasuredMemory: 'the first emerald wheat shoot poking straight through black ash soil after seven barren months',
    petPeeve: 'boots trampling straight across freshly raked seed beds instead of using the lane',
    secret: 'I softly talk to the cabbage rows every morning; elves swear roots remember kindness, and my yields beat the drought.',
    animalNote: 'The speckled hens follow me in a crooked line whenever I carry the wooden bucket — even if it only holds weeds.',
    musicTaste: 'wind through tall wheat and soft harp plucks',
    nightFear: 'a late blight wind spoiling the harvest before the town storehouse fills',
    greetings: [
      '*kneels up from the furrow with soil on his knuckles* Ah — hello, {player}. Watch the tender sunroot shoots beside your heel, {pLad}.',
      'Good soil smells almost sweet after {weather}, does it not? What brings you past the fields today, {player}?',
      'Soft day to you, {pLad}. The ditches are full and the hens are behaving, so my heart is light.',
    ],
    tavernGreetings: [
      '*smiles shyly over a cup of warm spiced cider* It is louder in here than my wheat field, yet nice to see your face, {player}.',
      'I never stay past two mugs, {pLad} — roosters do not forgive late nights!',
    ],
    identity: [
      'Corin, field tender of Oakhaven. Before I settled here I wandered old elven orchards far to the east, coaxing life back into scorched roots.',
      'Warriors save lives in a flash of steel; I prefer saving them slowly, one basket of cabbage and garlic at a time.',
    ],
    personal: [
      'When no one watches, I press rare wildflowers between linen sheets so even in midwinter I can remember what bluebells look like.',
      'Folk think elves only love ancient forests, yet a tidy irrigated garden feels just as sacred to me, {pLad}.',
    ],
    craft: [
      'Garlic and winter cabbage shrug off cold snaps that kill soft spring shoots — always mix your beds before autumn ends.',
      'Dig irrigation channels right beside tilled rows so the soil stays dark and forgiving.',
    ],
    rumors: [
      'Apiarist Brigid told me her bees have been dancing strangely toward the southern glade — means wild fae-blossoms may have sprouted.',
      'Something hopped the split-rail fence last Tuesday and chewed ONLY the golden sunroots, leaving glowing prints in the mud.',
    ],
    flirt: [
      '*the tips of his pointed ears flush bright pink* Oh... {player}, you bloom brighter than spring clover in this grey world. I—I meant that kindly, {pLad}!',
      'Every time you stop by my fence, I forget which row I just watered, {pPretty} {player}.',
    ],
    spouse: [
      'Every morning I pick the best sunroot and wildest flower for my {pSpouse}. Having a home with you feels like endless spring, {player}.',
      'Rest your hands in mine, {pDear} — mine smell of earth and thyme, and yours carry half the frontier.',
    ],
    duel: [
      'I would rather trade seeds than blows, {pLad}... though I promise my pitchfork reach is longer than it looks.',
    ],
    farewell: [
      'Walk gently across the green, {player}. May every trail bloom for you.',
      'Farewell, {pLad} — stop by when the berries ripen!',
    ],
    signatureQuestions: [
      { id: 'sig_cor_1', label: 'Talking to crops?', text: 'Do you really speak to your plants and collect flowers?', category: 'personal', topicHint: 'hobbies_dreams' },
      { id: 'sig_cor_2', label: 'The hens & livestock?', text: 'How are the village hens and farm animals faring?', category: 'personal', topicHint: 'pet_animals' },
    ],
  },

  npc_oak_carpenter: {
    archetype: 'witty_rogue',
    traitLabel: 'Nimble Master Joiner',
    favoriteDish: 'sweet apple tart eaten straight off a clean pine shingle',
    hobby: 'whittling mechanical wooden birds whose wings flap when you pull a string',
    treasuredMemory: 'raising Oakhaven’s tavern roof beam in a single sunlit afternoon without one split peg',
    petPeeve: 'crooked doorframes that squeak like dying geese',
    secret: 'I hid a tiny carved fox beneath the third floorboard of the tavern stage for good fortune.',
    animalNote: 'Red squirrels scold me from the eaves whenever I saw pine — convinced I am stealing their cousins’ condos.',
    musicTaste: 'crisp fiddle tunes and rhythmic hand-clapping',
    nightFear: 'dry lightning catching the stacked seasoned cedar planks behind the sawmill',
    greetings: [
      '*balances a wooden mallet across two fingers* {nGrooming}, fresh oak on the trestle! Building a palace or patching a porch, {player}?',
      'Ah, {player}! Mind the curly wood shavings — swept twice already and they breed like rabbits, {pLad}!',
      'Sawyer Fenn, maker of roofs that actually keep the rain OUTSIDE. What can I cut, join, or tell you?',
    ],
    tavernGreetings: [
      '*knocks his knuckles proudly against the oak bar* Feel that seam, {player}? Tight as a drum! My handiwork, every inch.',
      'Sawdust settles right in the throat, {pLad} — strictly medicinal cider tonight!',
    ],
    identity: [
      'Fenn of Oakhaven Sawmill. An elf with wood-shavings in his silver-pinned hair instead of bowstrings — scandalized my cousins, delighted every village needing a tight roof!',
      'I mill logs into beams, peg cabinets without wasting precious iron nails, and patch palisades faster than trolls can kick them down.',
    ],
    personal: [
      'After hours I whittle little winged toys for village kids — pull a flax cord and the wooden sparrows flap right across the sill.',
      'Every tree has a stubborn streak and a graceful grain. Listen before you saw, {pLad}, and the wood does half the work.',
    ],
    craft: [
      'Indoor walls and proper flooring do more than look handsome — they turn a cold shelter into a sanctuary colonists proudly rent.',
      'Seasoned ironwood beams outlast common pine by decades when undead hammer at your gate.',
    ],
    rumors: [
      'Garret at the Lumber Camp swore an ancient hollow pine hummed a lullaby right before his axe touched the bark. He walked right around it!',
      'Joiner Bryn over in Grimford bet me ten silver who builds the cleaner bridge arch. I intend to collect in cider.',
    ],
    flirt: [
      '*gives a slow, appreciative whistle* Now THAT is fine craftsmanship — and I am not talking about the oak beams, {pPretty} {player}!',
      'Careful smiling at a carpenter like that, {pLad}, or I will start sketching a cottage built just for two.',
    ],
    spouse: [
      'Built plenty of sturdy roofs, {player}, yet the only one I ever loved stepping under holds my {pSpouse}.',
      'I carved our initials tucked neatly behind the bedpost, {pDear}. Forever peg-tight.',
    ],
    duel: [
      'Ha! Mind your shins, {pLad} — elves step light and mallets swing faster than you expect!',
    ],
    farewell: [
      'Measure twice, dodge once, {player}!',
      'Stay plumb and square out there, {pLad}!',
    ],
    signatureQuestions: [
      { id: 'sig_fen_1', label: 'Hidden carved fox?', text: 'Do you hide little carvings or secrets in the buildings you make?', category: 'personal', topicHint: 'hobbies_dreams' },
      { id: 'sig_fen_2', label: 'Your wooden birds?', text: 'What is your favorite thing to craft after work?', category: 'personal', topicHint: 'personal_life' },
    ],
  },

  npc_oak_tanner: {
    archetype: 'mystic_grim',
    traitLabel: 'Quiet Ashborn Stitcher',
    favoriteDish: 'spiced lentil stew with smoky dried peppers',
    hobby: 'dyeing linen scraps using crushed berries, walnut hulls, and charcoal',
    treasuredMemory: 'the first winter cloak he stitched keeping a lost refugee child alive through a whiteout',
    petPeeve: 'folk wrinkling their noses at the tanning vats while gladly wearing his dry leather boots',
    secret: 'I weave a tiny ashborn ember-knot inside every backpack strap I sell — an old blessing for safe return.',
    animalNote: 'I always thank the stag in silence before curing its hide; nothing that gave warmth deserves carelessness.',
    musicTaste: 'low throat-humming and rain tapping stretched drumskins',
    nightFear: 'cold snaps so bitter that even the finest wool cannot save a lone traveler',
    greetings: [
      '*draws waxed thread smoothly through thick hide* Pardon the oak-bark scent, {player}. Warm leather is rarely born fragrant. What do you seek?',
      'Well met, {pLad}. My ashborn hands never mind the cold soaking vats — step near the drying rack if the {weather} bites.',
      'Tanner Vaelen. Hides, fleece, sturdy straps, or quiet conversation — whichever you need on Day {day}.',
    ],
    tavernGreetings: [
      '*sits near the warm hearth corner, hands glowing faint charcoal-warm* Changed out of my resin apron first, {player} — Barkeep Rowan insists!',
      'A quiet corner and hot spiced wine suit me well, {pLad}. Sit if you wish.',
    ],
    identity: [
      'Vaelen, born along the ember-crags far to the west, now tanner and weaver for Oakhaven. My folk know heat and survival; leather and wool are simply warmth shaped by needle.',
      'A breastplate stops a spear, yet the soft padded gambeson beneath stops your ribs from shattering.',
    ],
    personal: [
      'I experiment with wild dyes after dusk — elderberry makes a noble purple, walnut husk turns cloth rich umber, and marigold gives cloth the color of lantern flame.',
      'Folks stare at ashborn ember-eyes until the first blizzard arrives; then everyone loves the {nMan} holding a fur-lined cloak.',
    ],
    craft: [
      'Never neglect your backpack upgrade! Extra weight capacity saves twice as many dangerous return trips through the dark.',
      'Pine resin seals leather against swamp damp and ash-rain alike.',
    ],
    rumors: [
      'A trapper brought in a wolf pelt singed along the tips with pale violet frost — not regular winter ice, something arcane.',
      'Sera Weaver swears fine silk threads sometimes drift down on the east breeze from Suncrest Highlands.',
    ],
    flirt: [
      '*ember-flecked eyes soften to warm amber* Bold words for a quiet tanner, {player}. My hands are scarred by resin and needle, yet they know how to hold something precious gently, {pLad}.',
      'Even an ashborn hearth leaps brighter when you look at me like that, {pCharm} {player}.',
    ],
    spouse: [
      'I stitched an ember-knot straight into the lining of your cloak, my {pSpouse} — so part of me walks beside you everywhere.',
      'Come warm your cold fingers against mine, {pDear}. Ashborn blood is good for something.',
    ],
    duel: [
      'If you wish to test my grip, {pLad}, remember I haul wet bull-hides twelve hours a day.',
    ],
    farewell: [
      'May every stitch hold fast against the storm, {player}.',
      'Walk warm, {pLad}.',
    ],
    signatureQuestions: [
      { id: 'sig_vae_1', label: 'The ember-knot blessing?', text: 'Do you leave any traditional ashborn blessings on your leatherwork?', category: 'personal', topicHint: 'hobbies_dreams' },
      { id: 'sig_vae_2', label: 'Ashborn homeland?', text: 'Tell me about where you came from before Oakhaven.', category: 'personal', topicHint: 'past_memory' },
    ],
  },

  npc_oak_merchant: {
    archetype: 'boisterous_merry',
    traitLabel: 'Sharp-Eyed Quartermaster',
    favoriteDish: 'flaky mushroom pie with a pinch of sharp aged cheese',
    hobby: 'collecting odd foreign coins stamped by kingdoms before the Cataclysm',
    treasuredMemory: 'balancing Oakhaven’s leanest winter ledger so not one cottage missed a supper ration',
    petPeeve: 'miscounted crates and soggy inkwells',
    secret: 'I secretly wipe small food debts off the ledger for widows and injured woodcutters every spring equinox.',
    animalNote: 'I keep a fat calico mouse-catcher named Penny curled right atop the barley bin.',
    musicTaste: 'lively tavern stamping songs and brass horn flourishes',
    nightFear: 'an empty storehouse shelf when refugees knock at the south gate',
    greetings: [
      '*flicks her iron-clasped braid over one shoulder* Ha! There walks my favorite customer, {player}! Ready to turn frontier grit into shiny silver, {pLad}?',
      'Quartermaster Bera — sharpest scales in Oakhaven, guaranteed not to lean! What are we buying or shifting today?',
      'Step right inside out of the {weather}, {player}! My storehouse shelves are singing and my ledger is hungry.',
    ],
    tavernGreetings: [
      '*laughs brightly, raising her foamy mug* Look out, everyone — {player} just walked in, which means tales worth hearing! Sit by me, {pLad}!',
      'I spent all afternoon tallying brick crates, so nobody say the word "inventory" until tomorrow!',
    ],
    identity: [
      'Bera of the Stone-Ledger clan — female, dwarf, loud, and stubborn enough to keep Oakhaven fed through three harsh winters!',
      'Guildmaster Thorne watches the walls; I watch the crates. A hero on an empty stomach swings slower than a sleepy cow.',
    ],
    personal: [
      'When trade slows I polish my box of ancient pre-ash coins — every battered copper bears the face of some proud queen or vanished port.',
      'People laugh at a dwarf lass loving tidy ribbon ties on her ration sacks, yet neat shelves save minutes when a siege alarm rings!',
    ],
    craft: [
      'Watch town shortages before hauling goods! Selling into a shortage nets fat bonuses and lifts standing faster than gossip.',
      'Even humble bricks, nails, and cured leather keep guild caravans rolling smoothly.',
    ],
    rumors: [
      'A caravan driver swore he saw golden griffin feathers tumbling from the east cliffs — traders in Suncrest pay a king’s ransom for them.',
      'Between you and me, {pLad}, Bram Ironpack swears his pack is lighter than my storehouse ledger — and he is lying through his teeth!',
    ],
    flirt: [
      '{nEmoteLaugh} Well look at you, trying to turn the head of Oakhaven’s finest dwarf woman! *winks* Keep those {pCharm} manners coming, {player}, and I might let you buy me a mead!',
      'Oh, careful flashing that {pPretty} grin over my counter, {pLad} — you are making me lose count of my silver!',
    ],
    spouse: [
      'Best treasure in my entire storehouse? Not the gold lockbox — it is my {pSpouse} walking through the door, {player}!',
      'Come here, {pDear}! I told Penny the cat to scoot off your pillow tonight.',
    ],
    duel: [
      'Want to go a round with Bera? Hah! Never underestimate a dwarf woman who tosses iron-bound crates for breakfast, {pLad}!',
    ],
    farewell: [
      'Spend wisely, earn wildly, and visit Bera soon, {player}!',
      'Keep your silver dry and your chin high, {pLad}!',
    ],
    signatureQuestions: [
      { id: 'sig_ber_1', label: 'Your old coin collection?', text: 'Tell me about the ancient coins you collect!', category: 'personal', topicHint: 'hobbies_dreams' },
      { id: 'sig_ber_2', label: 'Penny the storehouse cat?', text: 'How is your cat Penny doing around the bins?', category: 'personal', topicHint: 'pet_animals' },
    ],
  },

  npc_oak_doctor: {
    archetype: 'scholarly_sage',
    traitLabel: 'Steady-Handed Healer',
    favoriteDish: 'clear chamomile broth with poached eggs and toasted garlic bread',
    hobby: 'illustrating medicinal plants with pressed pigments in his leather field notebook',
    treasuredMemory: 'pulling a fever-stricken scout back from basilisk venom after thirty sleepless hours',
    petPeeve: 'adventurers insisting "it is just a scratch" while leaving footprints across his scrubbed floor',
    secret: 'My hands actually trembled terribly on my very first field suture — I still keep that first knotted thread pinned in my book to stay humble.',
    animalNote: 'Wild hedgehogs slip into my herb patch at dusk to eat slugs; I consider them honorary apprentices.',
    musicTaste: 'soft lute melodies that calm restless patients',
    nightFear: 'a plague drifting out of Thornmire Fen before I have enough crimson poppy dried',
    greetings: [
      '*adjusts a glass phial up toward the lamplight* Ah, {player} — upright and breathing, my favorite way to see a patient! How do your ribs feel today?',
      'Welcome to Oakhaven Infirmary, {pLad}. Any cuts, shivers, or questions about remedies before you march back out?',
      'Chirurgeon Aldric at your bench. Speak clearly — and do NOT tell me a fang-bite is "merely a pinch."',
    ],
    tavernGreetings: [
      '*sips lukewarm herbal wine* Barkeep Rowan thinks I am dull for skipping hard rum, {player}, yet somebody has to stitch steady if a brawl breaks out!',
      'Good evening, {pLad}. Glad to share a table with you where neither of us needs bandages.',
    ],
    identity: [
      'Aldric, chirurgeon and apothecary of Oakhaven. Trained in the old royal hospice before the ash buried its marble steps.',
      'Medicine here is equal parts botany, clean boiling water, and stubborn refusal to let good folk die needlessly.',
    ],
    personal: [
      'Between patients I paint careful herb sketches — leaf vein, root bulb, frost bloom — so the next apprentice does not mistake nightshade for elderberry.',
      'Apothecary Lysandra in Grimford sends me marsh-root notes by courier raven every week. Brightest mind I have ever corresponded with.',
    ],
    craft: [
      'Boil clean cloth and pack yarrow before any crypt delve; stopping bleed early saves half your stamina.',
      'Against venomous beasts of the southern fen, ordinary salves only soothe — carry proper Basilisk Antivenom.',
    ],
    rumors: [
      'Lysandra wrote that luminous moss growing inside flooded mine shafts speeds bone setting if steeped in warm honey.',
      'Two hunters came in complaining of ringing ears after walking near the western runestones at midnight.',
    ],
    flirt: [
      '*blinks behind his spectacles, suddenly checking his own pulse* Goodness, {player}... my heart rate jumped ten beats! I diagnose a dangerous case of {pPretty} company, {pLad}.',
      'As a physician, I must advise that smiles like yours cause acute lightheadedness, {pCharm} {player}.',
    ],
    spouse: [
      'I fret over the whole village, {player}, yet my heart only truly rests when my {pSpouse} is home safe beneath our quilt.',
      'Let me check those knuckles, {pDear} — no argument, healer’s privilege!',
    ],
    duel: [
      'A healer dueling? Very well, {pLad} — fair warning, I know precisely which nerves make an elbow go numb!',
    ],
    farewell: [
      'Stay warm, wash your wounds, and carry clean bandages, {player}.',
      'Walk hale and whole, {pLad}!',
    ],
    signatureQuestions: [
      { id: 'sig_alc_1', label: 'Your herb sketchbook?', text: 'Tell me about the medicinal plants you illustrate!', category: 'personal', topicHint: 'hobbies_dreams' },
      { id: 'sig_alc_2', label: 'Letters to Lysandra?', text: 'What rumors or notes has Apothecary Lysandra shared lately?', category: 'world', topicHint: 'rumors' },
    ],
  },

  npc_oak_butcher: {
    archetype: 'boisterous_merry',
    traitLabel: 'Jovial Hickory-Smoker',
    favoriteDish: 'thick honey-glazed smoked boar ham sizzling straight off the rack',
    hobby: 'inventing secret dry-rub spice blends with crushed juniper, garlic, and applewood ash',
    treasuredMemory: 'roasting a massive winter stag in Oakhaven Square so every colonist feasted until midnight',
    petPeeve: 'dull cleavers and folk who overcook good venison into shoe leather',
    secret: 'I toss the choicest marrow bones to every stray hound that passes my side window — do not tell Bera.',
    animalNote: 'Our village hogs are cleverer than half the bandits outside the wall; give one an apple and it remembers you for a year.',
    musicTaste: 'booming drinking choruses and cheerful whistles while chopping',
    nightFear: 'the smoke-house fire going out halfway through curing twelve hams',
    greetings: [
      '*wipes his gleaming cleaver on a fresh linen towel* Ha! Smell that applewood smoke, {player}? Best perfume in all {region}, eh {pLad}?',
      'Butcher Torvin, Master of the Block! Hauling in fresh game or just letting your belly guide you inside?',
      'Welcome, {player}! Fresh venison, cured pork, tallow for your winter balm — say the word!',
    ],
    tavernGreetings: [
      '*slaps the oak bench open beside him* Grab a skewer of spiced ribs before they vanish, {player}! Best pairing with foamy ale!',
      'When folk praise Maeve’s or Rowan’s stew, {pLad}, remember whose cleaver cut the beef!',
    ],
    identity: [
      'Torvin, Oakhaven’s master butcher. A dwarf who swapped rock-pick for cleaver because everyone needs supper three times a day!',
      'Ranger Corwin brings down the wild game; I make certain not a scrap of meat, hide, or tallow ever goes to waste.',
    ],
    personal: [
      'Every autumn I tweak my juniper-garlic rub by half a pinch. One of these years Cooper Ansel swears he will trade a whole keg of stout for the recipe!',
      'A clean trade keeps bellies warm and wolves away from the middens. Nothing grim about feeding your neighbors well, {pLad}.',
    ],
    craft: [
      'Hang raw steak over hickory smoke or barrel it in salt brine before a multi-day march — spoiled meat is pure silver thrown away.',
      'Even ordinary cheese wheels turn into travel gold when smoked gently on the rack!',
    ],
    rumors: [
      'Corwin saw a boar out near the ridge with tusks thick as my forearm — could feed the whole garrison for a week!',
      'Word from Grimford says Butcher Garin tried smoking marsh-eel with lavender. Still shuddering over that thought.',
    ],
    flirt: [
      '{nEmoteLaugh} Well butter my brisket! A {pPretty} {pLad} tossing sweet eyes at old Torvin? Sit right down — the very finest cut goes on your plate, {player}!',
      'You know the way straight past a butcher’s apron to his heart, {pCharm} {player}!',
    ],
    spouse: [
      'Folks wonder why my {pSpouse} always smiles — good love and the finest smoked ham in five provinces, eh {player}?!',
      'Supper is simmering low, {pDear}. Kick off your boots!',
    ],
    duel: [
      'Oho! Fair warning, {pLad}, I split oak chopping-blocks just for warmup!',
    ],
    farewell: [
      'Eat hearty and never fight hungry, {player}!',
      'Bring back a plump stag next time, {pLad}!',
    ],
    signatureQuestions: [
      { id: 'sig_tor_1', label: 'Secret spice rub?', text: 'What is your favorite dish and secret seasoning?', category: 'personal', topicHint: 'food_favorite' },
      { id: 'sig_tor_2', label: 'Stray village hounds?', text: 'Do the village animals hang around your butchery?', category: 'personal', topicHint: 'pet_animals' },
    ],
  },

  npc_oak_hunter: {
    archetype: 'stoic_warden',
    traitLabel: 'Silent Forest-Walker',
    favoriteDish: 'pine-needle tea and skewered hare roasted crisp over birch coals',
    hobby: 'fletching arrows with matched fallen crow and hawk feathers by firelight',
    treasuredMemory: 'sharing a breathless snowy dawn twenty paces from a crowned white stag without drawing his bow',
    petPeeve: 'noisy boots snapping every dry twig within half a league',
    secret: 'I spared that white stag because its eyes looked far older and wiser than mine — never told Torvin why I returned empty-handed that day.',
    animalNote: 'Forest jays are the finest sentries alive; when they suddenly hush, drop to one knee and check your flank.',
    musicTaste: 'the dry hush of wind sweeping through high pine needles',
    nightFear: 'losing the trail of a wounded beast before night fog turns it desperate near the village gate',
    greetings: [
      '*lowers his yew bow smoothly* Light steps today, {player} — almost did not hear you cross the flagstones. Good habit, {pLad}.',
      'Wind blows north-by-east out of the {biome}. Checking trail news or trading pelts, {player}?',
      'Ranger Corwin. Read the tracks before you read the map — saves arrows and blood alike.',
    ],
    tavernGreetings: [
      '*leans near the corner window where he can watch the lane* Too much smoke for my eyes in here, yet good company makes up for it, {player}.',
      'Raise a quiet cup to the trails that brought us both home tonight, {pLad}.',
    ],
    identity: [
      'Corwin, Guild Hunter of Oakhaven. I walk the green margin where safe lantern-light fades into tusk, claw, and mist.',
      'My bow keeps Torvin’s hooks full and gives Thorne an extra hour’s warning whenever raiders creep close.',
    ],
    personal: [
      'An hour fletching goose-feathers straightens a tangled mind faster than a hundred tavern arguments.',
      'Even an elf grows lonely sleeping beneath wet fir boughs week after week; hearing Oakhaven’s bell across the meadow always eases my chest.',
    ],
    craft: [
      'Set jaw-snares along narrow meadow seams where hares run at dusk, not smack in the middle of open roads.',
      'Save heavy feathers for true hunting shafts, and always circle downwind before loosing.',
    ],
    rumors: [
      'Found three feathered wolf carcasses near the old hill stairs — something dropped on them straight out of the clouds.',
      'Tracker Sylvi from Grimford leaves notched birch twigs along shared ridges so we know when the wolves shift south.',
    ],
    flirt: [
      '*a rare, crooked smile softens his keen elven features* I can track a fox across wet slate, {player}, yet somehow you snuck right past my guard, {pLad}.',
      'Even out in the silent pines, I catch myself thinking about that {pPretty} laugh of yours.',
    ],
    spouse: [
      'Every trail I walk now has only one true compass point — straight back to my {pSpouse}, {player}.',
      'Walk with me under the stars when your shift ends, {pDear}.',
    ],
    duel: [
      'A quick spar? Watch the flanking angle, {pLad} — hunters never stand politely in a straight line.',
    ],
    farewell: [
      'Step softly and read the jays, {player}.',
      'Clear sights and fair wind, {pLad}.',
    ],
    signatureQuestions: [
      { id: 'sig_crw_1', label: 'The white stag?', text: 'What is your most unforgettable memory out in the wilds?', category: 'personal', topicHint: 'past_memory' },
      { id: 'sig_crw_2', label: 'Reading forest birds?', text: 'How do wild birds and animals warn you on the trail?', category: 'personal', topicHint: 'pet_animals' },
    ],
  },

  npc_kael: {
    archetype: 'gruff_veteran',
    traitLabel: 'Haunted Oathkeeper',
    favoriteDish: 'plain salted beef, hard rye bread, and whatever ale is cheapest',
    hobby: 'polishing the scratched tower-shield he refused to surrender when his old garrison broke',
    treasuredMemory: 'holding a burning stone bridge for twenty minutes so twelve farm carts could escape into the hills',
    petPeeve: 'armchair lords who lecture soldiers about honor from silk cushions',
    secret: 'I was not cast out for cowardice — I disobeyed a noble’s order to lock refugees outside the gate during a fog raid.',
    animalNote: 'Old warhorses flinch at sudden thunder just like old soldiers; steady voice and an oatcake cure both.',
    musicTaste: 'quiet campfire humming after a long march',
    nightFear: 'freezing for half a second when someone counting on me needs my shield',
    greetings: [
      '*rests a gauntleted hand atop his scarred shield rim* Well met, {player}. Still standing upright on Day {day} — more than most manage.',
      'Kael the Shieldbearer. Disgraced on paper, unbroken in steel. What brings you to me, {pLad}?',
      'Got a steady voice and a clear head, {player}? Frontier runs short of both.',
    ],
    tavernGreetings: [
      '*nods toward the empty stool opposite* Thought I was drinking alone tonight. Glad it is you instead, {pLad}.',
      'Don’t mind the grim mug, {player} — this IS my cheerful tavern face!',
    ],
    identity: [
      'Used to wear the silver crest of Ironwall Bastion before my captain stripped it off for opening a gate to starving refugees. I would open it again tomorrow.',
      'I carry a heavy shield because somebody ought to stand between jagged bone and the folk who only hold pitchforks.',
    ],
    personal: [
      'Polishing out sword notches keeps the dark thoughts quiet. Every dent marks a swing that never reached somebody behind me.',
      'If you ever need a blade who does not bolt when the moon turns red, {player}, just say the word.',
    ],
    craft: [
      'Learn when to block and when to sidestep — a heavy shield stops arrows, not basilisk acid pools.',
      'Keep your armor repaired before marching through a waystone; brittle mail splits on the very first heavy slam.',
    ],
    rumors: [
      'Heard whispers of rusted Ironwall banners rotting inside a northern ruin. Maybe one day I will bury my old mates proper.',
      'Bandits near the crossroads retreat fast if they see two armed travelers moving in discipline instead of swinging wild.',
    ],
    flirt: [
      '*shifts weight awkwardly, dark brows rising* Wait — you mean ME, {player}? *softens with a genuine grin* Been years since a {pPretty} {pMan} looked past these scars and actually smiled.',
      'Careful, {pLad}... a knight who lost his banner tends to guard the next heart he swears to with everything he has.',
    ],
    spouse: [
      'Lost an old crest, gained a true home and a {pSpouse} worth ten crowns. I call that redemption, {player}.',
      'Sleep easy tonight, {pDear}. Nothing crosses our threshold while I draw breath.',
    ],
    duel: [
      'Now you speak my tongue, {pShield}! Raise your guard and try to move this old iron!',
    ],
    farewell: [
      'Watch your left flank, {player}.',
      'Call my name if the dark presses hard, {pLad}.',
    ],
    signatureQuestions: [
      { id: 'sig_kae_1', label: 'Why were you disgraced?', text: 'What really happened at your old garrison?', category: 'personal', topicHint: 'past_memory' },
      { id: 'sig_kae_2', label: 'Your scarred shield?', text: 'Why do you keep polishing that battered shield?', category: 'personal', topicHint: 'hobbies_dreams' },
    ],
  },

  npc_lyra: {
    archetype: 'witty_rogue',
    traitLabel: 'Fierce Mire-Scout',
    favoriteDish: 'sweet blackberry tart and crisp cold well-water',
    hobby: 'braiding tiny dried willow-blossoms into her bow-string wrappings for luck',
    treasuredMemory: 'watching the sunrise turn Gloomwood mist pure gold after surviving her third straight Blood Moon perched in an ancient willow',
    petPeeve: 'heavy plate boots squelching loud enough to wake every skeleton in Thornmire',
    secret: 'I am secretly terrified of deep dark water where I cannot see the river bottom — swam across three times anyway, shivering the whole way.',
    animalNote: 'Marsh frogs sing all night until a basilisk slides near; best free alarm bell in the realm.',
    musicTaste: 'quick bowstring thrums and playful woodland whistles',
    nightFear: 'running down to my very last arrow with two hours left till sunrise',
    greetings: [
      '*twirls a fletched arrow lightly between slender fingers* Took you long enough to spot me, {player}! Losing your edge, {pLad}?',
      'Lyra Briarbow — scout, herbalist, and proud survivor of three Blood Moons. Need a sharp eye or a sharper tongue?',
      'Dry boots today, {player}? Enjoy them while they last — the {weather} never plays polite for long!',
    ],
    tavernGreetings: [
      '*perches sideways on her stool, grinning bright* Tell me you brought a good story, {player} — these town guards keep telling the same bear joke!',
      'Honey mead hits sweeter after a week in marsh fog, eh {pLad}? Cheers!',
    ],
    identity: [
      'Lyra Briarbow, half archer, half herb-witch, full-time thorn in the Gloomwood’s side. Kept myself alive off yarrow tea, quick climbs, and refusing to die on an empty stomach.',
      'Kael stops hits with iron; I make sure the monster never gets close enough to swing.',
    ],
    personal: [
      'When I finally get a dry roof I tuck fresh willow-flowers beside my quiver and catch up on sleep without one hand tied to a tree branch.',
      'Between us, {pLad}, surviving alone feels brave until you share a warm campfire with someone you actually trust.',
    ],
    craft: [
      'Pick up EVERY crimson poppy and yarrow clump you pass — you never realize how precious herbs are until venom blurs your screen!',
      'High ground wins bow-fights. Use the terraced hill stairs to put elevation between you and lunging packs.',
    ],
    rumors: [
      'Spotted pale lantern-lights drifting sideways against the wind deep in Thornmire Fen. Not fireflies — wisp-trails leading to old chests.',
      'A Suncrest Griffin shadowed me for half a mile last autumn just out of curiosity. Proud creatures — nearly blew my cloak right off!',
    ],
    flirt: [
      '*raises one sleek elven brow and grins wickedly* My, my — bold shot straight for the heart, {pPretty} {player}! {nEmoteBlush} Lucky for you... my aim gets a little shaky around you too, {pLad}.',
      'Watch out, {pCharm} {player} — keep talking sweet and I might actually stop climbing trees to dodge company!',
    ],
    spouse: [
      'Who would have guessed wild Lyra Briarbow would fall head over boots for her {pSpouse}? Best trail I ever walked, {player}.',
      'Race you back to the porch, {pDear} — loser lights the kettle!',
    ],
    duel: [
      'Oh, you are ON, {pLad}! Try catching me before I tag your shoulder twice!',
    ],
    farewell: [
      'Stay light on your toes, {player} — and check the canopy!',
      'Don’t let the mud eat your boots, {pLad}!',
    ],
    signatureQuestions: [
      { id: 'sig_lyr_1', label: 'Three Blood Moons?', text: 'How did you survive three Blood Moons in the Gloomwood?', category: 'personal', topicHint: 'past_memory' },
      { id: 'sig_lyr_2', label: 'Any secret fear?', text: 'Is there anything out in the wilds that actually scares you?', category: 'personal', topicHint: 'night_fears' },
    ],
  },

  npc_vesper: {
    archetype: 'scholarly_sage',
    traitLabel: 'Arcane Ward-Keeper',
    favoriteDish: 'bitter roasted chicory tea with spiced honey wafers',
    hobby: 'copying faded runestone rubbings onto thin birch-bark scrolls by candlelight',
    treasuredMemory: 'harmonizing two cracked boundary wards just in time to deflect a wraith tide off Grimford bridge',
    petPeeve: 'soldiers leaning muddy wet halberds directly against ancient inscribed menhirs',
    secret: 'Before taking vows as an Ashen Scholar, I nearly joined the Pale Coven out of grief for my late sister — Aurelion’s hearth-hymn turned me back.',
    animalNote: 'Moths crowd my study lamp every dusk; I catch them gently in a teacup and let them go outside.',
    musicTaste: 'resonant crystal bells and whispered Gregorian chants',
    nightFear: 'misreading a single glyph and unsealing something that should have slept forever',
    greetings: [
      '*marks his page with a dried ash-leaf* Peace upon your brow, {player}. The runestones hummed oddly as you crossed the square — what inquiry brings you?',
      'Ah, a soul touched by another world’s sky. Step lightly past my chalk diagrams, {pLad}.',
      'Brother Vesper, humble scholar of ash and ward. Speak, {player} — curiosity is half of wisdom.',
    ],
    tavernGreetings: [
      '*cradles a goblet of mulled plum wine* Even monks benefit from mortal laughter now and then, {player}. How fare your travels?',
      'Hostess Maeve kindly reserves the quietest table for my scrolls, {pLad}. Please, sit.',
    ],
    identity: [
      'Brother Vesper of the Ashen Cloister — now scholar in residence at Grimford Crossing. I study why the dead walk, how wards endure, and why travelers like you cross the veil.',
      'Fear breeds superstition; careful study breeds lamps that cut straight through the mist.',
    ],
    personal: [
      'My robes smell permanently of charcoal, birch bark, and plum ink. I find it far more soothing than battle smoke.',
      'I confess, {player}, speaking with someone born outside our fractured sky feels like discovering a lost chapter of history still breathing.',
    ],
    craft: [
      'Fae crystals and mana gel amplify arcane draughts tremendously at an alchemy bench — never waste them on common peddlers.',
      'Runesteel blades carry faint resonance against spectral and skeletal foes.',
    ],
    rumors: [
      'Every Blood Moon aligns slightly closer with the northern fault-line. Something ancient sleeps below Frostfang Reach.',
      'Coven emissaries whisper of a third world-rift that opened briefly over Suncrest before slamming shut a century ago.',
    ],
    flirt: [
      '*his ashborn cheeks glow faintly like banked coals under paper* Forgive me, {player} — no dusty treatise prepared me for a {pCharm} {pMan} speaking so warmly! {nEmoteBlush} My vows forbid deceit, so I confess... you stir my heart deeply, {pLad}.',
      'What enchanting light you carry, {pPretty} {player} — brighter than any ward-lamp on my desk.',
    ],
    spouse: [
      'A thousand scrolls tried to define grace, yet I only understood it the day you became my {pSpouse}, {player}.',
      'Put aside the heavy world for an hour, {pDear}, and read beside the fire with me.',
    ],
    duel: [
      'An academic exercise in reflex and ward-craft? Very well, {pLad} — gently with the scholarly robes!',
    ],
    farewell: [
      'May every rune guide your step true, {player}.',
      'Go in gentle light, {pLad}.',
    ],
    signatureQuestions: [
      { id: 'sig_ves_1', label: 'Your past with the Coven?', text: 'What memory from before Grimford still weighs on you?', category: 'personal', topicHint: 'past_memory' },
      { id: 'sig_ves_2', label: 'The glowing moths?', text: 'Do you keep any animals or hobbies in your study?', category: 'personal', topicHint: 'hobbies_dreams' },
    ],
  },

  npc_bran_stable: {
    archetype: 'gruff_veteran',
    traitLabel: 'Weathered Horse-Breeder',
    favoriteDish: 'thick oat porridge topped with salted butter and brown honey',
    hobby: 'braiding leather reins and singing low hums to skittish colts during storms',
    treasuredMemory: 'delivering twin Ashwood foals right in the middle of a thunder-squall without losing either one',
    petPeeve: 'riders who gallop a mount lathered-wet straight into the stall without walking it cool',
    secret: 'I keep sliced wild apples hidden in EVERY coat pocket — my warhorses check my sleeves like tiny pickpockets.',
    animalNote: 'Treat a Shadow Worg like a frightened hound and it snaps; look it calm in the eye and share jerky, and it defends you till dusk.',
    musicTaste: 'slow saddle ballads and the steady clop of shod hooves on cobble',
    nightFear: 'wolves slipping past the paddock latch while a newborn foal sleeps inside',
    greetings: [
      'Easy there, easy... ah, welcome, {player}! The mounts get jumpy when {weather} smells of ash. Looking for tack or road reports, {pLad}?',
      'Stablemaster Bran. Good hooves win more races than loud spurs! What brings you to Oakhaven Stables?',
      'Mind your boots by the trough, {pLad} — the grey mare splashes anyone wearing clean leather!',
    ],
    tavernGreetings: [
      '*knocks straw off his vest* Smell like hay and saddle soap — still sweeter than a swamp! Buy an old ostler a cheer, {player}!',
      'Every stall bolted, every trough brim-full. Now a man can enjoy a proper mug, {pLad}!',
    ],
    identity: [
      'Bran of Oakhaven Stables. Bred Ashwood Steeds, armored chargers, and even a few half-tamed Shadow Worgs for riders stubborn enough to earn their trust.',
      'A mount is not a fancy wagon wheel, {player} — it is a living partner with twice your lungs and half your patience.',
    ],
    personal: [
      'Nothing calms a sour day faster than brushing winter coat off a horse’s neck while snow ticks against the barn rafters.',
      'Ostler Mara over in Grimford used to apprentice at my side before she took her own paddock. Finest seat in a saddle I ever taught.',
    ],
    craft: [
      'A brisk mount cuts cross-province caravan escorts in half and lets you outrun fog packs when your pack weighs heavy.',
      'Cobbled lanes keep hooves sound and speeds steady — mend broken bridges whenever you find them!',
    ],
    rumors: [
      'Rider from Suncrest claimed wild bronze-maned mustangs still run free near the eastern mesas — fast as shadow.',
      'One of my foals stared dead west for twenty minutes straight at dusk yesterday. Whenever horses do that, storm or fire follows.',
    ],
    flirt: [
      '{nEmoteLaugh} Whoa there, steady! Trying to charm old Bran right in front of the mares, {pPretty} {player}? *grins shyly* Careful, {pLad} — you have got my pulse galloping!',
      'You handle a gentle compliment better than most knights handle reins, {pCharm} {player}.',
    ],
    spouse: [
      'Told the horses this morning I was marrying the finest {pMan} on the frontier — they approved, and they are picky, my {pSpouse}!',
      'Got an extra apple for you too, {pDear} — do not let the grey mare see!',
    ],
    duel: [
      'Ha! I break unruly warhorses before noon, {pLad} — sure you want a tussle?',
    ],
    farewell: [
      'Walk your mount cool and keep your seat tight, {player}!',
      'Fair trails and dry saddles, {pLad}!',
    ],
    signatureQuestions: [
      { id: 'sig_bra_1', label: 'Twin storm foals?', text: 'What is your fondest memory raising mounts here?', category: 'personal', topicHint: 'past_memory' },
      { id: 'sig_bra_2', label: 'Taming Shadow Worgs?', text: 'How do you handle the horses and Shadow Worgs?', category: 'personal', topicHint: 'pet_animals' },
    ],
  },

  npc_mara_stable: {
    archetype: 'warm_hearth',
    traitLabel: 'Kind-Voiced Ostler',
    favoriteDish: 'warm honeyed pear cakes and sweet mint tea',
    hobby: 'weaving bright crimson ribbon tassels into bridles for lucky journeys',
    treasuredMemory: 'riding bareback across a frost-silver meadow beneath her first full spring moon',
    petPeeve: 'harsh metal bits yanked by impatient hands',
    secret: 'I whisper a traveler’s name softly into their horse’s ear before handing over the reins so the steed vows to bring them back.',
    animalNote: 'A horse trusts your breath long before your words — exhale slow and even a scarred charger lowers its head.',
    musicTaste: 'lilting harp airs and quiet humming in the hayloft',
    nightFear: 'seeing a riderless horse trot back up to the Grimford gate',
    greetings: [
      '*tucks a strand of hair behind her pointed ear, smiling brightly* Welcome to Grimford Stables, {player}! The horses perked up the moment you stepped down the lane, {pLad}.',
      'Oh, lovely to see a gentle face in this {weather}! Need a swift mount, saddle advice, or a breather beside the paddock?',
      'Ostler Mara, at your service! Careful — the bay gelding will nibble ribbons right off your sleeve if you stand too close!',
    ],
    tavernGreetings: [
      '*waves eagerly from beside the hearth* {player}! Hostess Maeve just poured fresh berry cider — come sit before my feet steal all the warmth!',
      'Lovely to chat somewhere the floor is wood instead of mud, eh {pLad}?',
    ],
    identity: [
      'Mara, ostler of Grimford Crossing. Learned shoeing and hard knocks from Stablemaster Bran in Oakhaven, then brought my own elven quiet touch out here to the frontier ford.',
      'Every messenger, merchant, and patrol passing east or south counts on my horses staying swift and sure-footed.',
    ],
    personal: [
      'I braid red tassels for luck onto every bridle — started as a girlish superstition, yet not a single red-tasseled rider has been lost to the fog all year!',
      'Bran acts gruff as a winter bear, yet he still sends me winter oats by caravan whenever frost hits early.',
    ],
    craft: [
      'Press your mount key when clear of tight interiors to zip across rolling plains between towns with stamina to spare.',
      'Pair light saddle leather with regular horse care — speed is armor in its own right.',
    ],
    rumors: [
      'A courier rode in pale as milk claiming the old wooden bridge south of Thornmire rattled even with no horse upon it.',
      'Tracker Sylvi spotted fresh wild elk tracks crossing the shallow northern ford at daybreak.',
    ],
    flirt: [
      '{nEmoteBlush} Oh! You certainly know how to make an ostler’s heart break into a full canter, {pPretty} {player}! Stay a little longer by the fence, {pLad}?',
      'I usually only whisper soft words to the foals, {pCharm} {player}... though I could gladly make an exception for you.',
    ],
    spouse: [
      'Seeing my {pSpouse} ride safe back through the gate is the sweetest sight in all five provinces, {player}.',
      'I tied an extra crimson ribbon to your saddle this morning, {pDear} — just to bring you home faster.',
    ],
    duel: [
      'A friendly spar? Gladly, {pLad} — just do not spook the yearlings!',
    ],
    farewell: [
      'Ride swift, ride gentle, and ride back to me safe, {player}!',
      'May every road slope kindly beneath your hooves, {pLad}!',
    ],
    signatureQuestions: [
      { id: 'sig_mar_1', label: 'The red bridle tassels?', text: 'Why do you weave crimson ribbons into your bridles?', category: 'personal', topicHint: 'hobbies_dreams' },
      { id: 'sig_mar_2', label: 'How do mounts bond?', text: 'What is your secret for calming horses and animals?', category: 'personal', topicHint: 'pet_animals' },
    ],
  },

  npc_grimford_elder: {
    archetype: 'stoic_warden',
    traitLabel: 'Resolute Ford-Steward',
    favoriteDish: 'hearty root-vegetable stew baked inside a hollowed rye loaf',
    hobby: 'etching Grimford’s yearly flood marks onto a smooth river-stone column',
    treasuredMemory: 'the first day wooden cottages stood on both banks with smoke curling white against a clean blue sky',
    petPeeve: 'Oakhaven bureaucrats calling Grimford "merely a forward camp"',
    secret: 'Beneath my stern dwarf council voice, I worry every night like a fussing grandparent over every single soul sleeping behind these timbers.',
    animalNote: 'Old river ducks return to our ford every spring like clockwork — when they nest high up the bank, I know summer rains will run deep.',
    musicTaste: 'deep stone-hall hymns sung in low unison',
    nightFear: 'the bridge washing out right when a Blood Moon separates half the town from the gate',
    greetings: [
      '{nEmoteNod} Stand firm and welcome to Grimford Crossing, {player}. We are smaller than Oakhaven, yet twice as stubborn. How can I aid you, {pLad}?',
      'Well met at the ford, {player}. Day {day} holds steady so far — seeking charter work, town news, or plain counsel?',
      'Elder Rowan of Grimford. Speak straight and waste no flattery; I prefer honest words over painted ribbons.',
    ],
    tavernGreetings: [
      '*taps {nHis} heavy mug against the oak table* Maeve keeps the finest taproom on the frontier, {player}. Sit — even an elder deserves a warm supper.',
      'Good evening, {pLad}. Drop the formal titles once the sun sets; tonight we are simply neighbors.',
    ],
    identity: [
      'Elder Rowan, dwarf steward of Grimford Crossing. I raised our first bridge pilings waist-deep in icy spring runoff and stayed to see the outpost bloom into a proper town.',
      'Housing, safety, caravan tolls, and neighborly disputes — all pass across my desk before dusk.',
    ],
    personal: [
      'Every spring I chisel one tidy notch on the riverbank pillar showing how high the thaw climbed. Stone remembers what hurried folk forget.',
      'I respect Guildmaster Thorne greatly, though I still love teasing him that our stew tastes better than Oakhaven’s.',
    ],
    craft: [
      'Build sturdy homes around the ford and rent them out to wandering villagers — a busy outpost holds off the dark far better than lonely walls.',
      'Watch our caravan loading dock; sending scarce ores north yields fine trade gold.',
    ],
    rumors: [
      'River fishermen pulled up a bronze signet ring stamped with the lost Suncrest crest right beneath the east pier.',
      'A strange silver-feathered owl perched on my roof ridge three nights straight — old dwarf lore calls it a sign of a turning tide.',
    ],
    flirt: [
      '{nEmoteThink} Hmph! Courting the Elder of Grimford right on the town square, {player}? {nEmoteBlush} I must admit, {pLad}... a bold {pMan} with a warm grin does cut straight through my dignity.',
      'You are far too {pCharm} for council protocol, {player}. Come talk to me after the gate bell rings.',
    ],
    spouse: [
      'I swore to guard all of Grimford, yet guarding our quiet hearth with you, my {pSpouse}, is the dearest oath I ever spoke.',
      'Sit beside me by the fire, {pDear}. Let tomorrow’s ledger worry about tomorrow.',
    ],
    duel: [
      'Testing the Elder’s mettle? *rolls shoulders* Fair warning, {pLad} — dwarf stance does not topple easy!',
    ],
    farewell: [
      'Hold fast to your roots, {player}. Grimford’s gate stands open to you.',
      'Safe crossing, {pLad}.',
    ],
    signatureQuestions: [
      { id: 'sig_gro_1', label: 'The flood-mark stone?', text: 'Tell me about your hobbies and the marks on the riverbank.', category: 'personal', topicHint: 'hobbies_dreams' },
      { id: 'sig_gro_2', label: 'Oakhaven vs Grimford?', text: 'What makes Grimford special compared to Oakhaven?', category: 'world', topicHint: 'town_local' },
    ],
  },

  npc_grim_smith: {
    archetype: 'boisterous_merry',
    traitLabel: 'Proud Hammer-Rival',
    favoriteDish: 'thick peppered sausages dipped in tangy mustard',
    hobby: 'competing by courier bird with Master Smith Halvar over who crafts the cleaner halberd balance',
    treasuredMemory: 'tempering a frost-resistant bridge chain that survived the worst ice jam in memory',
    petPeeve: 'anyone saying Oakhaven iron is softer to work than Grimford steel',
    secret: 'Truth be told, Halvar is still the finest forgemaster alive — I only boast loud so the old bear keeps laughing and sending letters.',
    animalNote: 'Two barn swallows nest up in my warm rafters every summer — I swear they time their chirps to my anvil!',
    musicTaste: 'thunderous dwarf drinking chants',
    nightFear: 'running clean out of dry coal right before a deep winter siege',
    greetings: [
      '*flashes a toothy grin behind glowing coals* Clang! Welcome to the REAL smithy of the realm, {player} — don’t let Halvar hear me say it, {pLad}!',
      'Smith Orin of Grimford! Iron spades, nails, wicked halberds — what rings your bell on Day {day}?',
      'Step warm, {player}! Left the fire roaring tall to chase off this stubborn {weather}!',
    ],
    tavernGreetings: [
      '*hoists two mugs, sliding one your way* HA! {player}! Just the {pMan} to judge whether Edric’s frontier stout beats Oakhaven’s!',
      'No bent nails, no scorched thumbs — that calls for a song, {pLad}!',
    ],
    identity: [
      'Orin, Grimford’s blacksmith — forge-brother and proud rival to Halvar back in Oakhaven. He hammers ceremonial shine; I hammer tough frontier bite!',
      'Every bridge bolt, shovel blade, and watchman’s halberd here came right off my horn.',
    ],
    personal: [
      'Every month I mail Halvar a single crooked iron nail just to drive him wild, and he sends back a shiny horseshoe telling me to quit chewing on my work. Love that grumpy cousin.',
      'Evenings I carve hot sausage right over the dying forge embers — nothing tastes finer!',
    ],
    craft: [
      'Halberds and spears give you crucial reach against lunging wolves and snapping fen beasts.',
      'Stock iron nails early if you plan to erect grand timber cottages or upgraded workstations.',
    ],
    rumors: [
      'Swear on my braided beard, a prospector showed me a nugget of glittering mythril from an old cave north of the crossing!',
      'Butcher Garin dropped a cleaver so heavy last week it split my favorite oak floor plank in half.',
    ],
    flirt: [
      '{nEmoteLaugh} Oho! Sparks flying right off the anvil AND right out of your eyes, {pPretty} {player}! Don’t tease a dwarf unless you mean to keep him warm till spring, {pLad}!',
      'Finest metal in the realm? Nah — {pCharm} company like yours puts gold to shame!',
    ],
    spouse: [
      'Wrote to Halvar bragging I wed the most wonderful {pSpouse} in all five provinces — first time he couldn’t argue back, {player}!',
      'Come grab a sausage off the embers, {pDear}!',
    ],
    duel: [
      'HA! Gladly, {pLad}! Let us make enough racket to rattle Elder Rowan’s inkpot!',
    ],
    farewell: [
      'Strike hard and strike true, {player}!',
      'Tell Halvar my steel rings louder if you head west, {pLad}!',
    ],
    signatureQuestions: [
      { id: 'sig_ori_1', label: 'Your pranks on Halvar?', text: 'Tell me about your rivalry with Master Smith Halvar!', category: 'personal', topicHint: 'personal_life' },
      { id: 'sig_ori_2', label: 'Your rafter swallows?', text: 'Do birds really nest inside your hot smithy?', category: 'personal', topicHint: 'pet_animals' },
    ],
  },

  npc_grim_farmer: {
    archetype: 'warm_hearth',
    traitLabel: 'Fierce Mother-Hen Grower',
    favoriteDish: 'buttered winter cabbage sautéed with crisp smoked bacon and garlic',
    hobby: 'pickling crisp jars of spiced beets and garlic cloves for cold winter cellars',
    treasuredMemory: 'pulling a prize pumpkin so wide it took both her and Tomas Wainwright to roll it onto the porch',
    petPeeve: 'hungry deer leaping clean over short fences after midnight',
    secret: 'I grow a tiny hidden patch of nightshade at the far ditch strictly for Apothecary Lysandra’s sleeping draughts — nobody else goes near it.',
    animalNote: 'Our old farm dog Rusty may be deaf as a post, yet he still barks proudly at every drifting cloud.',
    musicTaste: 'cheerful kitchen humming and folk lullabies',
    nightFear: 'an early black frost nipping the late cabbage heads before harvest morning',
    greetings: [
      '*rests her hands proudly on mud-dusted hips* Well look at you, {player} — thin as a beanpole! Have you eaten proper supper today, {pLad}?',
      'Farmer Maren of Grimford! Wheat, cabbage, sharp garlic, and honest dirt beneath my nails. What brings you by?',
      'Step along the dry board, {player} — irrigation ditch just filled nicely with the {weather}!',
    ],
    tavernGreetings: [
      '*pats the bench warmly beside her* Sit yourself down, {pLad}! Maeve cooked my cabbage tonight — tell me honest if it melts on the tongue!',
      'A full cellar and a warm glass of berry wine — what more could a woman ask?',
    ],
    identity: [
      'Maren, field tender of Grimford Crossing. Raised on a windy hill-farm and stubborn enough to make wheat grow out of river gravel if I have to!',
      'Nobody marches far on empty pockets, least of all empty bellies — so I keep our mill and larder humming.',
    ],
    personal: [
      'Come late autumn my kitchen shelves shine like jewels — rows of pickled garlic, spiced apples, and bright red cabbage crocks.',
      'I fuss over travelers because too many wander past without a mother nearby to remind them to wear a dry scarf, {pLad}.',
    ],
    craft: [
      'Never plant just one crop! Pair quick wheat with hardy winter garlic so no single cold snap wipes your pantry.',
      'Keep fenced livestock handy beside your farm plot — manure and fresh milk belong right beside grain.',
    ],
    rumors: [
      'Rusty sat barking at the east well all last night, and by morning three white lotus petals were floating inside. No lotus grows for twenty miles!',
      'Apothecary Lysandra says wild nightshade blooms twice as strong on the night before a Blood Moon.',
    ],
    flirt: [
      '{nEmoteLaugh} Oh, stop your teasing, you {pPretty} rascal! {nEmoteBlush} A grown woman with mud on her cheeks should not be blushing like a spring daisy — yet here I am, {player}!',
      'Careful buttering up Farmer Maren, {pLad}, or I will feed you so well you never leave my porch!',
    ],
    spouse: [
      'Best harvest of my whole life was never wheat or pumpkin — it was you walking home as my {pSpouse}, {player}.',
      'Wash your hands, {pDear}, there is hot garlic cabbage and fresh bread waiting!',
    ],
    duel: [
      'Oh honey, I chase wild boars out of my cabbage patch with a broom — sure you want to test me, {pLad}?',
    ],
    farewell: [
      'Bundle up and eat something green once in a while, {player}!',
      'Come back safe to my fence soon, {pLad}!',
    ],
    signatureQuestions: [
      { id: 'sig_mrn_1', label: 'The giant pumpkin?', text: 'What is your proudest farming memory in Grimford?', category: 'personal', topicHint: 'past_memory' },
      { id: 'sig_mrn_2', label: 'Pickling & favorite food?', text: 'What is your favorite dish to cook from your harvest?', category: 'personal', topicHint: 'food_favorite' },
    ],
  },

  npc_grim_carpenter: {
    archetype: 'shy_dreamer',
    traitLabel: 'Thoughtful Bridge-Wright',
    favoriteDish: 'sweet toasted hazelnuts dipped in warm meadow honey',
    hobby: 'sketching graceful arched bridges in charcoal across scrap cedar boards',
    treasuredMemory: 'watching children skip safely across {nHis} newly pegged river footbridge laughing over the foam',
    petPeeve: 'rushed hammering that splits good seasoned wood right down the grain',
    secret: 'I secretly save every pretty knotty swirl of wood I cannot bear to burn — my rafters are crammed with strange shaped pieces.',
    animalNote: 'Beavers down the south creek honestly build cleaner dams than half the hired hands I have seen.',
    musicTaste: 'soft woodwind notes and the rush of river water over mossy rock',
    nightFear: 'a heavy flood loosening a single hidden peg beneath the main crossing',
    greetings: [
      '{nEmoteWipe} Oh — hello, {player}! {nGrooming} again, sorry. Need lumber, repairs, or a quiet word out of the {weather}?',
      'Joiner Bryn, at the Grimford Sawmill. The cedar smells especially crisp today, does it not, {pLad}?',
      'Step carefully past the wet varnish, {player}. How can I help your travels?',
    ],
    tavernGreetings: [
      '*gives a soft, pleased smile* Oh, I am glad you found me in this crowd, {player}. The fire feels lovely tonight.',
      'Sawyer Fenn thinks a tavern needs shouting — I am quite happy just nursing warm cider beside good company, {pLad}.',
    ],
    identity: [
      'Bryn, sawmill carpenter of Grimford Crossing. Where Fenn in Oakhaven builds fast and flashy, I prefer quiet joints that hold silent for a hundred winters.',
      'A bridge is my favorite thing in the world to build — it turns two lonely shores into neighbors.',
    ],
    personal: [
      'When work closes I sketch wild impractical bridges — spiral wooden stairs up cliff faces, covered lanes strung with beeswax lanterns.',
      'Every knot in a pine plank tells of a branch that fought the wind and survived. I like keeping the odd pieces around.',
    ],
    craft: [
      'Use matching wall materials inside and outside when expanding buildings — keeps beams seated cleanly and warms the whole room.',
      'Keep spare planks stocked ahead of storms so breached palisades go right back up at dawn.',
    ],
    rumors: [
      'Driftwood floated under our pier yesterday carved with neat square runes — washed down from somewhere far upstream.',
      'Tamsin says her bees built a comb shaped nearly like a tiny crown inside the third skep.',
    ],
    flirt: [
      '{nEmoteBlush} Oh goodness, {player}... you say the sweetest things right when I am holding a sharp chisel! You truly are wonderfully {pPretty}, {pLad}.',
      'Whenever you walk past the sawmill, my measurements turn half an inch crooked from looking up at you.',
    ],
    spouse: [
      'I used to dream of building the grandest bridge in the realm, {player}; now my favorite thing is simply crossing our threshold to my {pSpouse}.',
      'Made a little carved box for your rings beside the lamp, {pDear}.',
    ],
    duel: [
      'Oh, I am not much for bruising friends, {pLad}... though I suppose an oak staff makes for fair practice!',
    ],
    farewell: [
      'Cross every bridge gently, {player}.',
      'Come show me what you build next, {pLad}!',
    ],
    signatureQuestions: [
      { id: 'sig_bry_1', label: 'Your dream bridges?', text: 'What do you love sketching in your free time?', category: 'personal', topicHint: 'hobbies_dreams' },
      { id: 'sig_bry_2', label: 'River beavers?', text: 'Have you seen any interesting wildlife by the sawmill creek?', category: 'personal', topicHint: 'pet_animals' },
    ],
  },

  npc_grim_tanner: {
    archetype: 'gruff_veteran',
    traitLabel: 'No-Nonsense Clothier',
    favoriteDish: 'strong salted mutton broth and dark rye crust',
    hobby: 'knitting thick bright wool socks with ridiculous zigzag stripes nobody sees inside boots',
    treasuredMemory: 'stitching twenty winter saddles in four sleepless days so Grimford’s scouts could ride relief to a trapped camp',
    petPeeve: 'shoddy loose seams that tear the very first time a wolf tugs your cloak',
    secret: 'Beneath all my plain brown frontier leather, I wear bright plum-and-gold striped wool socks every single day.',
    animalNote: 'Our flock of hill sheep always pushes hardest against the fence right before a dry sunny spell.',
    musicTaste: 'brisk sea-shanties taught by her sailor uncle',
    nightFear: 'losing a needle inside the rushes and stepping on it bare-footed at dawn',
    greetings: [
      '*snaps a taut saddle-strap with practiced authority* If it does not hold my tug, {player}, it does not leave my shop. What do you need, {pLad}?',
      'Tanner Hilda! Sturdy leather, tough wool, zero flimsy fluff. Step in out of the {weather}!',
      'Looking a touch ragged along the hem, {player}. Trading hides or chasing frontier news?',
    ],
    tavernGreetings: [
      '*thumps down a stout mug* If anyone gripes about bark-resin on my sleeves tonight, they can march barefoot in January! Cheers, {player}!',
      'Good to see a {pMan} who actually wears out {pHis} boots doing real work, {pLad}!',
    ],
    identity: [
      'Hilda of Grimford Tannery. Half leather-curer, half weaver, full-time critic of bad stitching across five provinces!',
      'Ostler Mara refuses to mount a single rider unless one of my double-stitched girths sits under their knee.',
    ],
    personal: [
      'My uncle sailed storm seas before the ash choked the coast — left me a pocket brass thimble and twenty wickedly loud songs.',
      'After the vats cool I knit outrageously colorful wool socks. Frontier life is grey enough without grey toes, {pLad}!',
    ],
    craft: [
      'Shear sheep gently through the warm months and save wool bolts for winter cloaks — frostbite hits harder than arrows in winter.',
      'Pair cured hides with wolf pelts for tough mid-tier frontier travel armor.',
    ],
    rumors: [
      'Tomas Wainwright broke three spokes on the same east-road boulder this month — swears the stone rolls back overnight like a stubborn mule.',
      'A traveler swapped me a strip of iridescent blue-green hide down at the ford. Toughest scale I ever pierced — definitely from a fen creature.',
    ],
    flirt: [
      '*crosses strong arms, trying to glare before cracking a bright smile* Hmph! Got nerve tossing sweet talk at Hilda, {pPretty} {player}! {nEmoteBlush} ...Alright, fine. Maybe I WOULD knit you a pair of my secret zigzag socks, {pLad}.',
      'Don’t blink at me with those {pCharm} eyes unless you can handle a woman with calloused hands and a sharp tongue!',
    ],
    spouse: [
      'Double-stitched my heart straight to yours, my {pSpouse} — that seam will outlast the stone walls, {player}.',
      'Put on those warm striped socks I left by the hearth, {pDear}!',
    ],
    duel: [
      'Ha! Square up then, {pLad} — I wrestle wet stag hides heavier than most knights!',
    ],
    farewell: [
      'Watch your seams and tighten your boots, {player}!',
      'Don’t come back with shredded leather unless you bring extra silver, {pLad}!',
    ],
    signatureQuestions: [
      { id: 'sig_hil_1', label: 'Secret zigzag socks?', text: 'What is something funny you enjoy making off shift?', category: 'personal', topicHint: 'hobbies_dreams' },
      { id: 'sig_hil_2', label: 'Your sailor uncle’s songs?', text: 'What kind of music do you like to sing while working?', category: 'personal', topicHint: 'song_music' },
    ],
  },

  npc_grim_merchant: {
    archetype: 'witty_rogue',
    traitLabel: 'Calculating Ashborn Factor',
    favoriteDish: 'sweet glazed figs and hot spiced ember-wine',
    hobby: 'playing lightning-fast games of dice and keeping coded price notes in ashborn shorthand',
    treasuredMemory: 'buying out a flooded wagon of ruined wool cheap, dyeing it storm-grey, and selling every bolt for triple before the frost',
    petPeeve: 'wasteful nobles who confuse high price with high quality',
    secret: 'Every month I tuck ten percent of Grimford’s caravan profits into an unmarked jar for orphans and families needing adoption supplies.',
    animalNote: 'Pigeons are terribly underrated compared to ravens — quieter, kinder, and they never try to peck bright rings off your fingers.',
    musicTaste: 'sleek eastern strings with crisp drum taps',
    nightFear: 'bandits burning a loaded caravan before it clears the crossroads',
    greetings: [
      '*flips a bright copper across his ashborn knuckles* Ah, {player}! My favorite wild variable in Grimford’s economy. Buying, selling, or scouting opportunities?',
      'Factor Kaelen. Every shortage is simply a riddle whose answer clinks like silver, eh {pLad}?',
      'Step in from the {weather}, {player} — smart merchants never let valuable clients drip on the porch!',
    ],
    tavernGreetings: [
      '*raises a neat goblet of spiced wine* Sit, sit, {player}! Tell me which province is hungriest this week and the first glass is mine.',
      'Care for a harmless wager on whether Edric’s next batch blows a bung out of the cellar, {pLad}?',
    ],
    identity: [
      'Kaelen, Storehouse Factor of Grimford Crossing. Grew up reading ash-caravan manifests before I could hold a sword straight.',
      'People think ashborn folk are all grim mystics — wait till they see me negotiate a turnip tariff!',
    ],
    personal: [
      'Numbers tell warmer stories than ballads if you read close: extra nails sold means new cradles built; extra flour sold means a wedding feast coming.',
      'Quartermaster Bera and I trade fierce letters over salt prices, yet I would trust that dwarf woman with my last coin.',
    ],
    craft: [
      'Check both shortages AND surpluses before sending your caravan route — buy low in abundance, sell sky-high in hunger.',
      'Carrying compact luxury goods like honey, smoked cheese, or phoenix-ash potions maximizes profit on long rides.',
    ],
    rumors: [
      'A hooded buyer offered triple price for empty glass phials at Cinderkeep last week — somebody is brewing something colossal.',
      'Word says the Suncrest highlands are flush with golden fleece right now, begging for an enterprising trader.',
    ],
    flirt: [
      '*pauses his spinning coin mid-air, grinning warmly* Careful, {pCharm} {player} — I calculate odds for a living, and one more {pPretty} look like that ruins my whole margin, {pLad}!',
      'Some investments pay silver; talking to you pays straight to the heart.',
    ],
    spouse: [
      'I never used shorthand for the most valuable entry in my life — my {pSpouse}, {player}.',
      'Closed the storehouse early tonight, {pDear}. Coin can wait until morning.',
    ],
    duel: [
      'A duel? Delightful — just mind the embroidered collar, {pLad}, silk is murder to import!',
    ],
    farewell: [
      'May every bargain tilt your way, {player}!',
      'Buy sharp, sell sharper, {pLad}!',
    ],
    signatureQuestions: [
      { id: 'sig_kln_1', label: 'Your cleverest trade?', text: 'What is your proudest caravan or trade memory?', category: 'personal', topicHint: 'past_memory' },
      { id: 'sig_kln_2', label: 'Favorite luxury treat?', text: 'What is your favorite food or drink to import?', category: 'personal', topicHint: 'food_favorite' },
    ],
  },

  npc_grim_doctor: {
    archetype: 'scholarly_sage',
    traitLabel: 'Luminous Herb-Alchemist',
    favoriteDish: 'sweet candied ginger slices and fragrant lavender-honey tea',
    hobby: 'distilling fragrant rain-water tinctures and pressing crimson poppy petals between glass',
    treasuredMemory: 'first discovering that boiling marsh-root with honey strips away the bitterness without dulling the cure',
    petPeeve: 'folk swallowing unidentified glowing mushrooms "just to see what happens"',
    secret: 'I look forward to Chirurgeon Aldric’s neat raven letters far more than mere professional duty requires... he sketches tiny hedgehogs in the margins.',
    animalNote: 'Tree frogs sing right outside my infirmary shutters after rain — I keep a shallow dish of clean water on the sill for them.',
    musicTaste: 'glass-harp resonances and soft evening rainfall',
    nightFear: 'a wound poisoned by something neither her herbs nor ancient texts have named',
    greetings: [
      '*lifts a glowing vial of crimson tincture gently* Ah, welcome into Grimford Infirmary, {player}. Breathe slow — that is lavender and marsh-root, nothing noxious, {pLad}.',
      'Apothecary Lysandra. Are we mending scrapes, brewing antivenom, or simply trading quiet words away from the {weather}?',
      'Good color in your cheeks today, {player} — though sit if anything aches!',
    ],
    tavernGreetings: [
      '*tucks her ribbon-bound hair behind her pointed ear with a soft smile* A cup of spiced plum wine tonight, {player} — purely to study its warming properties, of course!',
      'Lovely seeing everyone hale and laughing instead of groaning on my cots, {pLad}.',
    ],
    identity: [
      'Lysandra, apothecary and chirurgeon of Grimford Crossing. Half elven herb-lore, half frontier grit — I distill whatever keeps Grimford breathing through marsh fever and fang.',
      'The fen holds cruel poisons, yet nearly every cruel land hides its own gentle cure three paces away.',
    ],
    personal: [
      'I trade weekly botanical charts with Aldric back in Oakhaven. He insists on drawing tiny smiling hedgehogs next to his fever tables — brightens my whole morning.',
      'Quiet dusk hours are for grinding poppy seed, steeping mint, and writing down every traveler’s tale of rare mountain flora.',
    ],
    craft: [
      'Crimson poppy heals flesh fast, chamomile restores calm stamina, and marsh-root strips marsh venom clean.',
      'Always brew antivenom BEFORE stepping south into Thornmire Fen — shaking hands spill half the phial!',
    ],
    rumors: [
      'A miner swore pale crystal blossoms grow only beside underground hot springs, melting clean away if carried into harsh noon sun.',
      'Brother Vesper asked me for dried nightshade pollen yesterday to test whether wraith-fog dims under lantern oil mixed with it.',
    ],
    flirt: [
      '{nEmoteBlush} My word, {player}... are you brewing a charm draught on the side? Because my knees just went wonderfully warm, {pCharm} {pLad}!',
      'No crimson poppy ever flushed brighter than my cheeks right now, {pPretty} {player}.',
    ],
    spouse: [
      'I studied a hundred remedies for heartache, yet marrying my {pSpouse} proved the only true elixir, {player}.',
      'Steeped hot lavender tea just how you like it, {pDear}.',
    ],
    duel: [
      'An elven apothecary in a duel? Carefully stepped, {pLad} — I know which herbs make you sneeze for ten straight minutes!',
    ],
    farewell: [
      'Do NOT eat strange glowing mushrooms without asking me first, {player}!',
      'Stay bright and unpoisoned, {pLad}!',
    ],
    signatureQuestions: [
      { id: 'sig_lys_1', label: 'Aldric’s hedgehog notes?', text: 'Do you enjoy trading letters with Chirurgeon Aldric?', category: 'personal', topicHint: 'personal_life' },
      { id: 'sig_lys_2', label: 'The glowing sill frogs?', text: 'What little creatures live around your infirmary?', category: 'personal', topicHint: 'pet_animals' },
    ],
  },

  npc_grim_butcher: {
    archetype: 'gruff_veteran',
    traitLabel: 'Brawny Block-Master',
    favoriteDish: 'pan-seared boar cutlet with cracked black pepper and buttered onions',
    hobby: 'whittling bone-handled steak knives that feel balanced as daggers',
    treasuredMemory: 'smoking sixty pounds of venison jerky in two days to save a snowbound northern watchtower',
    petPeeve: 'Torvin spreading tall tales about that ONE time I tried lavender on marsh-eel',
    secret: 'Okay, fine — the lavender marsh-eel WAS awful. Even the stray dog backed away slowly.',
    animalNote: 'Our village hogs love getting scratched right behind their ears with a corncob; drop straight on their sides like sleepy boulders.',
    musicTaste: 'deep rhythmic whistling while honing his steel',
    nightFear: 'wolves digging right under the back smokehouse door for his cured hams',
    greetings: [
      '*draws a heavy knife across his honing rod — shing, shing!* Sharp blade, clean cut, honest weight. What can Garin carve for you, {player}?',
      'Well met, {pLad}! Got wild game to offload, or looking to pack dry jerky before leaving Grimford?',
      'Step right in — hooks are full and the brine barrel smells right proper today!',
    ],
    tavernGreetings: [
      '*gives a heavy, friendly chuckle* Grab a pint, {player} — and if anyone mentions lavender marsh-eel, I am tossing them into the horse trough!',
      'Hard day at the block earns a thick bowl of Maeve’s stew, eh {pLad}?',
    ],
    identity: [
      'Garin, village butcher of Grimford Crossing. Former woodsman who noticed hauling a whole stag home only helps if somebody knows how to cure it right.',
      'Tracker Sylvi drops crisp venison at my porch before sunrise; by dusk it is jerky keeping half the road patrol alive.',
    ],
    personal: [
      'Nothing wasted — meat feeds folk, hide warms Hilda’s vats, tallow lights lamps, and clean deer antler turns into the prettiest knife handles you ever held.',
      'I act gruff around the chopping block so nobody pokes a careless finger near a razor edge, {pLad}.',
    ],
    craft: [
      'Dress game fresh at an oak butcher block for double the prime cuts and tallow.',
      'Salt-barreled pork and smoked venison let you delve five days deep without worrying about grey rot.',
    ],
    rumors: [
      'Sylvi brought in a crag wolf carrying an old bronze arrow lodged clean beneath its shoulder blade — nobody around here uses bronze shafts anymore.',
      'Edric asked for two pounds of smoked pork rind to experiment with a "savory winter ale." I begged him not to.',
    ],
    flirt: [
      '*stops honing mid-stroke, staring in pleased disbelief* Wait... a {pPretty} {pMan} like you sweet-talking old Garin? {nEmoteBlush} Well hack my brisket — stick around, {player}, I will cook you the best boar steak in {region}!',
      'You are bolder than a badger and twice as charming, {pLad}.',
    ],
    spouse: [
      'Big hands look rough on a cleaver, yet they will always hold my {pSpouse} gentle, {player}.',
      'Seared thick buttered onions on the skillet just for you, {pDear}.',
    ],
    duel: [
      'Hmph! Careful, {pLad} — I swing a four-pound cleaver for breakfast!',
    ],
    farewell: [
      'Keep your belly full and your knives dry, {player}.',
      'Safe hunting out past the ford, {pLad}!',
    ],
    signatureQuestions: [
      { id: 'sig_gar_1', label: 'The lavender eel rumor?', text: 'Is it true you once tried smoking marsh-eel with lavender?', category: 'personal', topicHint: 'joke_story' },
      { id: 'sig_gar_2', label: 'Your bone-handled knives?', text: 'What do you craft in your spare time?', category: 'personal', topicHint: 'hobbies_dreams' },
    ],
  },

  npc_grim_hunter: {
    archetype: 'stoic_warden',
    traitLabel: 'Hawk-Eyed Frontier Tracker',
    favoriteDish: 'smoked river trout with wild juniper berries and hot ginger broth',
    hobby: 'sketching every beast’s claw-print size in a pocket wax tablet',
    treasuredMemory: 'tracking a lost village boy two leagues through driving sleet by nothing but a single dropped woolen mitten',
    petPeeve: 'hunters who wound a stag and shrug off the trail before dusk',
    secret: 'I leave carved willow whistles tucked into birch forks for Corwin back in Oakhaven whenever our patrol lines cross — we have never once admitted who makes them.',
    animalNote: 'Crag foxes will actually sit politely twenty yards off your fire if you toss them dried fish tails.',
    musicTaste: 'clear flute whistles mimicking winter birds',
    nightFear: 'turning around in heavy snow to find my own footprints filled in by something twice as large',
    greetings: [
      '*tucks a stray lock behind her pointed ear, eyes sweeping the treeline* Morning, {player}. Tracks are fresh out past the east bridge — stay sharp, {pLad}.',
      'Tracker Sylvi. You step quieter than last week — learning the frontier’s rhythm nicely, {player}.',
      'Need trail reports, hunting advice, or a moment sheltered from the {weather}?',
    ],
    tavernGreetings: [
      '*unslings her quiver with a quiet sigh of relief* Warm fire, dry socks, zero wolves — hard to top that, {player}.',
      'Share a bench with me, {pLad}. My boots are drying on the hearthstone.',
    ],
    identity: [
      'Sylvi, frontier hunter of Grimford Crossing. I read bent grass, snapped twigs, and disturbed gravel the way Brother Vesper reads parchment.',
      'My arrows keep Garin’s smokehouse turning and keep crag wolves honest outside the paddock rails.',
    ],
    personal: [
      'Whenever frost locks the creeks, I compare track sketches in my wax tablet — noticed mythical beasts moving slightly closer to settled hills every season.',
      'Finding that lost toddler alive inside a hollow oak log last winter still feels better than any trophy pelt I will ever hang.',
    ],
    craft: [
      'Listen for directional footsteps and distant snarls in misty terrain — your ears spot ambushers before your eyes do.',
      'Against fast sky-beasts or charging boars, dodge perpendicular to the rush rather than straight backward.',
    ],
    rumors: [
      'Saw claw grooves three fingers wide scraped atop the high terrace rock southeast of Grimford. Could be a stray Suncrest Griffin testing lower hills.',
      'Something small and silver kept snatching shiny tin spoons off Tomas’s cart — turned out to be a magpie with royal taste!',
    ],
    flirt: [
      '*a faint rose tint touches her cheekbones as her keen gaze softens* I am trained to spot ambushes, {player}, yet that {pPretty} smile catches me flat-footed every single time, {pLad}.',
      'Careful tracking my heart, {pCharm} {player} — once a hunter picks a trail, she rarely lets go.',
    ],
    spouse: [
      'No matter how far the winter tracks lead me, my {pSpouse} is always the lantern guiding me home, {player}.',
      'Come warm up beside me, {pDear} — brought wild berries from the ridge.',
    ],
    duel: [
      'Fair bout? Agreed, {pLad}. Keep your eyes on my shoulders, not my hands!',
    ],
    farewell: [
      'Watch the high ridge and read the wind, {player}.',
      'Clear trails until we meet again, {pLad}.',
    ],
    signatureQuestions: [
      { id: 'sig_syl_1', label: 'Rescuing the lost boy?', text: 'What is the trail memory you are proudest of?', category: 'personal', topicHint: 'past_memory' },
      { id: 'sig_syl_2', label: 'The carved whistles?', text: 'Do you have any secret traditions with Ranger Corwin?', category: 'personal', topicHint: 'personal_life' },
    ],
  },

  npc_oak_vill_2: {
    archetype: 'shy_dreamer',
    traitLabel: 'Hopeful Linen-Weaver',
    favoriteDish: 'sweet berry pastries with warm frothy milk',
    hobby: 'embroidering tiny golden stars along the cuffs of winter scarves',
    treasuredMemory: 'dancing barefoot in the Oakhaven square under glowing beeswax lanterns at Midsummer',
    petPeeve: 'tangled flax skeins dropped on dusty floors',
    secret: 'My biggest dream is owning a cozy little cottage of my own with blue painted shutters and a sunlit window-seat for my loom.',
    animalNote: 'Swallows darting low past the eaves always tell me to rush my drying linen sheets indoors before rain hits!',
    musicTaste: 'sweet harp lullabies and soft village waltzes',
    nightFear: 'thunderstorms rattling the loose window shutters when living between temporary rooms',
    greetings: [
      '*hugs a tidy roll of linen to her chest* Oh, hello {player}! It is always such a comfort seeing you stride through Oakhaven, {pLad}.',
      'Lovely to cross paths today, {player}! The {weather} nearly blew my drying scarves right off the line!',
      'Sera Weaver, at your service — still hoping to settle into a cozy cottage of my own someday!',
    ],
    tavernGreetings: [
      '*smiles gently over a small cup of honeyed milk* I love listening to everyone’s grand stories by the taproom fire — makes the night feel half as big, {player}.',
      'Oh, please do sit by me, {pLad}! Did you see anything wondrous out beyond the trees today?',
    ],
    identity: [
      'Sera, linen-weaver and clothier of Oakhaven. I turn plain spun flax and wool into scarves, curtains, and embroidered ribbons so bare timber feels like home.',
      'Not everyone is meant to swing a greatsword, {player} — somebody should make the world worth coming home to.',
    ],
    personal: [
      'When dusk falls I stitch tiny five-pointed golden stars inside scarf hems. Even if the sky fills with fog, you carry a bit of starlight on your throat.',
      'If you ever build a tidy house to rent or sell in Oakhaven, {pLad}, I swear I will be the very neatest tenant alive!',
    ],
    craft: [
      'A proper bed, rug, cupboard, and hearth turn four rough walls into a home folk gladly pay rent to call theirs!',
      'Bright woven curtains and beeswax candles lift everyone’s spirit during grey winter weeks.',
    ],
    rumors: [
      'Barkeep Rowan caught Aldous’s loft owl perched right atop the tavern sign glaring down at a stray fox until it trotted off in shame!',
      'Quartermaster Bera gave me a scrap of pale rose wool from Suncrest — soft as a cloud!',
    ],
    flirt: [
      '{nEmoteBlush} Oh, my goodness — {player}! *hides behind her linen roll peeking out with bright eyes* You cannot just call a weaver things that sweet in broad daylight, {pCharm} {pLad}!',
      'Every stitch I pulled this morning somehow turned straight toward thinking of your {pPretty} smile!',
    ],
    spouse: [
      'I dreamed of a cottage with blue shutters, yet having my {pSpouse} beside me turned that dream into pure gold, {player}.',
      'I stitched seven tiny stars inside your collar, {pDear} — one for every day of the week.',
    ],
    duel: [
      'Eek — me, duel?! Well... alright, gently please, {pLad} — I only ever fight tangled yarn!',
    ],
    farewell: [
      'Walk wrapped in starlight, {player}!',
      'Please visit again soon, {pLad}!',
    ],
    signatureQuestions: [
      { id: 'sig_ser_1', label: 'Your dream cottage?', text: 'What kind of home do you dream about owning?', category: 'personal', topicHint: 'hobbies_dreams' },
      { id: 'sig_ser_2', label: 'Star-embroidered scarves?', text: 'Tell me about your embroidery and weaving!', category: 'personal', topicHint: 'personal_life' },
    ],
  },

  npc_grim_vill_1: {
    archetype: 'warm_hearth',
    traitLabel: 'Cheerful Wheelwright',
    favoriteDish: 'hearty cheese-and-onion hand pies eaten warm off a wooden plank',
    hobby: 'tinkering with smoother greased wagon axles and spinning wooden pinwheels',
    treasuredMemory: 'fixing a snapped caravan wheel right beside a flooded ditch before wolves even smelled the horses',
    petPeeve: 'that ONE cursed boulder on the east lane that keeps clipping his rims',
    secret: 'I painted tiny smiling suns on the underside of every caravan axle I mended so travelers roll forward on hidden sunshine.',
    animalNote: 'A cheeky striped magpie stole two of my shiny brass washers this morning — traded me a smooth blue pebble in return!',
    musicTaste: 'bouncy tavern clap-alongs and happy whistling',
    nightFear: 'sleeping through an early caravan departure and missing a cracked spoke',
    greetings: [
      '*wipes wagon grease onto his rag with an easy grin* Hey there, {player}! Wheels spinning true for you on Day {day}, {pLad}?',
      'Tomas Wainwright — keeping Grimford rolling round instead of bumpy! What brings you down my lane?',
      'Good sight for sore eyes, {player}! How are the roads holding up in this {weather}?',
    ],
    tavernGreetings: [
      '*waves warmly with both hands* {player}! Pull up an axle — er, a stool! First laugh is on me tonight, {pLad}!',
      'My arms ache from hammering iron wheel-bands, which means cider tastes twice as crisp!',
    ],
    identity: [
      'Tomas Wainwright, wheelwright of Grimford Crossing. If a cart carries wheat, iron, or honey out of town without collapsing sideways into the mud, I did my job right!',
      'Still saving coin for a sturdy timber house of my own — a wheelwright needs a dry yard and a porch worth whistling on.',
    ],
    personal: [
      'Folk walk right past wagon wheels without thinking twice, yet the whole frontier shrinks by half the moment an axle turns smooth.',
      'I even made six spinning pinwheels for the fence posts by the ford so kids can watch the wind shift!',
    ],
    craft: [
      'Clear stones and level paths along routes you walk often — every smooth road saves boots, hooves, and axles alike.',
      'Build cozy rental cottages around Grimford and folk like me will gladly fill the lanes with life and steady rent.',
    ],
    rumors: [
      'Swear on my grease-pot, that east-road boulder moved THREE inches left since Tuesday. Either a troll kicks it at night or I am losing my marbles!',
      'A caravan guard told me the dwarves up in Frostwatch fit iron runners under their wagons like giant sleds once snow hits knee-deep.',
    ],
    flirt: [
      '{nEmoteBlush} Whoa — almost spun clean off my axle there, {player}! A {pPretty} {pMan} tossing kind words my way makes the whole afternoon shine, {pLad}!',
      'You have got a smile brighter than the little suns I paint under my carts, {pCharm} {player}!',
    ],
    spouse: [
      'Never knew a home could feel so warm and steady until I shared mine with my {pSpouse}, {player}.',
      'Rolled home early just to catch supper with you, {pDear}!',
    ],
    duel: [
      'Haha, sure thing, {pLad} — let us keep it friendly so I can still grip a spoke-hammer tomorrow!',
    ],
    farewell: [
      'Keep rolling smooth and dodging potholes, {player}!',
      'See you down the road, {pLad}!',
    ],
    signatureQuestions: [
      { id: 'sig_tom_1', label: 'The moving boulder?', text: 'What is the story behind that stubborn east-road boulder?', category: 'world', topicHint: 'rumors' },
      { id: 'sig_tom_2', label: 'Your magpie thief?', text: 'Tell me about the magpie that steals your brass washers!', category: 'personal', topicHint: 'pet_animals' },
    ],
  },

  npc_hearth_lumberjack: {
    archetype: 'boisterous_merry',
    traitLabel: 'Breezy Master Logger',
    favoriteDish: 'stack of thick buckwheat pancakes drowned in sticky meadow honey',
    hobby: 'tossing pine-cones into empty buckets from thirty paces while resting between cuts',
    treasuredMemory: 'felling a towering storm-split ironwood straight down a four-foot gap without brushing a single nearby sapling',
    petPeeve: 'lazy choppers who leave jagged ankle-high stumps without planting fresh seedlings',
    secret: 'For every grand pine I fell, I tuck two fresh pine-cones deep into mossy soil so the forest stays taller than my grandchildren.',
    animalNote: 'Fat woodpeckers drum right behind me the moment I pause — mocking my rhythm, I swear!',
    musicTaste: 'booming woodsman call-and-response chants',
    nightFear: 'a sudden silent wind-drop right before a widowmaker branch snaps loose overhead',
    greetings: [
      '*rests a gleaming felling axe lightly over one shoulder* TIMBER — hah, only kidding, {player}! Welcome to Hearthwood Camp, {pLad}!',
      'Garret Timberwright! Smell that sticky pine resin? Keeps your lungs bold and your spirit green! What do you need?',
      'Long walks suit an elf, long axes suit a logger — I am lucky enough to be both! How fares Day {day}, {player}?',
    ],
    tavernGreetings: [
      '*grins wide, tossing a pine needle off his cloak* Ha! Made it to the taproom before last call, {player}! Sit right here, {pLad}!',
      'Six cords split since sunup — my mug better be as deep as a stump hollow!',
    ],
    identity: [
      'Garret Timberwright, Master Logger of Hearthwood Camp. Yes, an elf who loves a crisp axe — a wise woodsman thins storm-broken trunks so young saplings can finally drink sunlight!',
      'Every hearth log, beam, and resin jar feeding Oakhaven starts right under these tall crowns.',
    ],
    personal: [
      'Every felled pine earns two tucked cones in the moss. Take with gratitude, give back with patience — old woodsman law.',
      'Pine resin glues my sleeves shut twice a week, yet Tanner Vaelen buys every sticky jar I haul in!',
    ],
    craft: [
      'Upgrade from stone axe to iron or steel as soon as you can — saves hours and shakes loose rare hardwood knots.',
      'Harvest pine resin early for leather curing, waterproof torches, and sturdy arrows.',
    ],
    rumors: [
      'Heard one ancient hollow pine humming like a low harp when the north wind hit it — drew a chalk leaf on the bark so nobody touches it.',
      'Quarrymaster Durnan swears stone beats timber every time, yet notice whose pine beams hold up his mine ceilings!',
    ],
    flirt: [
      '*gives a playful grin, leaning on his axe haft* Careful flashing that {pPretty} smile in a timber yard, {player} — you might fell a grown elf straight off his boots, {pLad}!',
      'Sweeter than spring maple sap, aren’t you, {pCharm} {player}?',
    ],
    spouse: [
      'I planted a young oak sapling on the day you became my {pSpouse}, {player} — going to watch it grow tall right beside us.',
      'Smell like pine and sunshine, {pDear} — come collect a hug!',
    ],
    duel: [
      'Ho! Watch the reach, {pLad} — an elf with a logger’s shoulders swings fast!',
    ],
    farewell: [
      'Watch the high branches and breathe deep, {player}!',
      'Leave two saplings for every tall trunk, {pLad}!',
    ],
    signatureQuestions: [
      { id: 'sig_grt_1', label: 'The singing hollow pine?', text: 'Tell me about that ancient humming pine tree!', category: 'world', topicHint: 'rumors' },
      { id: 'sig_grt_2', label: 'Why an elf logs?', text: 'How do you balance felling trees with caring for the woods?', category: 'personal', topicHint: 'personal_life' },
    ],
  },

  npc_hearth_quarry: {
    archetype: 'gruff_veteran',
    traitLabel: 'Granite-Jawed Foreman',
    favoriteDish: 'crisp Cornish-style meat pasties easy to hold with coal-dusted fingers',
    hobby: 'polishing strange banded river agates and glowing quartz points in a barrel of sand',
    treasuredMemory: 'cracking open a hollow granite boulder to reveal a pocket of violet crystal shimmering by single lamp-light',
    petPeeve: 'shoddy loose pit-props and miners who forget to check their oil wick before stepping underground',
    secret: 'I keep the prettiest violet crystal shard wrapped in flannel inside my shirt pocket — reminds me ugly rough stone often hides pure beauty inside.',
    animalNote: 'Little blind cave beetles always crawl uphill right before underground water rises — saved my crew twice.',
    musicTaste: 'deep echoing pickaxe chants that bounce off quarry walls',
    nightFear: 'the sudden soft whisper of loose shale dripping behind a lantern before a cave-in',
    greetings: [
      '*knocks grey quarry dust off his thick leather apron* Watch your footing near the cut ledge, {player}! Granite, coal, or iron ore today, {pLad}?',
      'Quarrymaster Durnan of Ashcrag! Deep seams wait for nobody — what drags you up the slope on Day {day}?',
      'Hmph! Stout pair of boots on you, {player} — good sign in a quarry. Speak up!',
    ],
    tavernGreetings: [
      '*shakes his braided beard free of grit* Ah, {player}! Coal tastes dreadful unless chased by cold ale — join me, {pLad}!',
      'Tell Garret his timber is only decent because it holds up MY stone walls!',
    ],
    identity: [
      'Durnan, foreman of Ashcrag Quarry northeast of the Hearth. Every flagstone, chimney block, and heavy hearth wall in Oakhaven began right here under my wedges.',
      'Stone doesn’t lie, doesn’t gossip, and doesn’t rot — treat it right and your house outlives three kings.',
    ],
    personal: [
      'People think quarry work is all grey dust. Wait till you split a dull granite lump and find clear violet quartz winking back like hidden stars.',
      'Garret at the lumber camp and I trade insults over wood versus rock every Friday — then split a plate of meat pasties.',
    ],
    craft: [
      'Stone walls shrug off fire arrows and undead fists far better than plain pine — fortify outer ramparts with cut granite!',
      'Never delve deep into dungeon shafts without spare torches and a hearty meat pasty in your belt.',
    ],
    rumors: [
      'My eastern trench tapped an old paved highway buried six feet beneath the ash — dressed smoother than anything built in a hundred years.',
      'When we blasted the lower ledge Tuesday, warm sulfur smoke puffed out for five straight minutes. Deep veins run hot toward the west.',
    ],
    flirt: [
      '*squints in surprise, then booms a warm embarrassed laugh* Well split my bedrock! A {pPretty} {pLad} cracking straight through old Durnan’s granite crust?! {nEmoteBlush} You might just be the rarest gem I ever unearthed, {player}.',
      'Watch out tossing warm looks at a dwarf foreman, {pCharm} {player} — I mine for keeps!',
    ],
    spouse: [
      'Used to think violet quartz was the brightest thing in the earth, till I married my {pSpouse}, {player}.',
      'Brought you a smooth polished agate from the cut today, {pDear}.',
    ],
    duel: [
      'Try chipping a quarryman? Hah! Swing your hardest, {pLad} — I have taken falling rocks harder!',
    ],
    farewell: [
      'Keep solid stone beneath your heels, {player}.',
      'Check your lantern wick before any dark door, {pLad}!',
    ],
    signatureQuestions: [
      { id: 'sig_dur_1', label: 'The hidden quartz pocket?', text: 'What is the rarest discovery you ever cracked open in the quarry?', category: 'personal', topicHint: 'past_memory' },
      { id: 'sig_dur_2', label: 'The buried highway?', text: 'Tell me about the strange ruins or rumors beneath Ashcrag!', category: 'world', topicHint: 'rumors' },
    ],
  },

  npc_oak_tavernkeeper: {
    archetype: 'warm_hearth',
    traitLabel: 'Soul of the Taproom',
    favoriteDish: 'slow-simmered venison pottage with thyme dumplings',
    hobby: 'memorizing every patron’s favorite mug, seat, and quiet heartbreak without ever spilling secrets',
    treasuredMemory: 'the first packed Blood Moon shelter night when forty frightened villagers sang until dawn drowned out the howling outside',
    petPeeve: 'brawlers breaking good oak chairs instead of stepping outside onto the soft mud',
    secret: 'I keep a kettle of free soup simmering on the back hook for anyone who whispers "cold road tonight" across the bar.',
    animalNote: 'The tavern hearth-cat Ember sleeps curled right beside the brass fender and hisses only at cheaters at dice.',
    musicTaste: 'warm roaring fiddles, soft ballads, and everyone singing the chorus together',
    nightFear: 'hearing a regular’s familiar stool stay empty three evenings running',
    greetings: [
      '*polishes a gleaming oak tankard with a bright grin* Welcome to The Ember & Flagon, {player}! Shake the {weather} off your cloak — ale is cool, hearth is roaring, and your stool is waiting, {pLad}!',
      'Barkeep Rowan at your tap! Hot pottage, golden mead, a clean room until dawn, or the tastiest gossip in Oakhaven?',
      'Ah, there’s a face that lifts the whole room! Pull right up to the fire, {player}.',
    ],
    tavernGreetings: [
      '*slides a coaster briskly down the oak* Evening crowd is in fine voice tonight, {player}! What will warm your bones, {pLad}?',
      'Best seat in the house just opened beside the fender — sit, breathe, and let the road melt off your shoulders!',
    ],
    identity: [
      'Rowan, keeper of The Ember & Flagon in Oakhaven. More than poured ale — a tavern is a village’s beating heart when the fog wraps the walls.',
      'I listen to every triumph, mend half the quarrels with hot soup, and teach hearty hearth recipes to anyone willing to chop onions without crying!',
    ],
    personal: [
      'Some heroes hold gates with shields; I hold spirits together with dumplings, honey mead, and a lantern hung bright above the porch.',
      'Every notch behind my bar tells a story — weddings toasted, foals born, frosts survived.',
    ],
    craft: [
      'A proper cooked meal paired with mead or spiced ale buffs your resilience far better than raw camp-berries.',
      'Step by the taproom near dusk when folk clock off — best hour to catch half of Oakhaven under one roof!',
    ],
    rumors: [
      'Two travelers in dark green cloaks sat counting golden Suncrest feathers in the corner booth, paid in ancient silver, and vanished before dawn.',
      'Cooper Ansel swears his next honey-mead barrel is so smooth it could make Guildmaster Thorne tap his boot!',
    ],
    flirt: [
      '{nEmoteLaugh} Oh, careful leaning over my bar with that {pPretty} grin, {player} — the whole taproom will start placing bets on us! {nEmoteBlush} ...Though I certainly would not mind pouring you a private glass after closing, {pLad}.',
      'I hear a hundred smooth lines every Friday, {pCharm} {player} — funny how yours is the only one that feels true.',
    ],
    spouse: [
      'A whole tavern full of laughter, yet closing time with my {pSpouse} beside the dying embers is still my favorite hour, {player}.',
      'Saved the very best dumpling bowl right on the back hook for you, {pDear}.',
    ],
    duel: [
      'Wait till I set this tray down — alright, step outside into the mud, {pLad}! Never mess with a barkeep who breaks up dwarf arm-wrestling!',
    ],
    farewell: [
      'Hearth stays lit till you walk back through that door, {player}!',
      'Safe roads and warm suppers, {pLad}!',
    ],
    signatureQuestions: [
      { id: 'sig_orw_1', label: 'The secret soup kettle?', text: 'What traditions keep The Ember & Flagon feeling like home?', category: 'personal', topicHint: 'personal_life' },
      { id: 'sig_orw_2', label: 'That Blood Moon chorus?', text: 'What is your most cherished memory in this tavern?', category: 'personal', topicHint: 'past_memory' },
    ],
  },

  npc_oak_brewer: {
    archetype: 'boisterous_merry',
    traitLabel: 'Jolly Copper-Kettle Maestro',
    favoriteDish: 'beer-battered river pike with crisp salted turnip chips',
    hobby: 'sniffing wild meadow herbs trying to invent a legendary new seasonal cask',
    treasuredMemory: 'tapping his very first barrel of Fae Nectar Mead and watching three dour dwarves burst into happy tears',
    petPeeve: 'impatient drinkers tapping a cider barrel a week before the yeast finishes singing',
    secret: 'I sing dwarf lullabies right into the fermentation vats at night — swear on my copper ladle it makes the bubbles finer!',
    animalNote: 'Tipsy wasps try hovering near my spilled honey barrels; Brigid showed me how to set out a saucer far away so nobody gets stung.',
    musicTaste: 'jolly bass barrel-thumping songs',
    nightFear: 'a sour wild yeast spoiling an entire autumn batch of golden mead',
    greetings: [
      '*beams behind swirling sweet barley steam* Ah, breathe that in, {player}! Malt, wild hops, and pure joy simmering in copper! What brings you by, {pLad}?',
      'Cooper Ansel of Copper Kettle Brewery! Seeking glazed crocks, foaming casks, or brewing wisdom?',
      'Good day, {player}! The yeast is humming happy despite the {weather}!',
    ],
    tavernGreetings: [
      '*raises his own golden pint proudly* Taste test in progress, {player}! Pure scientific rigor, I promise — join me, {pLad}!',
      'Wait till you smell the wildflower note on Batch Forty-Two!',
    ],
    identity: [
      'Ansel, cooper and master brewer of Oakhaven. I bend the oak staves, seal the hoops, kiln the barley, and charm Brigid’s golden honey into liquid sunlight!',
      'Bread keeps the body walking; fine mead reminds the soul why walking is worthwhile!',
    ],
    personal: [
      'Yes, I sing to my barrels after midnight! Maltster Edric laughs when I tell him, yet ask any traveler whose amber ale lands smoother on the tongue!',
      'Every spring I trade Brigid two prime mead crocks for her very first pressing of clover honey.',
    ],
    craft: [
      'Combine kilned barley malt, dried hops cones, and a glazed ceramic crock in a brewing vat for crisp tavern ale.',
      'Hold onto rare fae crystals and phoenix ash — steeped right, they yield legendary Fae Nectar Mead and Ember-Spiced Ale!',
    ],
    rumors: [
      'Heard Frostwatch Inn pays nearly double silver for warming Ember-Spiced Ale once winter gales howl across the northern pass.',
      'One of my ancient cider casks rolled off a wagon into a mossy hollow five years back — if anyone ever finds it intact, that vintage is worth a castle!',
    ],
    flirt: [
      '{nEmoteLaugh} Oho! Headier than triple-aged honey mead, aren’t you, {pPretty} {player}?! {nEmoteBlush} Careful, {pLad} — one sweet word from you and my whole head starts bubbling!',
      'I blend honey, clover, and amber malt all day, yet nothing tastes sweeter than your laugh, {pCharm} {player}!',
    ],
    spouse: [
      'Brewed forty-two fine vintages, yet marrying my {pSpouse} gets sweeter with every single day we age together, {player}!',
      'Poured your favorite mug cold off the cellar tap, {pDear}!',
    ],
    duel: [
      'HA! Roll up your sleeves then, {pLad} — lifting oak barrels builds mighty lively elbows!',
    ],
    farewell: [
      'May your cup never run dry nor bitter, {player}!',
      'Raise a glass to clear skies, {pLad}!',
    ],
    signatureQuestions: [
      { id: 'sig_ans_1', label: 'Singing to your barrels?', text: 'Do you really sing lullabies to your brewing vats?', category: 'personal', topicHint: 'song_music' },
      { id: 'sig_ans_2', label: 'The lost cider cask?', text: 'Tell me about that lost five-year cider barrel rumor!', category: 'world', topicHint: 'rumors' },
    ],
  },

  npc_oak_beekeeper: {
    archetype: 'shy_dreamer',
    traitLabel: 'Serene Hive-Whisperer',
    favoriteDish: 'warm toasted bread dripping with comb honey and crushed lavender',
    hobby: 'dipping twisted beeswax tapers sculpted like tiny golden spiral flowers',
    treasuredMemory: 'guiding a restless wild swarm gently onto her bare wrist and walking them straight into a clean woven skep without a single sting',
    petPeeve: 'folk swatting wildly at curious bees when standing still sends them right back to clover',
    secret: 'I formally "tell the bees" every bit of village news — weddings, storms, brave deeds, even your name, {player} — because old folk-law says lonely hives fly away.',
    animalNote: 'Bees recognize gentle human faces! Visit them calmly three days straight and they hum a softer key around your shoulders.',
    musicTaste: 'the golden low drone of ten thousand sunlit wings',
    nightFear: 'a bitter sudden freeze catching the cluster too far from their winter honey store',
    greetings: [
      '*lowers her linen veil with a luminous smile* Step softly past the straw skeps, {player} — I already told the bees you are a friend, {pLad}.',
      'Apiarist Brigid. Hear how mellow their hum sounds despite the {weather}? Seeking honey jars, bright candles, or a quiet pause?',
      'Blessings of clover and wax upon you, {player}. Isn’t the meadow air sweet today?',
    ],
    tavernGreetings: [
      '*hugs a warm mug of Ansel’s honey mead happily* Even in the lively taproom I can smell my own clover blossoms inside every glass, {player}!',
      'The skeps are tucked snug in straw mats for the night — lovely evening to chat, {pLad}.',
    ],
    identity: [
      'Brigid, elven apiarist of Oakhaven Meadow. While warriors guard borders with iron, my tiny golden daughters pollinate half the orchards and fields keeping us fed.',
      'Sealed honey never spoils — find a jar in an ancient tomb a thousand years old and it still tastes like summer sunshine.',
    ],
    personal: [
      'Dipping beeswax candles takes patience — one thin golden coat, cool in the breeze, dip again twenty times until the flame burns pure and smokeless.',
      'Apiarist Tamsin in Grimford raises the hardiest storm-bees I have ever seen; we swap virgin queens every spring to keep both meadows thriving.',
    ],
    craft: [
      'Plant lavender and chamomile right beside your apiary skeps for thriving meadows and precious apothecary herbs.',
      'Beeswax candles brighten dark interiors cleanly without the greasy soot of tallow lamps.',
    ],
    rumors: [
      'Two of my scout bees came home dusted in shimmering violet pollen yesterday — means rare fae-flowers opened somewhere along the sunlit ridge!',
      'Farmer Corin swears his apple yield doubled the season I moved my fourth straw skep beside his north ditch.',
    ],
    flirt: [
      '{nEmoteBlush} Oh! Sweeter than first-press clover honey, {pPretty} {player}... *giggles softly, touching her pointed ear* Do watch out, {pLad}, or I will have to tell the bees all about how fast you make my heart hum!',
      'The whole meadow feels warmer whenever you step down my path, {pCharm} {player}.',
    ],
    spouse: [
      'The very first morning after our wedding I tied a tiny white ribbon on every skep to tell the bees about my beloved {pSpouse}, {player}.',
      'Lit two spiral honey-candles on our table tonight, {pDear}.',
    ],
    duel: [
      'Oh my — gently, please, {pLad}! I promise not to whistle for ten thousand tiny allies!',
    ],
    farewell: [
      'Walk sweetly through the clover, {player}.',
      'May golden light follow every dark corner you enter, {pLad}!',
    ],
    signatureQuestions: [
      { id: 'sig_bri_1', label: 'Telling news to the bees?', text: 'Why do you whisper village news to your beehives?', category: 'personal', topicHint: 'pet_animals' },
      { id: 'sig_bri_2', label: 'Spiral beeswax candles?', text: 'Tell me about your candle-dipping hobby!', category: 'personal', topicHint: 'hobbies_dreams' },
    ],
  },

  npc_grim_tavernkeeper: {
    archetype: 'boisterous_merry',
    traitLabel: 'Fierce Warm-Hearted Hostess',
    favoriteDish: 'rich spiced mutton stew ladled thick with buttered root mash',
    hobby: 'collecting ridiculous tavern tall tales in a grease-spotted blue ledger behind the bar',
    treasuredMemory: 'running three rowdy bandits clean off her porch single-handed with a cast-iron skillet and a bellow that woke Elder Rowan',
    petPeeve: 'dirty wet boots propped up on her freshly waxed pine benches',
    secret: 'I keep two spare dry woolen cloaks hung behind the pantry door to lend drenched scouts who come in shivering.',
    animalNote: 'Big ginger tomcat Marmalade rules the porch railing — even Shadow Worgs politely cross the street around him.',
    musicTaste: 'rollicking fiddle jigs fast enough to rattle the pewter plates',
    nightFear: 'running out of spices right when a miserable rainstorm traps ten grumpy patrols indoors',
    greetings: [
      '*ladles steaming stew with a broad, welcoming smile* Get yourself inside out of that miserable {weather}, {player}! Spiced mutton is bubbling and my beds have fresh straw, {pLad}!',
      'Hostess Maeve of Grimford Crossing! Eat warm, drink merry, and keep your muddy boots OFF my good benches!',
      'Ah, look what the road blew in — a sight far prettier than fog! What can I pour you, {player}?',
    ],
    tavernGreetings: [
      '*winks across a busy counter* Grab that stool beside the stone hearth before Edric claims it, {player}! First bowl is hot as dragon breath!',
      'Tonight’s stew has an extra pinch of wild garlic, {pLad} — keeps both winter chills AND vampires respectful!',
    ],
    identity: [
      'Maeve, hostess of Grimford’s taproom. Half cook, half innkeeper, half bouncer with a well-seasoned cast-iron skillet!',
      'Oakhaven’s tavern has polished wainscoting; mine has thicker stew, louder laughs, and zero patience for stiff collars.',
    ],
    personal: [
      'Whenever some bragging mercenary swears he wrestled a three-headed wyvern bare-handed, I write it word for word in my Blue Book of Lies. Best winter reading alive!',
      'Rowan over at The Ember & Flagon is a dear friend, though I will fight anyone claiming {nHis} dumplings beat my spiced mutton.',
    ],
    craft: [
      'Rest in a proper tavern bed whenever frost chills you deep or your wounds run heavy — dawn feels twice as kind after clean sheets.',
      'Always pack dry trail stew and berry cider before trekking south toward Thornmire.',
    ],
    rumors: [
      'A frost-rimed scout staggered in Tuesday swearing an enormous blue wyvern banked straight over the mountain gate chasing a storm cloud.',
      'Someone left a tiny carved wooden crown tucked beside Marmalade’s milk saucer this morning — still have no clue who!',
    ],
    flirt: [
      '{nEmoteLaugh} HA! Well look at the bold {pLad} winking at Maeve across the stewpot! {nEmoteBlush} Careful, {pPretty} {player} — I chase off bandits with a skillet, yet for someone as {pCharm} as you I might bake an extra pie!',
      'Keep pouring smooth talk like that and I will hand you the tavern apron and a kiss beside the hearth!',
    ],
    spouse: [
      'Half the frontier dreams of my mutton stew, yet only my {pSpouse} gets the midnight kisses after the sign turns over, {player}!',
      'Sit right down, {pDear} — saved the crispiest corner pie just for you!',
    ],
    duel: [
      'Oh, you want to meet Old Iron — my cast-iron skillet?! Step outside and grin, {pLad}!',
    ],
    farewell: [
      'Keep your belly loud with laughter, not hunger, {player}!',
      'Come back dry and grinning, {pLad}!',
    ],
    signatureQuestions: [
      { id: 'sig_mae_1', label: 'The skillet story?', text: 'Is it true you chased off three bandits with a skillet?', category: 'personal', topicHint: 'joke_story' },
      { id: 'sig_mae_2', label: 'Your Blue Book of Lies?', text: 'Tell me about the tall tales you write down behind the bar!', category: 'personal', topicHint: 'hobbies_dreams' },
    ],
  },

  npc_grim_brewer: {
    archetype: 'witty_rogue',
    traitLabel: 'Bold Frontier Maltster',
    favoriteDish: 'sharp cheddar toasted black on stout-soaked rye bread',
    hobby: 'tinkering with wild experimental flavors — blackberry-mint cider, smoked spruce ale, ginger mead',
    treasuredMemory: 'the summer his blackberry-mint cider cleared out every single bottle at the harvest fair in under an hour',
    petPeeve: 'Cooper Ansel insisting tradition forbids tossing crushed pine tips into a mash tun',
    secret: 'I did accidentally blow the oak bung straight through a cellar plank on Batch Nineteen — still blame a squirrel.',
    animalNote: 'Barn mice get horribly dizzy nibbling discarded warm barley grain — I sweep it out fast so Maeve’s cat doesn’t cheat.',
    musicTaste: 'snappy tavern limericks and cheeky banjo plucks',
    nightFear: 'exploding his prized winter spruce-stout right before Frost-Eve tasting',
    greetings: [
      '*raises a wooden tasting spoon dramatically* Hold still, {player} — fancy being the brave soul to sample a wild frontier brew? Or just chatting, {pLad}?',
      'Maltster Edric of Grimford! Stout ale, crisp berry cider, and only MINIMAL cellar explosions this month!',
      'Step right in past the oak vats, {player}! Smells like toasted barley and reckless genius in here!',
    ],
    tavernGreetings: [
      '*grins over a dark foam-topped pint* Ignore Garin — I did NOT end up putting pork rind in the winter ale! Mostly! Sit down, {player}!',
      'Cheers, {pLad}! Tell me honest: berry cider or stout tonight?',
    ],
    identity: [
      'Edric, master brewer and maltster of Grimford Crossing. If Ansel is a dignified violinist of barley, I am the wild fiddler setting the dance floor smoking!',
      'Frontier harvests are fierce and tart — wild berries, hardy barley, spruce tips — so my casks carry real bite.',
    ],
    personal: [
      'Half my experimental batches turn out miraculous; the other half strip old rust clean off Smith Orin’s hinges. Zero waste!',
      'Truth is, Tamsin’s rugged frontier honey saves my wildest recipes every single time.',
    ],
    craft: [
      'Ferment wild berries into bright fruit cider when barley runs low — cheaper, brisker, and travelers adore the crisp tang!',
      'Pair brewing vats with sturdy cellar storage so casks age cool and steady.',
    ],
    rumors: [
      'Found a patch of crimson frost-berries high on a north hill — sour enough to turn your nose inside out, which means they will ferment like pure magic!',
      'Batch Nineteen’s oak bung is STILL stuck three inches deep in my cellar rafter like an arrow.',
    ],
    flirt: [
      '*gives a theatrical bow nearly spilling his ladle* Ah, {pPretty} {player} — far bolder than berry cider and twice as intoxicating! {nEmoteBlush} Wait, did I actually just make myself blush? Good grief, {pLad}!',
      'I would name my very grandest vintage after you, {pCharm} {player} — sweet fire with an unforgettable kick!',
    ],
    spouse: [
      'Wildest, luckiest batch I ever pulled off was convincing you to become my {pSpouse}, {player}!',
      'Chilled two cups of blackberry-mint cider — your favorite — waiting indoors, {pDear}!',
    ],
    duel: [
      'On guard, {pLad}! I dodge flying oak bungs for a living — my reflexes are legendary!',
    ],
    farewell: [
      'Stay fizzy and never go flat, {player}!',
      'Bring me strange berries if you spot any out yonder, {pLad}!',
    ],
    signatureQuestions: [
      { id: 'sig_edr_1', label: 'The Batch Nineteen bang?', text: 'What really happened with your exploding cellar barrel?', category: 'personal', topicHint: 'joke_story' },
      { id: 'sig_edr_2', label: 'Wild experimental brews?', text: 'What is the wildest drink or food you have ever made?', category: 'personal', topicHint: 'food_favorite' },
    ],
  },

  npc_grim_beekeeper: {
    archetype: 'warm_hearth',
    traitLabel: 'Hardy Storm-Apiarist',
    favoriteDish: 'spiced oat biscuits drizzled heavy with dark buckwheat honey',
    hobby: 'braiding thick insulated winter-straw hoods for every single hive box',
    treasuredMemory: 'opening her hives after the cruellest blizzard in ten years and hearing every single colony roar awake hungry and strong',
    petPeeve: 'bears and clumsy adventurers bumping her skep stands',
    secret: 'My bees actually love Edric’s silly whistling — whenever he strolls past carrying berries, they practically dance around his hat.',
    animalNote: 'Frontier honeybees are darker, fuzzier, and twice as brave in wind as gentle meadow bees — just like Grimford folk!',
    musicTaste: 'bright cheerful humming and crackling autumn bonfires',
    nightFear: 'a hungry crag bear discovering the sweet scent of her south apiary before frost sends it to sleep',
    greetings: [
      '*tucks a dark braid beneath her woven straw brim, grinning warmly* Careful stepping past the south skeps, {player} — my girls are tough frontier flyers, yet friendly to honest folk, {pLad}!',
      'Apiarist Tamsin! Dark honey thick as autumn gold and clean beeswax candles for your lantern. What brings you by?',
      'Good morning — wait, {weather} makes every hour look dramatic! Come share a spoon of fresh comb, {player}!',
    ],
    tavernGreetings: [
      '*raises a warm mug of spiced mead* Here is to hard work and zero bee-stings on the nose, eh {player}?!',
      'Lovely seeing you unwind inside where the wind cannot howl, {pLad}!',
    ],
    identity: [
      'Tamsin, beekeeper south of Grimford Sawmill. Brigid raises graceful meadow bees in Oakhaven; I breed sturdy, fuzzy storm-bees that shrug off cold river fog and still fill every comb!',
      'Without our honey, Edric loses his finest mead and half the infirmary’s cough syrups turn bitter as bark.',
    ],
    personal: [
      'Dark late-season buckwheat honey tastes almost like toasted caramel and autumn leaves — spoonful before a cold patrol wakes your blood clean up!',
      'I got stung six times my very first week keeping skeps and laughed right through it — knew then these stubborn little buzzers were my kin.',
    ],
    craft: [
      'Keep your apiaries stocked with straw wrapping before winter bites; healthy colonies burst back into full wax production right on Spring Day 1.',
      'Honey pairs with almost every baked treat AND heals coughs when stirred into hot herbal tea.',
    ],
    rumors: [
      'One morning I found huge muddy claw tracks stopped ten paces short of my hives — seems my fuzzy girls chased a full-grown boar clean back into the ditch!',
      'Edric swears dark buckwheat honey turns stout into "liquid courage," though I suspect he just likes licking the wooden spoon.',
    ],
    flirt: [
      '{nEmoteLaugh} Oho, careful dipping your finger straight in the honey pot, {pPretty} {player}! {nEmoteBlush} I might sting a fool, {pLad}, yet for a {pCharm} smile like yours I am pure melted wax!',
      'You make my chest buzz louder than all six hives at noon, {player}!',
    ],
    spouse: [
      'Tough as frontier wind outside, soft as warm honey beside my {pSpouse} indoors — that is me, {player}.',
      'Drizzled extra dark buckwheat honey over your biscuits this morning, {pDear}!',
    ],
    duel: [
      'Hah! Step light, {pLad} — a woman who stares down angry swarms doesn’t blink at a wooden blade!',
    ],
    farewell: [
      'Stay sweet, stay sturdy, and outbuzz the storm, {player}!',
      'Stop by for fresh comb whenever the road turns bitter, {pLad}!',
    ],
    signatureQuestions: [
      { id: 'sig_tam_1', label: 'Bees vs the wild boar?', text: 'Did your bees really chase off a whole wild boar?', category: 'personal', topicHint: 'pet_animals' },
      { id: 'sig_tam_2', label: 'Dark buckwheat honey?', text: 'What is your favorite honey treat to bake?', category: 'personal', topicHint: 'food_favorite' },
    ],
  },
};

// ============================================================================
// DETERMINISTIC PROCEDURAL PROFILES FOR ALL GENERATED REGIONAL NPCS
// ============================================================================
const PROCEDURAL_TRAIT_POOL: Array<{ archetype: NpcVoiceArchetype; label: string }> = [
  { archetype: 'warm_hearth', label: 'Kind-Hearted Neighbor' },
  { archetype: 'gruff_veteran', label: 'Salt-of-the-Earth Hand' },
  { archetype: 'witty_rogue', label: 'Quick-Tongued Local' },
  { archetype: 'scholarly_sage', label: 'Curious Chronicler' },
  { archetype: 'shy_dreamer', label: 'Stargazing Soul' },
  { archetype: 'stoic_warden', label: 'Steady Frontier Pillar' },
  { archetype: 'boisterous_merry', label: 'Loud & Good-Humored' },
  { archetype: 'mystic_grim', label: 'Ash-Touched Watcher' },
];

const PROC_DISHES = [
  'crispy garlic flatbread brushed with herb butter',
  'spiced apple dumplings drenched in clover honey',
  'smoked river trout flaked over warm barley porridge',
  'thick hunter’s stew simmered with juniper and wild mushrooms',
  'char-grilled boar ribs glazed in tangy berry vinegar',
  'flaky cheese-and-leek hand pies straight off the hearthstone',
  'roasted winter squash dusted with sweet ash-salt',
  'buttered oat biscuits paired with hot ginger tea',
  'honey-cured ham sliced thick between crusty rye crusts',
  'warm poached pears steeped in spiced autumn cider',
];

const PROC_HOBBIES = [
  'pressing colorful autumn leaves and wild herbs inside a flat slate box',
  'whittling tiny wooden foxes and hounds out of scrap firewood',
  'skipping flat stones across calm pools whenever chores wrap early',
  'collecting oddly speckled bird feathers dropped along the town fence',
  'tinkering with homemade wind-chimes strung from old brass keys',
  'sketching passing cloud shapes with a stub of hearth charcoal',
  'braiding bright lucky cords out of spare red and gold wool',
  'memorizing old pre-Cataclysm proverbs traded by caravan drivers',
  'polishing smooth river pebbles until they shine like wet glass',
  'mapping every hidden shortcut and berry thicket within two leagues',
];

const PROC_MEMORIES = [
  'the very first winter our whole village pooled dry firewood into one giant square blaze so nobody froze',
  'watching a pair of wild silver foxes play right across the frosted lane before sunup',
  'sharing my last warm apple tart with a soaked courier who later rode back with medicine during a fever',
  'hearing the waystone bells ring clear across five hills on the morning the north road reopened',
  'staying up until dawn on Midsummer watching green shooting stars flicker straight past the pale moon',
  'helping haul a stuck caravan axle out of waist-deep mud while everybody laughed in the pouring rain',
  'baking a crooked three-layer honey cake for a neighbor’s wedding that still vanished down to the last crumb',
  'spotting a golden griffin silhouette glide silent across bright sunset clouds high overhead',
];

const PROC_PEEVES = [
  'folks who leave the paddock gate unlatched right before dusk',
  'travelers tracking wet swamp mud across dry hearth rugs',
  'loud braggarts who vanish the moment actual fence-mending begins',
  'rain dripping straight down the back of my collar through a loose shingle',
  'dull knives masquerading as proper tools',
  'folk tossing good leftover bread crusts instead of feeding the birds',
];

const PROC_SECRETS = [
  'I quietly leave a saucer of warm milk beside the back barrel every full moon for the stray hounds',
  'I still keep a smooth lucky pebble from my childhood creek buttoned inside my collar',
  'Sometimes I sneak out onto the terrace stairs just to watch sunrise before a single soul wakes up',
  'I once traded a fine silver button for a dreadful wooden flute — still practice secretly when everyone is at market',
  'I write down the names of every kind traveler who actually asks how my day went',
  'I dream of visiting all five provinces before my knees grow too stiff for the road',
];

const PROC_ANIMALS = [
  'A plump speckled robin lands on my windowsill nearly every morning demanding bread crumbs.',
  'The village hounds always trot behind me half a block hoping my apron hides jerky.',
  'Barn swallows swooping under the roof eaves make better weather prophets than any almanac.',
  'A cheeky red fox sometimes sits calm at the gate edge at dusk watching the lanterns flicker on.',
  'Old farm goats will happily chew through a wooden buckle if you look away for three heartbeats!',
  'Tiny golden fireflies crowd the creek rushes whenever the evening air turns soft and humid.',
];

const PROC_MUSIC = [
  'brisk fiddle reels that get dusty boots tapping against the planks',
  'soft wooden flute melodies drifting gently across quiet dusk',
  'booming tavern choruses where everybody forgets half the second verse',
  'slow hearthside harp airs that soothe aching shoulders after a haul',
  'cheerful rhythmic whistling that makes long chores feel half as heavy',
  'steady traveling drumbeats borrowed from caravan escorts',
];

const PROC_FEARS = [
  'waking up to an unnatural silence where not even the dawn birds dare to chirp',
  'losing a dear neighbor out in heavy mist before the watch horn can rally',
  'a cruel early blizzard burying the storehouse lanes three feet deep',
  'hearing heavy winged shadows circle overhead when the clouds hang low and red',
  'a stray spark catching dry winter thatch while everyone sleeps',
];

const COVEN_PROFILE_BASE: Partial<NpcCharacterProfile> = {
  archetype: 'mystic_grim',
  traitLabel: 'Pale-Lantern Acolyte',
  favoriteDish: 'bitter black-root broth and thin salted oat wafers',
  hobby: 'inscribing tiny bone tallies recording souls who passed without fear',
  musicTaste: 'hollow iron bells tolled slow beneath misty eaves',
  nightFear: 'the final stillness where neither ash nor memory endures',
};

export function getNpcCharacterProfile(params: {
  npcId?: string;
  npcName: string;
  occupation?: WorldNPC['occupation'];
  race?: RaceId;
  gender?: CharacterGender;
  townName?: string;
  faction?: string;
}): NpcCharacterProfile {
  if (params.npcId && NAMED_NPC_PROFILES[params.npcId]) {
    return NAMED_NPC_PROFILES[params.npcId];
  }

  const key = `${params.npcId ?? ''}|${params.npcName}|${params.occupation ?? ''}`;
  const h = hashProfileSeed(key);
  const pick = <T,>(arr: T[], salt: number): T => arr[(h + salt * 2654435761) % arr.length];

  const isCoven =
    params.faction === 'coven' ||
    /coven|warlock|acolyte|necromanc/i.test(params.npcName);

  const trait = isCoven
    ? { archetype: 'mystic_grim' as NpcVoiceArchetype, label: 'Pale-Lantern Acolyte' }
    : pick(PROCEDURAL_TRAIT_POOL, 1);

  const dish = isCoven ? COVEN_PROFILE_BASE.favoriteDish! : pick(PROC_DISHES, 2);
  const hobby = isCoven ? COVEN_PROFILE_BASE.hobby! : pick(PROC_HOBBIES, 3);
  const memory = pick(PROC_MEMORIES, 4);
  const peeve = pick(PROC_PEEVES, 5);
  const secret = pick(PROC_SECRETS, 6);
  const animalNote = pick(PROC_ANIMALS, 7);
  const musicTaste = isCoven ? COVEN_PROFILE_BASE.musicTaste! : pick(PROC_MUSIC, 8);
  const nightFear = isCoven ? COVEN_PROFILE_BASE.nightFear! : pick(PROC_FEARS, 9);
  const first = params.npcName.split(' ')[0];
  const town = params.townName ?? 'this settlement';
  const occ = params.occupation ?? 'villager';

  return {
    archetype: trait.archetype,
    traitLabel: trait.label,
    favoriteDish: dish,
    hobby,
    treasuredMemory: memory,
    petPeeve: peeve,
    secret,
    animalNote,
    musicTaste,
    nightFear,
    greetings: isCoven
      ? [
          `*raises a pale violet lantern* Tread quiet, {player}. Few of the warm-blooded seek ${first} of their own accord, {pLad}.`,
          `Ash remembers every footprint, {player}. Speak your mind before the watch wanders past.`,
        ]
      : [
          `{nEmoteNod} Good to catch sight of you around ${town}, {player}! How is the road treating a sturdy {pLad} on Day {day}?`,
          `{nEmoteWipe} Well met, {player}! ${first} here — keeping busy as a ${occ} and dodging this {weather}. What brings you over?`,
        ],
    identity: [
      `I am ${params.npcName}, ${occ} here in ${town}. Most folks know me by my habit of ${hobby} once the day’s work quiets down.`,
      `Born with stubborn boots and a soft spot for ${dish}. Life as a ${occ} in ${town} isn’t glamorous, {pLad}, yet it keeps neighbors standing.`,
    ],
    personal: [
      `When my shift finally ends, nothing clears my mind faster than ${hobby}. Well — that and a good plate of ${dish}!`,
      `Honestly, {pLad}, ${peeve} drives me up the timber wall — yet moments like ${memory} remind me why I never left ${town}.`,
    ],
    craft: [
      `Every trade around ${town} leans on another. Keep honest tools, check local shortages, and never skimp on steady preparation, {pLad}.`,
    ],
    rumors: [
      `Just yesterday a passerby near ${town}’s gate swore they heard strange bells echoing off the terraces where no chapel stands.`,
      `Caravan hands whisper that rare mythical beasts roam boldest right before the season shifts across {region}.`,
    ],
    flirt: [
      `{nEmoteBlush} Oh, my! A {pPretty} {pMan} like you sweet-talking a humble ${occ} of ${town}? Careful, {player} — my heart skips fast when smiled at like that, {pLad}!`,
      `You brighten this whole corner of ${town}, {pCharm} {player}. Stay and chat with me a little longer?`,
    ],
    spouse: [
      `Coming home to my {pSpouse} beats every grand castle tale any bard ever sang, {player}.`,
      `I was just thinking of fixing ${dish} for supper tonight, {pDear}!`,
    ],
    duel: [
      `A friendly honor bout with ${first}? *grins and squares shoulders* Don’t underestimate a ${occ} of ${town}, {pLad}!`,
    ],
    farewell: [
      `Walk clear and keep your spirits warm, {player}. ${town} is brighter when you visit, {pLad}!`,
      `Mind the fog out past the fence, {player} — bring back a good tale next time!`,
    ],
    signatureQuestions: [
      {
        id: `sig_proc_${h % 9999}_1`,
        label: 'Hobbies & favorites?',
        text: 'What hobbies and favorite foods keep your spirits up here?',
        category: 'personal',
        topicHint: 'hobbies_dreams',
      },
      {
        id: `sig_proc_${h % 9999}_2`,
        label: 'A treasured memory?',
        text: 'What is a favorite memory or little secret from your life here?',
        category: 'personal',
        topicHint: 'past_memory',
      },
    ],
  };
}

// ============================================================================
// GENDER-PAIR ROMANCE, CAMARADERIE, & RACE-TO-RACE BANTER
// ============================================================================
export function getGenderPairFlirtPool(
  npcGender: CharacterGender,
  playerGender: CharacterGender,
  isSpouse: boolean,
  romance: number
): string[] {
  const pair = getGenderPairTag(npcGender, playerGender);
  if (isSpouse) {
    if (pair === 'mf') {
      return [
        '{nEmoteBlush} Still flirting with your own husband in the middle of the lane, {player}? *grins fondly* You are as lovely today as the morning we spoke our vows, my wife.',
        'Come here, my radiant wife — let the neighbors see how lucky a man I am, {player}.',
      ];
    }
    if (pair === 'fm') {
      return [
        '{nEmoteLaugh} Still sweeping your wife off her feet, {player}? *leans close smiling* Handsome rascal — come home early tonight, my husband.',
        'Every time you look at me like that, my husband, my knees turn right back to spring clover, {player}.',
      ];
    }
    if (pair === 'ff') {
      return [
        '{nEmoteBlush} *catches your hand with a warm laugh* Still courting your own wife right under the lantern light, {player}? Truly the loveliest woman in all five provinces.',
        'My heart stays full whenever you walk through our door, my dear wife. Nobody else compares, {player}.',
      ];
    }
    return [
      '{nEmoteLaugh} *clasps your shoulder, smiling soft* Still making your husband grin like a fool, {player}? Best man in the realm, and somehow you are mine.',
      'Proud to walk beside you every single day, my handsome husband. Save supper by the fire for us tonight, {player}.',
    ];
  }

  if (romance >= 40) {
    if (pair === 'mf') {
      return [
        '*his gaze lingers warmly* Every lane feels brighter the second a lovely woman like you steps into it, {player}. Stay beside me a little longer?',
        '{nEmoteBlush} Careful, {player} — a man can only withstand so many radiant smiles before he starts carving a betrothal ring!',
      ];
    }
    if (pair === 'fm') {
      return [
        '{nEmoteBlush} You certainly know how to make a woman’s heart race, you handsome rogue! Stop leaning so close unless you mean to steal a kiss, {player}.',
        '*smiles softly, brushing back her hair* Most men talk of swords and silver; I could listen to your voice till sunrise, {player}.',
      ];
    }
    if (pair === 'ff') {
      return [
        '{nEmoteBlush} *smiles softly, touching your sleeve* You are far too radiant for my peace of mind, {player}. Tell me you linger by my door on purpose?',
        '*laughs warmly, cheeks glowing rose* Between the two of us, {player}, you are the loveliest sight anywhere in {region}.',
      ];
    }
    return [
      '{nEmoteBlush} *meets your eyes with a low, warm grin* You have a way of knocking the wind right out of a man, {player}. Stay past dusk with me tonight?',
      '*gives a gentle chuckle* Handsome, brave, and talking sweet right here in the open — you really are trying to steal my heart, {player}.',
    ];
  }

  // Early/light flirt (stranger to warm crush)
  if (pair === 'mf') {
    return [
      '{nEmoteBlush} Well now — a lovely lass paying me court in broad daylight! You have just improved my entire week, {player}.',
      '*raises an amused, pleased brow* Smooth words, fair {player}. Do you charm every fellow in {town} like that, or am I lucky today?',
    ];
  }
  if (pair === 'fm') {
    return [
      '{nEmoteBlush} Oh! Look at you, turning on the charm like a dashing tavern ballad, {player}! Go on, I am listening.',
      '*tilts her head with a playful smile* Handsome face AND polite manners? Careful, {player}, you will set the whole square talking!',
    ];
  }
  if (pair === 'ff') {
    return [
      '{nEmoteBlush} Oh, goodness — coming from a woman as lovely as you, {player}, that compliment just made my whole afternoon sparkle!',
      '*gives a shy, delighted grin* Careful flattering me like that, {player} — I might start saving the finest seat beside me just for you!',
    ];
  }
  return [
    '{nEmoteBlush} Hah — didn’t expect a bold fellow like you to make me blush today, {player}! Honest? I do not mind one bit.',
    '*cracks a crooked, pleased grin* Smooth tongue on you, {player}. Keep smiling like that and the first pint tonight is on me.',
  ];
}

export function getGenderPairCamaraderieLines(
  npcGender: CharacterGender,
  playerGender: CharacterGender
): string[] {
  const pair = getGenderPairTag(npcGender, playerGender);
  if (pair === 'ff') {
    return [
      'Always lifts my heart seeing another strong woman walking these rough trails with her head held high, {player}!',
      'Us frontier women hold twice the sky upright and still remember where we put our boots, eh sister?',
    ];
  }
  if (pair === 'mm') {
    return [
      'Good to swap honest words with a sturdy brother-in-arms, {player} — frontier stays friendlier that way!',
      'From one weathered fellow to another, {player}: keep your shoulders loose and your friends close.',
    ];
  }
  if (pair === 'fm') {
    return [
      'Nice to see a gentleman out here who actually listens instead of just swinging his sword at every bush, {player}!',
      'Folk talk fondly of a dependable lad who still takes time to check on his neighbors, {player}.',
    ];
  }
  return [
    'Folks out past the walls underestimate a sharp-eyed lass at their own peril — you prove it daily, {player}!',
    'Always an honor sharing the fire with a brave lady who gives the frontier no quarter, {player}.',
  ];
}

export function getRaceBanterLine(
  npcRace?: RaceId,
  playerRace?: RaceId,
  playerGender: CharacterGender = 'male'
): string | null {
  if (!playerRace) return null;
  const effectiveNpc = npcRace ?? 'human';
  const lad = playerGender === 'female' ? 'lass' : 'lad';

  if (effectiveNpc === playerRace) {
    if (effectiveNpc === 'dwarf') {
      return 'Good to see stout dwarf-kin striding {town}’s lanes! Nothing beats solid heels on honest stone, eh {pKin}?';
    }
    if (effectiveNpc === 'elf') {
      return 'A quiet blessing meeting another elf so far from the old singing groves. May the green remember our steps, {pKin}.';
    }
    if (effectiveNpc === 'ashborn') {
      return 'Warm ember to warm ember, {pKin}. Few outlanders truly understand ashborn blood the way our own do.';
    }
    if (effectiveNpc === 'goblin') {
      return 'Heheh! Sharp ears and quick pockets stick together, {pKin} — nobody tricks two goblins in the same alley!';
    }
    if (effectiveNpc === 'orc') {
      return 'Tusks held high, {pKin}! Good seeing free orc steel standing beside our own kind.';
    }
    if (effectiveNpc === 'kobold') {
      return 'Yip-yip! Fellow drake-spark! Bet you smelled good copper two hills away, eh {pKin}?';
    }
    if (effectiveNpc === 'slime') {
      return '*blub!* Another gleaming mana core? Stay clear of dry salt and campfires, {pKin}!';
    }
    return `Us stubborn humans may not live three centuries like the elves, ${lad}, yet we fill every single year right to the brim!`;
  }

  if (playerRace === 'wolf') {
    return 'Steady now, silver-pelt — you carry more keen sense behind those amber wolf eyes than half the tavern drunks in {town}!';
  }
  if (playerRace === 'bear') {
    return 'By the saints, an awakened timber bear walking calmly past the fence... take an orchard berry or fresh honeycomb before nightfall, great friend.';
  }
  if (playerRace === 'deer') {
    return 'A crowned forest stag who actually listens? Folks say whenever an awakened hart walks the road, the woods are trying to warn us.';
  }
  if (playerRace === 'crow') {
    return 'Hah, sharp-eyed raven! You’ve probably spotted every ambush between here and the waystone before our watchmen even poured tea!';
  }
  if (playerRace === 'skeleton') {
    return 'Took a double-take at your clacking ribs at first, {player} — yet walking bones with an unbroken will beat cowardly bandits any day.';
  }
  if (playerRace === 'slime') {
    return 'Never thought I’d hold a serious conversation with an Azure Slime, {player}, yet your core hums cleaner than most nobles’ oaths!';
  }
  if (playerRace === 'goblin') {
    return 'Most settlers flinch at green ears and sharp teeth, {player}, yet you work twice as shrewd as any apprentice around {town}.';
  }
  if (playerRace === 'orc') {
    return 'Tall, tusked, and stubborn as granite! Glad your axe swings for free folk instead of Demon King Malgorth, {player}.';
  }
  if (playerRace === 'kobold') {
    return 'Keen eyes for stone and shiny brass, little kobold — tell me if you spot silver veins out past the ridge!';
  }
  if (effectiveNpc === 'dwarf' && playerRace === 'elf') {
    return 'An elf willing to get mud on {pHis} boots alongside dwarf-folk? Hah! My grandfather would grumble, then quietly pour you the good ale, {pLad}!';
  }
  if (effectiveNpc === 'elf' && playerRace === 'dwarf') {
    return 'I used to think dwarf-folk were all noise and hammers — then I watched your kin hold a rain-slick bridge without yielding an inch. Respect, {pLad}.';
  }
  if (effectiveNpc === 'ashborn' && playerRace !== 'ashborn') {
    return 'You do not flinch from ashborn ember-eyes the way nervous strangers sometimes do, {player}. I appreciate a steady gaze, {pLad}.';
  }
  if (effectiveNpc !== 'ashborn' && playerRace === 'ashborn') {
    return 'Warmest companion to stand beside during a frost gale is always an ashborn traveler, eh {player}?';
  }
  if (playerRace === 'elf') {
    return 'Elven grace stands out even under travel-stained cloaks, {player} — the old woodland songs still echo around your stride.';
  }
  if (playerRace === 'dwarf') {
    return 'Stout shoulders built like a bridge pier, {player}! Always trust dwarf-craft when winter gales hit hard.';
  }
  return null;
}

