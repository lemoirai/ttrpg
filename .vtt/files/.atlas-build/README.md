# Mortuary Atlas build (DM-only tooling; Obsidian ignores dot-folders)

- `atlas/scenes.py` rebuilds the 3 Mortuary scenes (tokens, pins, fog) from scratch. Close the Atlas tabs in Obsidian first, then run `python3 atlas/scenes.py`. **This wipes in-scene changes** (revealed fog, moved tokens).
- After a rebuild, Obsidian may not notice the files: move `atlas-vtt/collections/Default/scenes/Mortuary` (and `maps/Mortuary`) out and back.
- `atlas/build2.py` rebuilds the token, statblock and encounter records. Run `atlas/encounters.py` after it to restore the core + dial encounters.
- `fogseg/rooms.py` + `fog2.py` regenerate fog rooms/walls (needs numpy, scipy, opencv-headless, pillow: make a venv at `.atlas-build/venv`).
- `atlas/cdp.mjs` etc. drive Obsidian only if it was started with `--remote-debugging-port=9222`.
- Pins: `(gx, gy, label, heading[, note])` in grid cells (75 px). Tokens: `(key, gx, gy, hidden[, name])`.
- `cue_rooms.py` regenerates the button plugin's `rooms.json` from `walk.json` (room outlines) and the current scenes.
- The button plugin itself is `.obsidian/plugins/mortuary-cues/` (hand-written `main.js`; enable it under Community plugins). Built against Atlas VTT 0.22.1.
- None of this, nor the scenes, maps, statblocks or encounters, is in the public `ttrpg` repo. Back up the vault to keep it.
- The plugin's `start.json` is what **Reset** returns to. After a rebuild, run `atlas/capture-start.js` (see the top of that file).
