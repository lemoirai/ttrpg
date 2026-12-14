#!/usr/bin/env python3
"""Put the VTT setup back into an Obsidian vault. Usage: restore.py /path/to/vault [--force]

Existing files are kept unless --force is given. Close Obsidian first.
"""
import pathlib, shutil, sys

HERE = pathlib.Path(__file__).resolve().parent
FILES = HERE / "files"
PREP = HERE.parent / "Prep" / "2026.12.17 The Mortuary"
PREP_DEST = "ttrpg-sync/ttrpg-sync/Excluded/Mortuary (17 Dec)"  # where the scenes look for the notes
NEEDED = {
    "atlas-vtt/assets/mortuary/maps/1-mortuary.jpg": "https://dysonlogos.blog/wp-content/uploads/2024/09/basilica.jpg (use as is)",
    "atlas-vtt/assets/mortuary/maps/2-ossuary.jpg": "https://dysonlogos.blog/wp-content/uploads/2025/11/ossuary-of-whispers-untagged.png (scale to 3000 x 3300 and save as JPG)",
    "atlas-vtt/assets/mortuary/maps/3-sewers.jpg": "https://dysonlogos.blog/wp-content/uploads/2022/08/imperial-sewers.jpg (use as is)",
    "atlas-vtt/assets/mortuary/art/pc-lash.png": "Lash's own character art (ask the player, or use any portrait)",
}


def main():
    args = [a for a in sys.argv[1:] if a != "--force"]
    force = "--force" in sys.argv
    vault = pathlib.Path(args[0]).expanduser().resolve()
    jobs = [(p, vault / p.relative_to(FILES)) for p in FILES.rglob("*") if p.is_file()]
    jobs += [(p, vault / PREP_DEST / p.name) for p in PREP.glob("*") if p.is_file()]
    written = kept = 0
    for src, dst in jobs:
        if dst.exists() and not force:
            kept += 1
            continue
        dst.parent.mkdir(parents=True, exist_ok=True)
        try:
            dst.write_text(src.read_text(encoding="utf-8").replace("__VAULT__", str(vault)), encoding="utf-8")
        except UnicodeDecodeError:
            shutil.copy(src, dst)
        written += 1
    print(f"{written} files written, {kept} already there and kept")
    missing = {k: v for k, v in NEEDED.items() if not (vault / k).exists()}
    if missing:
        print("\nStill needed (not stored in git):")
        for path, source in missing.items():
            print(f"  {path}\n      from {source}")


main()
