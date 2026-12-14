# VTT setup backup (The Mortuary, 17 Dec 2026)

Everything needed to rebuild the Atlas VTT setup, apart from a few images. This folder starts with a dot so Obsidian ignores it.

**DM material:** the scenes and notes give away the adventure.

## Restore

Use the `bbeg-kickoff-hooks` branch: this setup is not on `main` until the session is over.


1. Install Obsidian (built on 1.10.6) and these community plugins: **Atlas VTT 0.22.1** (don't use a newer one before testing: the button plugin relies on its internals), **Fantasy Statblocks 4.10.3** and **Dice Roller 11.4.2**, plus **DnDJay Soundboard 1.0.1** for sound.
2. Close Obsidian, then run `python3 .vtt/restore.py /path/to/vault`.
3. Download the images it lists as still needed. The maps are by Dyson Logos (dysonlogos.blog), free for personal use and not ours to redistribute.
4. Open the vault and enable **Mortuary cues** under Settings → Community plugins.

The DM Prep, How-To, Roll Tables and Story Map come from `Prep/`. The Vecna Arc toolkit is not in git, so links to it stay empty.

## Update the backup

`python3 .vtt/backup.py /path/to/vault`, then check `git diff` and commit. Scenes are saved as they are at that moment (fog, token positions, initiative), so reset them first.

## What's where

| Folder under `files/` | What it holds |
|---|---|
| `atlas-vtt/collections/` | Scenes (tokens, pins, fog), statblocks, encounters |
| `atlas-vtt/assets/` | Creature art, ambience and sound effects, with their credits |
| `.obsidian/plugins/mortuary-cues/` | The room buttons in the prep |
| `.atlas-build/` | Scripts that generate the scenes, fog rooms and button data (see its README) |
