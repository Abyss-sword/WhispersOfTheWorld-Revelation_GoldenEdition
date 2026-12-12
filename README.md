# Whispers of the World: Revelation

[简体中文](README.zh-CN.md) · English

A browser-based visual novel with card battles. The story is written in [Ink](https://github.com/inkle/ink), the interface is built with Preact, and bundling uses Vite.

- Fixed 16:9 stage (authored at 1920×1080, scaled proportionally with letterboxing); layout stays consistent at any window size and in fullscreen
- Local player profiles with no sign-up; each profile keeps its own saves, achievements, cards and read history
- 30 manual save slots (with thumbnails) + 10 autosave slots + quick save, all versioned and checksummed
- Backlog, read-text skip, autoplay, rewind, UI hide, and keyboard/gamepad controls
- BGM crossfade with separate volume channels for music, SFX and UI; auto-mute when the window loses focus
- The home "Story" view maps the routes you have travelled and lets you jump back to any visited passage, restoring the cards and story state of that moment
- Bilingual UI (Chinese and English; existing language preference is preserved), with adjustable font size, dialog opacity, reduced motion and colour-blind friendly palette
- The first boulder battle has a skippable hands-on tutorial and a preset deck; later battles offer a recommended deck, last-deck restore, cost and keyword hints, a results log and optional battle assistance
- Chapter 3 grants a defensive counter or a damage-trade skill for "protect Guangling" / "take the tear first" respectively, followed immediately by live combat; the choice is acknowledged both in battle and in the finale, with retry or re-decision on failure
- Route nodes open a detail view and continue via an explicit button; a restore point is saved separately before jumping back. Chapter recap, progressive branch hints and ending recap are provided
- Export a complete profile from Settings or the save/load screen; importing creates a new profile and leaves the original intact. The legacy save-only import/export entry still works

## Quick start

### Just play

1. On first use, double-click `env_install.bat`: it checks for Node.js (20.19+ or 22.12+), installs it through winget if missing, then installs dependencies and builds.
2. Afterwards, double-click `打开游戏.bat`: it starts a local server at <http://127.0.0.1:47821/> and opens your browser.

After changing code or story scripts, run `打开游戏.bat build` on the command line to force a rebuild.

> Profiles and saves live in browser localStorage, isolated by "address + port". The launcher's port is therefore fixed; saves made in the dev server (`npm run dev`) are separate.

### Development

```bash
npm ci            # install dependencies (or npm install)
npm run dev       # dev server; edits apply instantly, .ink files recompile on save
```

| Command | Purpose |
| --- | --- |
| `npm run build` | Production build to `dist/`, then check the size budget |
| `npm start` | Serve the built `dist/` (used by the launcher) |
| `npm run check` | Typecheck + ESLint + story lint + unit tests; run before committing |
| `npm run e2e` | Build, then run Playwright (Edge) end-to-end tests |
| `npm run story:lint` | Story lint (see below) |
| `npm run story:graph` | Generate the story flowchart `docs/story-graph.md` |
| `npm run assets:optimize` | Convert new PNG/JPG assets to WebP and rewrite references (needs ffmpeg) |

## Directory layout

```
index.html               page entry
public/                  static assets copied verbatim to dist
  assets/images/         background/ (scenes) sprite/ (portraits) ui/ (interface) about_us/ (team page)
  assets/bgm/            music and SFX (mp3)
  assets/video/          cutscenes
  team/                  team member pages (standalone static pages)
src/
  main.tsx               boot: settings init, legacy cleanup, profile load, UI mount
  app/                   application layer: shell and routing, stage scaling, keyboard/gamepad, toasts, dialog, i18n, thumbnails
  engine/                UI-independent core
    story/               Ink runtime wrapper (StoryEngine), line-tag parsing and visual state (tags)
    session.ts           one play session: advance, choices, rewind, backlog, read flags, save/load snapshots
    profiles.ts          player profiles (achievements, cards, read flags, heard tracks, watched videos)
    saves.ts             save slots and save index
    settings.ts          global settings
    storage/             versioned checksummed documents (doc), key-value layer (kv), legacy cleanup
    audio.ts             audio channels (BGM crossfade, SFX, UI sounds, auto-mute on blur)
    assets.ts            asset URLs
    battles.ts           bridge between story and the card minigame
  screens/               screens: prologue, profiles, title, story route, save/load, settings, achievements, card library, music player, about
    game/                game view: layers, dialog, overlays (menu/backlog/help/debug), battle layer, video layer
  ui/kit.tsx             shared components (Screen, Modal, buttons, toggles, segmented control, slider)
  styles/index.css       all styles
  story/ink/             story scripts (main.ink is the entry)
  story/battles.ts       battle config (enemies, decks, backgrounds, music)
  data/                  achievements, card library unlock rules, music player tracks, team info
  minigames/card_game/   card battle minigame
tools/story/             Ink compilation, Vite plugin, story lint, flowchart generation
scripts/                 local server, size budget, asset optimization
tests/unit/              Vitest unit tests
tests/e2e/               Playwright end-to-end tests
docs/                    card design, story writing guide, story flowchart
```

## Architecture notes

- **Story**: `.ink` files are compiled to JSON at build time by `tools/story/vite-plugin-ink.ts` and loaded on demand (not in the first-screen bundle). `StoryEngine` wraps inkjs; `GameSession` adds visual state, backlog, rewind history and the set of read lines on top. The story reads and writes cards and achievements through `EXTERNAL` functions.
- **State**: UI state uses `@preact/signals`. All persistent data goes through `engine/storage/doc.ts`: each document carries a `version` and a checksum; corrupt data is ignored with a notice rather than causing a blank screen. All keys are prefixed with `wotw:`.
- **Saves**: a save is a `GameSession` snapshot (Ink state JSON + visual state + backlog tail + inventory). If the story has changed and the original position no longer exists when loading, the nearest valid position is used with a notice.
- **Stage**: `app/Stage.tsx` fits the 1920×1080 stage to the window with `transform: scale()`; layout inside the stage is in px throughout. The card minigame uses viewport units, so it is mounted under `document.body` for fullscreen display.
- **Resilience**: the top-level error boundary first makes an emergency save, then offers "Reload / Back to title / Copy error". Uncaught global errors appear as a toast.
- **Performance**: the card minigame, story, route map, and settings/save-load panels are lazy-loaded. On entering a scene, all its backgrounds and portraits are prefetched during idle time. Images are WebP. `npm run build` clears old output and enforces a size budget (`scripts/budget.js`); exceeding it fails the build.

## Controls

| Action | Keyboard / mouse | Gamepad |
| --- | --- | --- |
| Advance | Click, Enter, Space, PageDown, scroll down | A |
| Choose option | Number keys 1–9, or arrow keys then Enter | D-pad + A |
| Rewind | Backspace, ←, PageUp | LB |
| Backlog | L, scroll up | Y |
| Autoplay | A | X |
| Fast-forward (skip read) | Tab to toggle, or hold Ctrl | Hold RB |
| Hide UI | H, Delete | Back |
| Menu / Back | Esc | B, Start |
| Quick save / load | F5 / F9 | |
| Help | F1, ? | |
| Fullscreen | F11 | |
| Debug panel | F8 (enable "Developer tools" in Settings) | |

Fast-forward skips only text you have already read and stops automatically at unread content; skipping unread text can be enabled in Settings.

## Story

Story writing conventions (line tags, external functions, battles, achievements and cards) are in [docs/writing-story.md](docs/writing-story.md). A branch overview is in [docs/story-graph.md](docs/story-graph.md) (generated by `npm run story:graph`; the flowchart renders directly on GitHub or in any Mermaid-capable editor).

`npm run story:lint` checks:

- Ink compile errors and warnings; missing jump targets
- Existence of background, portrait, audio and video files
- Battle config: whether used by the story, and existence of cards, backgrounds and music
- Achievements: whether story-referenced ones are defined, and whether defined ones are obtainable (unimplemented ones must be marked `unavailable`)
- Whether card library unlock rules point to existing scenes/nodes/cards
- Music player: whether all story-used tracks are listed, and whether never-played tracks are marked `free`
- Existence of team avatars

The debug panel (F8) shows the current position, jumps to any story node, and adds/removes inventory cards for branch testing.

## Storage and profiles

- A profile is created on first entry (name only). Multiple profiles are independent and can be switched, renamed or deleted at any time.
- Settings (volume, language, text speed, etc.) are global and do not vary by profile.
- Legacy (account-era) account and save data uses an incompatible format and is cleaned up on startup.
- When browser storage is full, a prompt offers to delete some saves.

## Adding assets

1. Put images in the matching directory under `public/assets/images/` and write a relative path in the story (e.g. `#bg:sc1.1/1-1-9.png`).
2. Run `npm run assets:optimize`: it converts to WebP (backgrounds capped at 1920px wide, portraits keep transparency), removes the originals and rewrites references in story and code. If ffmpeg is not on PATH, set the `FFMPEG` environment variable.
3. Run `npm run story:lint` to confirm all references resolve.

Music should be mp3 at 128–160 kbps. New tracks must be added to `src/data/music.ts`, or the story lint will report them.

## Copyright and license

**All rights reserved. No open-source license is granted.** This repository is provided for viewing and reference only; no copying, modification, distribution, commercial use or creation of derivative works is permitted without the project team's written permission. See [LICENSE](LICENSE).

The repository contains third-party music, images and video whose copyright belongs to their respective owners and which are outside the scope of any grant. See [THIRD_PARTY.md](THIRD_PARTY.md) for the source and verification-status list.

## Differences from the pre-refactor version

Story content and branches were preserved; the following are intentional corrections or adjustments:

- `null` / `none` in the story clears the corresponding visual element (previously it sometimes lingered).
- Background/music on a node with choices takes effect immediately instead of after the choice.
- Rewind is history-based and can go back to any line already shown, including across choices.
- Branches that previously deadlocked (all choice conditions unmet) now have fallback jumps. Missing jump targets are treated as endings (original targets are noted in the story).
- Autosaves and the "visited" record are written only when a node's conditions are met and it is actually passed through.
- Initial values in battle config now take effect; cancelling on the card-pick screen counts as a loss.
- Asset fixes: SFX `sigh` changed to the existing `tanqi`; `left:null` normalised; mp3 filename casing unified; several backgrounds pointing to nonexistent files corrected.
- Card library: two unlock rules pointing to nonexistent nodes moved to the correct ones.
- Achievements: "Defeat the king", "Defeat the wraith" and "Defeat the calamity" were previously unobtainable and now unlock on the corresponding battle victory. "Flee three times" has no matching story content and is marked unimplemented, excluded from completion.
- Music player: tracks used by the story but previously unlisted were added (Boulder's trial, Boulder's final trial, Endless torment).
- Garbled monster lines in the story are intentional in the original and were preserved.

## Tests

- Unit tests (`tests/unit/`): storage document version/checksum/corruption handling, session advance/rewind/save-load, etc.
- End-to-end tests (`tests/e2e/`): first-run profile creation, advance/quick save/backlog/menu, manual save thumbnails, menu pages and language switching, 16:9 ratio and portrait warning, battle card selection and cancel. Screenshots go to `tests/e2e/.results/shots/`. Microsoft Edge must be installed locally.

## Team

See the in-game "About" page, or the member pages under `public/team/`.
