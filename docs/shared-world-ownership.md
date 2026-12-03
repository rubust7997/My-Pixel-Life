# Shared World Ownership Specification

**Status:** Current-state reference; first-host room initialization now imports the supported shared-world snapshot.
**Principle:** The server owns the shared world. Players own their characters.

This specification describes the current save and simulation model and the target ownership boundary. “Current” statements are based on `WorldSave`, `CharacterSave`, `InfiniteWorldStore`, `GameSimulation`, and the two WebSocket server implementations.

## Current data model

`CharacterSave` is stored in browser/Electron `localStorage` under `mypixellife_characters_v1`. It contains character identity, appearance, stats and combat style, equipment and inventory, hotbar/backpacks, bestiary and blueprints, mounts unlocked/selected, gold, guild points, soul shards, faction standing, and allegiance. Current HP, stamina, hunger, position, and similar live simulation values are not in this save; simulation initialization derives/resets these values.

`WorldSave` is stored under `mypixellife_worlds_v1` for solo worlds. It includes identity/name and seed; day/time/weather and weather timer; tile overrides, breached structures, harvested/depleted resource nodes, crops; colonists, mounts, animals, buildings, strongholds; quests and guild contracts; economy, caravans, supplies, and missives; interior/dungeon maps and opened chests; signs, starter-farm state, and save/version metadata.

The generated world store builds terrain, towns, and `WorldNPC` records deterministically from the seed, and now pre-generates an 11-by-11 chunk area around Hearth before gameplay. `WorldNPC` has mutable positions, health, recruitment/death state, and schedule fields, but there is no NPC collection in `WorldSave`. `TownInfo` is generated rather than saved. Persistent settlement state is represented separately by saved buildings and `economyState`.

The multiplayer room in both `server.ts` and `electron/main.cjs` holds only room code, seed, day/time/weather, host ID, tile overrides, crops, depleted-node readiness, and connected players—in memory. A room's first host supplies its saved day/time/weather and supported mutable fields; later joins receive those fields through `room:init`. The room still has no durable room/world ID.

## Ownership classification

| Category | Target ownership | Existing representation and gaps |
|---|---|---|
| **Shared persistent world** | Server-owned; snapshots and updates come from the server. | Seed-generated terrain plus `tileOverrides`, `breachedStructures`, `harvestedNodeIds`, and `depletedNodes`; clock/calendar/weather; crops; colonists, animals, and world mounts; buildings, strongholds and settlement economy; caravans, supply requests, quests/contracts, missives, interiors/dungeons, opened chests, and signs are in `WorldSave`. These fields are **not** currently held or sent by the multiplayer room, except seed, day/time/weather, tile overrides, crops, and depleted nodes. |
| **NPCs and schedules** | Shared persistent world. | Generated `WorldNPC`s and towns exist in each client’s `InfiniteWorldStore`; mutable NPC schedules, position, health, and state are not serialized or synchronized. Colonists are a different entity type and are in `WorldSave`. |
| **Factions and territorial ownership** | World control belongs to the world; player reputation/allegiance belongs to the character. | `CharacterSave.factions` and `allegianceFaction` are player data. `VillageBuilding` carries a `factionId`; `StrongholdMarker` has no owner/faction. There is no separate world-wide faction-control or territorial-ownership map in the inspected save model. |
| **Player-owned character** | Stored per player, not in the shared world snapshot. | `CharacterSave` contains identity/progression, skills/stats, appearance, gear/inventory, currencies, bestiary, and selected/unlocked mounts. It is local to the browser/Electron storage profile today. Player ID and name sent on join are client-supplied; the server does not establish identity. |
| **Temporary session** | Exists only while connected or while the local simulation is running. | WebSocket connections, room membership, host designation, remote-player position/combat snapshots, chat broadcasts, and animated bird flights are transient. Chat is not retained. Active scripted-event/modal state and the chronicle are also UI/runtime state, not a durable event log. |
| **Personal settings** | Per device/profile. | Music enabled state is React/audio runtime state and resets to its default; it is not currently saved as a settings record. Custom weapon defaults use a separate localStorage key, `mypixellife_custom_weapon_defaults_v1`. |

`WorldSave` has no general `WorldEvent` collection. Weather, quests/contracts, and missives are existing persisted world concepts; `ScriptedEventState` and active event UI state are not a persisted event history. These distinctions should be preserved rather than adding an assumed event system.

## Snapshot gaps

Compared with `WorldSave`, current `room:init` does not send `id` or `name`; `weatherTimer`; breached structures or harvested-node IDs; colonists, mounts, or animals; quests or guild contracts; buildings or strongholds; stronghold supplies; caravans, supply requests, or missives; interior/dungeon maps or opened chests; starter-farm state; economy state; sign labels; or save/version metadata (`currencyVersion`, `killsTotal`, `updatedAt`). Generated NPCs/towns are also absent because they are not `WorldSave` fields.

`App.tsx` sends the first host's seed and supported mutable fields (clock/weather, tile overrides, crops, and depleted nodes) when joining. The host's own simulation is retained; later clients replace only those fields from `room:init` and reinitialize from the host seed. Omitted fields therefore remain local defaults or are regenerated independently rather than being loaded from the room.

## Local persistence and conflicts

- Solo worlds and characters remain in localStorage. `loadWorlds` performs existing currency/building/quest migrations through `currencyVersion` 3; `upsertWorld` retains up to eight worlds. Local storage and save errors are swallowed by the current storage helpers.
- In co-op, `persistCurrentProgress` continues saving the character but intentionally skips `upsertWorld`. The room itself has no disk persistence, so shared co-op state is lost when its server process ends. A room may also be deleted after its last player leaves when it has no tile overrides.
- Each client runs a full `GameSimulation`: clock/weather, crops, colonists, NPCs, animals, caravans, birds, watchtowers, enemies, projectiles, and drops all update locally. Only the current host sends clock updates; guests still run those systems locally. The server checks host identity for `world:clock`, but accepts tile/crop/depletion changes from any connected player. This is partial synchronization, not yet server-authoritative simulation.
- `CharacterSave.gold` and faction standing are player-owned, while settlement treasury/buildings are world-owned. Daily rent can credit character gold from world economy. `WorldSave.quests` and `guildContracts` currently hold progress/claim state, although rewards affect a character; multiplayer copies can diverge or duplicate rewards.
- `CharacterSave.activeMount`/unlocks and `WorldSave.mounts`/`ownerId` straddle the boundary: the selected/unlocked mount is character data, while the mounted entity is shared world state. Preserve the reference relationship when importing.
- `WorldSave.id` is locally generated, but co-op uses the room code and does not send that ID. A local world and a room with the same seed/code are not proven to be the same saved world.

## Migration recommendation

1. Keep offline saves and character storage untouched. Add a versioned server-side shared-world schema and a stable world identity distinct from the room code.
2. Make promotion explicit: the host selects a local `WorldSave` to import. Run the existing `loadWorlds` migrations first, copy only shared-world fields to the server, and leave the original local save and all `CharacterSave` data intact as a backup.
3. Treat the server’s committed revision as authoritative after import; do not silently merge a stale local copy or use last-writer-wins for shared state. Keep player progression and inventory in player-owned storage, with server-validated actions for transactions that affect world resources.
4. Expand snapshots/deltas to cover shared persistent fields, while preserving existing message types and accepting current clients during a staged rollout. Decide explicitly whether quest progress/claims are world-wide or per character before migrating those fields.
5. Add durable persistence for new hosted worlds. Existing co-op rooms have no complete client-side shared-world save to recover after the current in-memory room is lost; only state still live in a running server can be exported.

**Migration risks:** localStorage is origin/profile-specific (browser and installed Electron saves do not automatically meet); blindly copying a whole `WorldSave` would transfer player-adjacent data and stale runtime state; schema defaults and old currency migrations must be retained; NPC state currently regenerated from seed cannot be reconstructed exactly from an old save; and simultaneous clients currently run conflicting world simulations. Do not delete or overwrite the legacy save until import has been verified.

## Affected files

- `src/types/game.ts` — `CharacterSave`, `WorldSave`, NPC, settlement, economy, and event data contracts.
- `src/engine/storage.ts` and `src/engine/customDefaults.ts` — localStorage keys, hydration, migrations, and current save ownership.
- `src/engine/worldGen.ts` and `src/engine/simulation.ts` — generated NPC/town state, world initialization/export, and independently running systems.
- `src/engine/multiplayer.ts`, `src/App.tsx`, `server.ts`, and `electron/main.cjs` — snapshot merge, client role behavior, in-memory room state, and current message authorization.

**Not present today (future work only):** server-side durable world storage, stable server world IDs/revisions, authenticated player identities, persistent per-player settings, a world-wide territorial-control model, and a durable world-event log.
