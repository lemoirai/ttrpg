"""Write rooms.json for the Mortuary cues plugin: room shapes (as Atlas's Room tool draws them) and free floor cells."""
import sys, json, numpy as np
from scipy import ndimage as ndi
from PIL import Image
B = "__VAULT__/.atlas-build"; V = "__VAULT__"
sys.path.insert(0, B + "/fogseg"); import rooms
W = "__VAULT__/.atlas-build/walk.json"; walk = json.load(open(W))
SC = "atlas-vtt/collections/Default/scenes/Mortuary/"
R = lambda label, spawns=(): dict(label=label, spawns=[dict(label=a, encounter=b) for a, b in spawns])
CFG = {"1-mortuary": ("bas", {
  "office": ("1 Front office", R("Front office")), "dormitory": ("Staff dormitory", R("Staff dormitory")),
  "cold": ("2 Cold room", R("Cold room", [("Reinforcements", "unit"), ("Spreader", "clock7"), ("Clock 5 wake", "clock5"),
            ("Dead Rise 1", "dead-rise"), ("Dead Rise 2", "dead-rise-2"), ("Dead Rise 3", "dead-rise-3")])),
  "porch": ("Porch (cart dock)", R("Cart dock porch")), "roof": ("Roof stair", R("Roof stair")),
  "crematorium": ("3 Crematorium", R("Crematorium")), "passage": ("Crypt passage", R("Crypt passage", [("Reinforcements", "unit"), ("Clock 5 wake", "clock5")])),
  "lab": ("4 Laboratory", R("Laboratory", [("Freed rats", "subject-c")])), "drawers": ("Drawers (behind the secret door)", R("Drawers", [("Clock 5 wake", "clock5")])),
  "ward": ("5 Ward control", R("Ward control", [("Clock 5 wake", "clock5")])),
  "steps": ("Front steps (front door)", R("Front steps"))}),
 "2-ossuary": ("oss", {
  "entrance": ("Entrance hall (stairs up)", R("Entrance hall")), "mainhall": ("Main hall (ossuary)", R("Main hall", [("Hive rats", "hive-rats"), ("Swarm", "gauntlet-swarm")])),
  "northhall": ("North hall (memorial)", R("Memorial hall")), "colonnade": ("The squeeze", R("East colonnade")),
  "shrine": ("Bone shrine (Teth)", R("Bone shrine")), "refuge": ("Researcher's refuge", R("Quell's refuge"))}),
 "3-sewers": ("sew", {
  "manhole": ("Manhole (street)", R("Manhole")), "hivecourt": ("Hive court", R("Hive court", [("Hive rats", "hive-rats"), ("Swarm", "gauntlet-swarm")])),
  "shaft": ("Shaft up to the ossuary", R("Shaft")), "northwarren": ("NW warren", R("NW warren")), "junction": ("Junction and river", R("River junction")),
  "central": ("Central maze", R("Central maze")), "centraleast": ("Central-east maze", R("Central-east maze")), "southchannel": ("South channel", R("South channel")),
  "westchannel": ("West channel", R("West channel")), "fareast": ("Far east", R("Far east")), "eastcells": ("East cells", R("East cells")),
  "northeast": ("NE storeroom", R("NE storeroom")), "northern": ("North hall", R("North hall")), "southroom": ("South room", R("South room"))})}
out = {}
for slug, (k, defs) in CFG.items():
    seg = rooms.regions(k); vor = seg["vor"]; H, Wd = vor.shape; sc = Wd / seg["W"]; g = 75
    floor = np.array(Image.open(rooms.D + seg["f"]).convert("L").resize((Wd, H))) > rooms.ROOMS[k][1]
    atlas = json.load(open(f"{V}/{SC}{slug}.atlasmap"))["state"]["objects"]
    for key, (name, r) in defs.items():
        i = seg["names"].index(name) + 1
        if name in walk[slug]["rooms"] and walk[slug]["rooms"][name].get("added"):
            pts = walk[slug]["rooms"][name]["added"][0]["points"]
        else:  # starts revealed: use the scene's own erase shape
            pts = next(f for f in atlas["fog"].values() if f.get("isErasing"))["points"]
        cells = []
        for gy in range(int(seg["H"] // g)):
            for gx in range(int(seg["W"] // g)):
                sl = (slice(int((gy + .2) * g * sc), int((gy + .8) * g * sc)), slice(int((gx + .2) * g * sc), int((gx + .8) * g * sc)))
                if floor[sl].size and floor[sl].mean() > .9 and (vor[sl] == i).mean() > .9: cells.append([gx, gy])
        if len(cells) < 4:  # tiny rooms: accept partly cluttered squares
            cells = [[gx, gy] for gy in range(int(seg["H"] // g)) for gx in range(int(seg["W"] // g))
                     if (vor[int((gy + .5) * g * sc), int((gx + .5) * g * sc)] == i) and floor[int(gy * g * sc):int((gy + 1) * g * sc), int(gx * g * sc):int((gx + 1) * g * sc)].mean() > .5]
        if cells:  # nearest the middle of the room first, spread out
            c = np.mean(cells, axis=0); cells.sort(key=lambda p: ((p[0] + p[1]) % 2, (p[0]-c[0])**2 + (p[1]-c[1])**2))
        out[key] = dict(r, name=r["label"], scene=SC + slug + ".atlasmap", cells=cells,
                        polygon=[dict(x=round(p["x"], 1), y=round(p["y"], 1)) for p in pts])
        print(f"{key:13} {len(pts):4} points {len(cells):4} floor cells, {len(r['spawns'])} spawns")
json.dump(out, open(f"{V}/.obsidian/plugins/mortuary-cues/rooms.json", "w"))
