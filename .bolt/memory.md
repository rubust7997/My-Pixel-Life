# Project memory

## Product intent & audience

- **"My Pixel Life"** — dark medieval fantasy 2D survival RPG with crafting, base building, colonist AI, combat, farming, mounts, factions, quests, weather, day/night cycle.
- Co-op multiplayer supported via local WebSocket server.
- Target platforms: native desktop builds for **Linux and Windows** (Electron packaging planned).
- Audience: players wanting an offline, atmospheric survival RPG experience.

## Brand personality & voice

- Dark, medieval fantasy tone.
- Dungeon Master narration should feel atmospheric and varied despite being procedurally generated offline.
- NPC dialogue varies by faction standing and context.

## Visual design & UX direction

- 16x16 procedural pixel art generated entirely in code — no image files required except the title backdrop.
- 2D canvas rendering with React UI overlay.
- Frontend stack: Vite + React + Tailwind.
- Game world and sprites are code-generated; no external art pipeline needed unless expanding assets.

## Decisions, constraints & rationale

- **Offline DM**: Replace `@google/genai` Gemini API calls (`/api/dm/dialogue`, `/api/dm/chronicle`) with a local procedural text engine (`src/engine/offlineDM.ts`). No API keys, no internet required.
- The existing `questGen.ts` already demonstrates offline procedural generation — this pattern will extend to dialogue and chronicles.
- **Native builds**: Electron will package the web app as standalone desktop executables for Windows and Linux.
- **Multiplayer**: WebSocket server (`server.ts` + Express + `ws`) runs locally inside Electron for LAN co-op.
- **Storage**: localStorage-based persistence (`storage.ts`) — no external database.
- `DialogueModal.tsx` and chronicle generation in simulation need rewiring to call local engine instead of `fetch()` endpoints.

## Open questions & assumptions

- Offline DM quality vs. AI-generated text — needs weighted templates, faction/standing-aware tone variation, context-sensitive quest/trade generation to feel sufficient.
- Whether additional art assets beyond procedural sprites are desired.
- LAN multiplayer scope and whether online/internet multiplayer is ever needed.
- Electron build configuration details (packaging, auto-update, installers) not yet decided.