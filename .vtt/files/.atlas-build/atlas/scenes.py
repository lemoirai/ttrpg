"""Atlas scenes for The Mortuary on real maps (root vault ~/git/dnd)."""
import json, os, shutil, time, random, sys
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
V = "__VAULT__"
CDIR = f"{V}/atlas-vtt/collections/Default"
MAPS_REL = "atlas-vtt/assets/mortuary/maps"
SRC = "__VAULT__/.atlas-build/web/dyson"
PREP = "ttrpg-sync/ttrpg-sync/Excluded/Mortuary (17 Dec)/2026.12.17 The Mortuary - DM Prep.md"
NOW = int(time.time() * 1000); rnd = random.Random(17)
HP = {"plague-zombie": 22, "plague-ogre-zombie": 85, "plague-spreader": 78, "brother-teth": 33, "vecnan-cultist": 9, "clerk-orvan": 4,
      "hive-rat": 1, "subject-c-rat": 1, "conflicted-rat": 1, "remembering-scout": 1, "swarm-cranium-rats": 76}
def _tok():
    out = {}
    for root, _, fs in os.walk(f"{CDIR}/tokens"):
        for f in fs:
            if f.startswith("token-mortuary-") and f.endswith(".json"):
                r = json.load(open(f"{root}/{f}"))["atlasRecord"]; out[r["id"].replace("token-mortuary-", "")] = r
    return out
TOK = _tok()
BASE = json.load(open(f"{V}/ttrpg-sync/ttrpg-sync/atlas-vtt/collections/Default/scenes/wjoniucyvc5i1.atlasmap"))["state"]
def rid(): return "".join(rnd.choice("abcdefghijklmnopqrstuvwxyz0123456789") for _ in range(6))

def scene(slug, title, src_file, grid, tokens, pins=(), fog_reveal=None, credit="", src_dir=None):
    os.makedirs(f"{V}/{MAPS_REL}", exist_ok=True)
    img_rel = f"{MAPS_REL}/{slug}{os.path.splitext(src_file)[1]}"
    shutil.copy(f"{src_dir or SRC}/{src_file}", f"{V}/{img_rel}")
    W, H = Image.open(f"{V}/{img_rel}").size
    st = json.loads(json.dumps(BASE))
    mp = f"atlas-vtt/collections/Default/scenes/Mortuary/{slug}.atlasmap"
    st.update(mapPath=mp, background=img_rel, dmNotePath=PREP)
    st["grid"].update(enabled=True, visible=True, size=grid, opacity=0.0, offsetX=0, offsetY=0)
    st["camera"] = {"x": 0, "y": 0, "scale": 0.4}
    objs = {k: {} for k in ["tokens", "fog", "pins", "texts", "drawings", "walls", "lights", "audios"]}
    for key, gx, gy, hidden, *extra in tokens:
        r = TOK[key]; i = f"tok_{NOW}_{rid()}"
        size = r.get("size", 1)
        o = {"id": i, "kind": "character", "x": gx * grid + grid * max(size, 1) / 2, "y": gy * grid + grid * max(size, 1) / 2,
             "imagePath": r["imagePath"], "name": extra[0] if extra else r["name"], "assetId": r["id"], "size": size, "showRing": True,
             "ringColor": r.get("ringColor"), "isHidden": hidden}
        if r.get("statblockPath"):
            o["statblockPath"] = r["statblockPath"]; o["resources"] = {"hp": {"current": HP[key], "max": HP[key]}}
        if r.get("playerCharacter"): o["playerCharacter"] = True
        objs["tokens"][i] = o
    for gx, gy, label, heading, *note in pins:
        i = f"pin_{NOW}_{rid()}"
        objs["pins"][i] = {"id": i, "kind": "pin", "x": gx * grid + grid / 2, "y": gy * grid + grid / 2, "notePath": f"{note[0] if note else PREP}#{heading}", "icon": "number", "label": label, "gmOnly": True, "showName": False}
    fogf = f"__VAULT__/.atlas-build/fogseg/fog2_{slug}.json"
    if os.path.exists(fogf):
        fw = json.load(open(fogf))
        for n, op in enumerate(fw["fog"]):
            fid = f"fog_{n + 1}_{rid()}"
            objs["fog"][fid] = dict({"id": fid, "kind": "fog", "timestamp": n + 1}, **op)
        for n, wl in enumerate(fw["walls"]):
            wid = f"wall_{NOW}_{n}"
            objs["walls"][wid] = dict({"id": wid, "kind": "wall"}, **wl)
    # fog dict keys must equal ids
    objs["fog"] = {v["id"]: v for v in objs["fog"].values()}
    st["objects"] = objs; st["lighting"] = {"enabled": False, "ambient": 0.25}
    os.makedirs(os.path.dirname(f"{V}/{mp}"), exist_ok=True)
    json.dump({"state": st, "version": 4}, open(f"{V}/{mp}", "w"))
    mid, sid = f"map-mortuary-{slug}", f"scene-mortuary-{slug}"
    mrec = {"format": 1, "type": "map", "name": title, "mapFilePath": img_rel, "collection": "Default", "tags": ["Mortuary"], "id": mid, "createdAt": NOW, "modifiedAt": NOW}
    os.makedirs(f"{CDIR}/maps/Mortuary", exist_ok=True)
    json.dump(dict({k: mrec[k] for k in ["id", "name", "mapFilePath", "tags", "collection", "createdAt", "modifiedAt"]}, atlasRecord=mrec), open(f"{CDIR}/maps/Mortuary/{mid}.json", "w"), indent=2)
    json.dump({"mapPath": mp, "atlasRecord": {"format": 1, "type": "scene", "name": title, "collection": "Default", "tags": ["Mortuary"], "id": sid, "createdAt": NOW, "modifiedAt": NOW}},
              open(f"{CDIR}/scenes/Mortuary/{sid}.json", "w"), indent=2)
    print(f"{title}: {W}x{H}px, grid {grid}, {len(objs['tokens'])} tokens, {len(objs['pins'])} pins -> {mp}")


TOOL = "ttrpg-sync/ttrpg-sync/Excluded/Vecna Arc/Vecna's Reach - DM Toolkit.md"
TRAPS = ("Traps and hazards (Level 7, \"dangerous\" unless noted)", TOOL)
PAST = "Past investigations (connecting to Adventures 12–15)"
WAYS, WANDER, CLOCK, LOCK, OUT = "Ways in (the crawl starts wherever they choose)", "Content for wandering off", "The Wake Clock (8 segments)", "The lockdown", "The three ways out"
HAND = "Handouts (player-facing text)"
PCS = lambda cells: [(k, x, y, False) for k, (x, y) in zip(["pc-lash", "pc-lucida", "pc-aestra", "pc-herra", "pc-gwyneth"], cells)]
if __name__ == "__main__":
    # clear old Mortuary scenes/maps, keep everything else
    for d in ("scenes/Mortuary", "maps/Mortuary"):
        p = f"{CDIR}/{d}"
        if os.path.isdir(p): shutil.rmtree(p)
    os.makedirs(f"{CDIR}/scenes/Mortuary", exist_ok=True)
    for f in os.listdir(f"{V}/{MAPS_REL}") if os.path.isdir(f"{V}/{MAPS_REL}") else []: os.remove(f"{V}/{MAPS_REL}/{f}")

    # 1. THE MORTUARY: Cinereous Basilica (church above = ground floor, crypt below = cold vaults)
    Z = lambda n, x, y: ("plague-zombie", x, y, True, f"Plague Zombie {n}")
    scene("1-mortuary", "Mortuary 1: The Mortuary (ground floor and crypt)", "basilica.jpg", 75,
        PCS([(28, 0), (26, 1), (27, 1), (28, 1), (26, 0)]) + [
        ("clerk-orvan", 27, 4, False),
        Z(1, 4, 8), Z(2, 7, 9), Z(3, 10, 8), Z(4, 13, 9), Z(5, 16, 8), Z(6, 5, 12), Z(7, 11, 12), Z(8, 17, 4),
        ("plague-ogre-zombie", 8, 4, True, "Plague Ogre Zombie 1"), ("plague-ogre-zombie", 14, 11, True, "Plague Ogre Zombie 2"),
        ("plague-spreader", 24, 28, True, "Spreader Specimen (drawer 9, sealed)"),
        ("hive-rat", 3, 4, True, "Hive Rat (cold room)"), ("hive-rat", 28, 25, True, "Hive Rat (lab)"),
        ("subject-c-rat", 29, 23, True, "Subject C Rat 1"), ("subject-c-rat", 30, 23, True, "Subject C Rat 2"), ("subject-c-rat", 31, 23, True, "Subject C Rat 3")],
        pins=[(26, 3, "1", "1. Front office and records"), (10, 6, "2", "2. Cold room"), (11, 24, "3", "3. Crematorium"),
              (30, 26, "4", "4. The laboratory (warded)"), (24, 8, "5", "5. Ward control room"), (13, 27, "6", "6. The drains and ossuary (below)"),
              (27, 0, "W", WAYS), (8, 18, "W", WAYS), (6, 1, "R", WANDER), (1, 8, "?", WANDER), (22, 4, "?", WANDER), (16, 21, "↓", "2. Cold room"),
              (28, 4, "L", LOCK), (19, 8, "C", CLOCK), (28, 3, "T", *TRAPS), (8, 15, "T", *TRAPS), (10, 24, "T", *TRAPS),
              (32, 25, "T", *TRAPS), (28, 9, "T", *TRAPS), (26, 2, "X", OUT), (23, 28, "P", PAST), (25, 4, "H", HAND, TOOL), (29, 25, "H", HAND, TOOL), (27, 7, "H", HAND, TOOL)],
        fog_reveal=[(24, 0, 30, 2), (6, 15, 11, 19)])

    # 2. DRAINS AND OSSUARY: Ossuary of Whispers (label-free version)
    scene("2-ossuary", "Mortuary 2: The Drains and Ossuary (below)", "ossuary-untagged.jpg", 75, [
        ] + PCS([(17, 37), (19, 37), (17, 35), (20, 36), (15, 37)]) + [
        ("brother-teth", 28, 9, True), ("conflicted-rat", 29, 7, True, "The Conflicted Rat (caged)"),
        ("remembering-scout", 19, 14, True), ("hive-rat", 12, 22, True, "Hive Rat (sluice)"), ("hive-rat", 12, 27, True, "Hive Rat (sluice)"),
        ("hive-rat", 12, 32, True, "Hive Rat (sluice)"), ("swarm-cranium-rats", 17, 27, True, "Swarm (only if cruel to rats)")],
        pins=[(17, 15, "6", "6. The drains and ossuary (below)"), (15, 13, "H", HAND, TOOL), (28, 30, "H", HAND, TOOL),
              (27, 11, "H", HAND, TOOL), (27, 27, "Q", "6. The drains and ossuary (below)"), (29, 38, "S", "6. The drains and ossuary (below)"), (13, 24, "T", *TRAPS),
              (17, 37, "↑", "6. The drains and ossuary (below)"), (28, 39, "X", OUT), (26, 38, "T", *TRAPS), (22, 22, "?", WANDER), (28, 8, "C", CLOCK)],
        fog_reveal=[(11, 34, 24, 40)], src_dir=SRC)

    # 3. THE HIVE'S SEWERS: The Imperial Sewers
    scene("3-sewers", "Mortuary 3: The Hive's Sewers (way in and out)", "imperial-sewers.jpg", 75,
        PCS([(35, 45), (36, 46), (37, 45), (35, 47), (38, 46)]) + [
        ("remembering-scout", 31, 45, True, "Remembering Scout (guide)"),
        ("hive-rat", 10, 12, True, "Hive Rat (patrol)"), ("hive-rat", 24, 21, True, "Hive Rat (patrol)"), ("hive-rat", 14, 38, True, "Hive Rat (patrol)"),
        ("hive-rat", 40, 30, True, "Hive Rat (patrol)"), ("swarm-cranium-rats", 25, 38, True, "Swarm (only if cruel to rats)")],
        pins=[(36, 44, "W", WAYS), (24, 15, "6", "6. The drains and ossuary (below)"), (25, 39, "?", WANDER), (10, 12, "?", WANDER), (36, 45, "X", OUT)],
        fog_reveal=[(33, 42, 41, 49)])
