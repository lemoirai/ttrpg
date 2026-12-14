#!/usr/bin/env python3
"""Copy the VTT setup from an Obsidian vault into .vtt/files. Usage: backup.py /path/to/vault

Leaves out map images and player art (see README.md). The vault path is stored as __VAULT__.
"""
import pathlib, re, shutil, sys

HERE = pathlib.Path(__file__).resolve().parent
OUT = HERE / "files"
BUILD = ".atlas-build"
PATTERNS = [
    "atlas-vtt/library.json",
    "atlas-vtt/collections/Default/collection.json",
    "atlas-vtt/collections/Default/*/Mortuary/*",
    "atlas-vtt/collections/Default/tokens/*mortuary*",
    "atlas-vtt/assets/mortuary/CREDITS.md",
    "atlas-vtt/assets/mortuary/art/*",
    "atlas-vtt/assets/mortuary/sounds/*",
    "atlas-vtt/assets/mortuary/sounds/effects/*",
    ".obsidian/plugins/dndjay/data.json",
    ".obsidian/plugins/mortuary-cues/*",
    *[f"{BUILD}/{p}" for p in (
        "README.md", "walk.json", "cue_rooms.py", "atlas/scenes.py", "atlas/build2.py", "atlas/encounters.py",
        "atlas/validate.py", "atlas/*.mjs", "atlas/*.js", "fogseg/rooms.py", "fogseg/fog2.py", "fogseg/fog2_*.json",
        "web/rat_credits.json", "web/dyson/info.json")],
]
PRIVATE = re.compile(r"/pc-[a-z]+\.(png|jpe?g|webp)$|\.thumb\.jpg$")  # players' own art; previews of the maps


def scrub(text, vault):
    return text.replace(str(vault), "__VAULT__")


def main():
    vault = pathlib.Path(sys.argv[1]).expanduser().resolve()
    shutil.rmtree(OUT, ignore_errors=True)
    count = 0
    for pattern in PATTERNS:
        for src in sorted(vault.glob(pattern)):
            rel = src.relative_to(vault).as_posix()
            if not src.is_file() or PRIVATE.search("/" + rel):
                continue
            dst = OUT / rel
            dst.parent.mkdir(parents=True, exist_ok=True)
            try:
                dst.write_text(scrub(src.read_text(encoding="utf-8"), vault), encoding="utf-8")
            except UnicodeDecodeError:
                shutil.copy(src, dst)
            count += 1
    print(f"{count} files backed up to {OUT}")


main()
