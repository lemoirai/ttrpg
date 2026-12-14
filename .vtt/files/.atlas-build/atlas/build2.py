"""Real-content Atlas build for The Mortuary in the ~/git/dnd root vault (no maps yet)."""
import json, os, shutil, time
from PIL import Image

V = "__VAULT__"
SYNC = f"{V}/ttrpg-sync/ttrpg-sync"
EXR = "ttrpg-sync/ttrpg-sync/Excluded"            # vault-relative from the root vault
PREP = f"{EXR}/Mortuary (17 Dec)/2026.12.17 The Mortuary - DM Prep.md"
TOOL = f"{EXR}/Vecna Arc/Vecna's Reach - DM Toolkit.md"
TABLES = f"{EXR}/Mortuary (17 Dec)/The Mortuary - Roll Tables.md"
COL = "Default"; TAG = "Mortuary"
CDIR = f"{V}/atlas-vtt/collections/{COL}"
ART = "atlas-vtt/assets/mortuary/art"
NOW = int(time.time() * 1000)
out = []
def w(path, text):
    os.makedirs(os.path.dirname(path), exist_ok=True); open(path, "w").write(text); out.append(path.replace(V + "/", ""))
def wj(path, obj): w(path, json.dumps(obj, indent=2, ensure_ascii=False))

# --- library + collection (copied from the sync vault's Atlas so settings match)
if not os.path.exists(f"{V}/atlas-vtt/library.json"):
    os.makedirs(CDIR, exist_ok=True)
    shutil.copy(f"{SYNC}/atlas-vtt/library.json", f"{V}/atlas-vtt/library.json")
    col = json.load(open(f"{SYNC}/atlas-vtt/collections/{COL}/collection.json"))
    col["settings"].pop("randomTables", None)
    wj(f"{CDIR}/collection.json", col)

# --- Lash token crop (face, hair and chin)

# --- creature notes (Fantasy Statblocks code blocks; SRD base + homebrew overrides)
FORT = ("Undead Fortitude", "If damage reduces the zombie to 0 hit points, it must make a Constitution saving throw with a DC of 5 + the damage taken, unless the damage is radiant or from a critical hit. On a success, the zombie drops to 1 hit point instead.")
BURST = ("Plague Burst (homebrew, decided 13 Dec)", "When this zombie drops to 0 hit points from anything but fire or radiant damage, it bursts in a sour cloud. Each creature within 10 feet makes a DC 13 Constitution saving throw or becomes Infected (see the toolkit). Corpses within 10 feet rise as plague zombies at the start of the next round; each corpse can rise only once. Describe it as a cloud and a slump, never gore.")
def entries(name, items):
    s = f"{name}:\n"
    for n, d in items: s += f"  - name: {json.dumps(n, ensure_ascii=False)}\n    desc: {json.dumps(d, ensure_ascii=False)}\n"
    return s
def creature(fname, fields, traits=None, actions=None, note=""):
    body = "".join(f"{k}: {json.dumps(v, ensure_ascii=False) if isinstance(v, str) else json.dumps(v)}\n" for k, v in fields.items())
    if traits: body += entries("traits", traits)
    if actions: body += entries("actions", actions)
    md = f"---\nstatblock: inline\ntags: [mortuary, creature]\n---\n\n```statblock\n{body}```\n\n{note}\n"
    p = f"{CDIR}/statblocks/Mortuary/{fname}.md"; w(p, md); return p.replace(V + "/", "")
SB = {}
SB["zombie"] = creature("Plague Zombie", {"creature": "Zombie", "name": "Plague Zombie", "image": f"{ART}/zombie.webp"}, [FORT, BURST],
    note="*SRD Zombie (from Fantasy Statblocks' bestiary) plus the arc's Plague Burst rule.*")
SB["ogre"] = creature("Plague Ogre Zombie", {"creature": "Ogre Zombie", "name": "Plague Ogre Zombie", "image": f"{ART}/draugr.webp"}, [FORT, BURST],
    note="*SRD Ogre Zombie plus Plague Burst. The dead aren't only human: a Mortuary porter, an ogre dockhand.*")
SB["spreader"] = creature("Zombie Plague Spreader", {
    "name": "Zombie Plague Spreader", "size": "Medium", "type": "undead", "alignment": "", "ac": 10, "hp": 78, "hit_dice": "12d8 + 24", "speed": "30 ft.",
    "stats": [16, 10, 15, 3, 5, 5], "damage_resistances": "necrotic", "damage_immunities": "poison", "condition_immunities": "charmed, exhaustion, poisoned",
    "senses": "darkvision 60 ft., passive Perception 7", "languages": "understands the languages it knew in life but can't speak", "cr": "4", "image": f"{ART}/ghoul.webp"},
    [FORT, ("Unusual Nature", "The zombie doesn't require air, food, drink, or sleep."),
     ("Viral Aura", "Any creature that starts its turn within 10 feet of the plague spreader must make a DC 12 Constitution saving throw. On a failed save, the creature is poisoned and can't regain hit points until the end of its next turn. On a successful save, the creature is immune to this plague spreader's Viral Aura for 24 hours.")],
    [("Multiattack", "The plague spreader makes two Slam attacks."),
     ("Slam", "Melee Weapon Attack: +5 to hit, reach 5 ft., one target. Hit: 6 (1d6 + 3) bludgeoning damage plus 9 (2d8) necrotic damage."),
     ("Virulent Miasma (1/Day)", "The plague spreader releases toxic gas in a 30-foot-radius sphere centered on itself. Each creature in that area must make a DC 12 Constitution saving throw, taking 14 (4d6) poison damage on a failed save, or half as much damage on a successful one. A Humanoid reduced to 0 hit points by this damage dies and rises as a zombie 1 minute later (PCs: use the decided revival rule). The zombie acts immediately after the plague spreader in the initiative count.")],
    note="*The DM's own stat block from the Sigil prep (Adventure 12), unchanged.*")
SB["teth"] = creature("Brother Teth", {"creature": "Cult Fanatic", "name": "Brother Teth", "hp": 33, "hit_dice": "6d8 + 6", "image": f"{ART}/class-occultist.webp"},
    [("Spellcasting", "4th-level caster (Wisdom). Spell save DC 11, +3 to hit. Cantrips: light, sacred flame (DEX save, 1d8 radiant), thaumaturgy. 1st level (4 slots): command, inflict wounds (+3 to hit, 3d10 necrotic), shield of faith. 2nd level (3 slots): hold person, spiritual weapon (+3 to hit, 1d8 + 1 force)."),
     ("Dark Devotion", "Teth has advantage on saving throws against being charmed or frightened."),
     ("Clouded Eye", "His left eye is clouded: infected, and a true believer. Players can't easily tell which came first. Carries Handout I."),
     ("The Backup Bell", "If he rings it (an action), the Wake Clock jumps to 6."),
     ("Lines & Veils", "Command and hold person are fine as brief effects; never use them to make a PC act against an ally.")],
    [('Multiattack', 'The fanatic makes two melee attacks.'), ('Dagger', 'Melee or Ranged Weapon Attack: +4 to hit, reach 5 ft. or range 20/60 ft., one creature. Hit: 4 (1d4 + 2) piercing damage.'), ('Inflict Wounds (1st level)', 'Melee Spell Attack: +3 to hit, reach 5 ft., one creature. Hit: 16 (3d10) necrotic damage.'), ('Spiritual Weapon (2nd level, bonus action)', 'Melee Spell Attack: +3 to hit, one creature. Hit: 5 (1d8 + 1) force damage.'), ('Sacred Flame (cantrip)', 'One creature within 60 feet makes a DC 11 Dexterity saving throw or takes 4 (1d8) radiant damage.')],
    note="*SRD Cult Fanatic as a named Vecnan.*")
SB["cultist"] = creature("Vecnan Cultist", {"creature": "Cultist", "name": "Vecnan Cultist", "image": f"{ART}/hooded-men.webp"},
    note="*SRD Cultist. Spare hands for Teth, or a redeemable cultist (mercy).*")
SB["orvan"] = creature("Clerk Orvan", {"creature": "Commoner", "name": "Clerk Orvan (infected)", "image": f"{ART}/acolyte.webp"},
    [("Infected", "Left eye faintly clouded, left hand cold. He smiles a beat too late (Insight DC 15). Healing magic reveals gaps in his memory. The cure frees him."),
     ("Not a Fighter", "He flees or hides rather than fights. Killing him is easy and loses his testimony.")],
    [("Ring the Bell", "Orvan rings the brass bell: the quarantine wards flare and the lockdown begins (Wake Clock 4)."),
     ("Club", "Melee Weapon Attack: +2 to hit, reach 5 ft., one target. Hit: 2 (1d4) bludgeoning damage.")],
    note="*SRD Commoner as the Mortuary's infected clerk. Mercy: cure him and he testifies.*")
RAT_T = [("Illumination", "As a bonus action, the rat can shed dim light from its brain in a 5-foot radius or extinguish it."),
         ("Telepathic Shroud", "Immune to effects that would sense its emotions or read its thoughts, and to divination, unless it chooses to share (a willing rat can talk to Lucida)."),
         ("Hive (arc note)", "Hive rats share what they see. Freed (Unbound) and Remembering rats don't, and speak for themselves.")]
SB["rat"] = creature("Cranium Rat", {"creature": "Rat", "name": "Cranium Rat", "ac": 12, "stats": [2, 14, 10, 4, 11, 8], "languages": "telepathy 30 ft.", "image": f"{ART}/rat-brown-token.webp"},
    RAT_T, [("Bite", "Melee Weapon Attack: +4 to hit, reach 5 ft., one target. Hit: 1 piercing damage. A Hive rat's bite: DC 13 Constitution save or Infected.")],
    note="*SRD Rat with homebrew cranium-rat traits (the book version is in Monsters of the Multiverse). One note serves the Hive, Subject group C, the conflicted rat and the Remembering scout: ring colors tell them apart.*")
SB["swarm"] = creature("Swarm of Cranium Rats", {"creature": "Swarm of Rats", "name": "Swarm of Cranium Rats (Hive)", "ac": 12, "hp": "76 (17d8)", "cr": "5",
    "stats": [9, 14, 10, 15, 11, 14], "languages": "telepathy 30 ft.", "image": f"{ART}/rat-black-token.webp"},
    [RAT_T[0], RAT_T[1], ("Swarm", "The swarm can occupy another creature's space and vice versa, and it can move through any opening large enough for a Tiny rat. It can't regain hit points or gain temporary hit points.")],
    [("Multiattack", "The swarm makes two Bite attacks."),
     ("Bites", "Melee Weapon Attack: +5 to hit, reach 0 ft., one target in the swarm's space. Hit: 14 (4d6) piercing damage, or 7 (2d6) if the swarm has half its hit points or fewer. Hive bite: DC 13 Constitution save or Infected."),
     ("Psychic Chorus (Recharge 5-6)", "Many small voices speak as one. Each creature of the swarm's choice within 20 feet makes a DC 13 Wisdom saving throw, taking 14 (4d6) psychic damage on a failure or half as much on a success.")],
    note="*SRD Swarm of Rats scaled up to Level 7 (homebrew). Mind-control spells left out on purpose: we never force a PC's actions (Lines & Veils). Only if the party has been cruel to rats, or in the Dead Rise.*")

# --- tokens
RED, BLUE, VIOLET, SILVER, GREEN, PURPLE, GOLD = "#d94a4a", "#4aa3d9", "#b06ad9", "#c8c8c8", "#6aa84f", "#8e5bd9", "#e0b84a"
TOK = [  # key, name, art, statblock, size, ring, pc
 ("plague-zombie", "Plague Zombie", "zombie.webp", "zombie", 1, GREEN, False),
 ("plague-ogre-zombie", "Plague Ogre Zombie", "draugr.webp", "ogre", 2, GREEN, False),
 ("plague-spreader", "Zombie Plague Spreader", "ghoul.webp", "spreader", 1, "#c8d94a", False),
 ("brother-teth", "Brother Teth", "class-occultist.webp", "teth", 1, PURPLE, False),
 ("vecnan-cultist", "Vecnan Cultist", "hooded-men.webp", "cultist", 1, PURPLE, False),
 ("clerk-orvan", "Clerk Orvan", "acolyte.webp", "orvan", 1, GOLD, False),
 ("hive-rat", "Hive Rat", "rat-brown-token.webp", "rat", 1, RED, False),
 ("subject-c-rat", "Subject C Rat (freed)", "rat-brown-token.webp", "rat", 1, BLUE, False),
 ("conflicted-rat", "The Conflicted Rat", "rat-brown-token.webp", "rat", 1, VIOLET, False),
 ("remembering-scout", "Remembering Scout", "rat-traveller-token.webp", "rat", 1, SILVER, False),
 ("swarm-cranium-rats", "Swarm of Cranium Rats", "rat-black-token.webp", "swarm", 1, RED, False),
 ("pc-lash", "Lash", "pc-lash.png", None, 1, GOLD, True),
 ("pc-lucida", "Lucida (placeholder art)", "class-rogue.webp", None, 1, GOLD, True),
 ("pc-aestra", "Aestra (placeholder art)", "class-paladin.webp", None, 1, GOLD, True),
 ("pc-herra", "Herra (placeholder art)", "class-fighter.webp", None, 1, GOLD, True),
 ("pc-gwyneth", "Gwyneth (placeholder art)", "centaur.webp", None, 1, GOLD, True),
]
REC = {}
for key, name, art, sb, size, ring, pc in TOK:
    tid = f"token-mortuary-{key}"
    r = {"format": 1, "type": "token", "id": tid, "name": name, "imagePath": f"{ART}/{art}", "collection": COL,
         "tags": [TAG] + (["PC"] if pc else []), "showRing": True, "ringColor": ring, "size": size, "createdAt": NOW, "modifiedAt": NOW}
    if sb: r["statblockPath"] = SB[sb]
    if pc: r["playerCharacter"] = True
    wj(f"{CDIR}/tokens/Mortuary/{tid}.json", {"atlasRecord": r}); REC[key] = r

# --- encounters
def enc(slug, name, parts, diff, desc):
    tl = []
    for key, n in parts:
        r = REC[key]; base = {"id": r["id"], "name": r["name"], "imagePath": r["imagePath"], "size": r["size"], "statblockPath": r["statblockPath"]}
        tl += [dict(base, quantity=n)] if isinstance(n, str) else [dict(base) for _ in range(n)]
    eid = f"encounter-mortuary-{slug}"
    wj(f"{CDIR}/encounters/Mortuary/{eid}.json", {"tokens": tl, "difficulty": diff, "description": desc,
       "atlasRecord": {"format": 1, "type": "encounter", "id": eid, "name": name, "collection": COL, "tags": [TAG], "createdAt": NOW, "modifiedAt": NOW}})
enc("waking", "Mortuary 1: The Waking (clock 5)", [("plague-zombie", 8), ("plague-ogre-zombie", 2), ("plague-spreader", 1)], "medium", "Set piece 1. Teaches the fire/radiant rule; bursts and infection do the draining.")
enc("clock5", "Mortuary: Clock 5 wake (1d4+1)", [("plague-zombie", "1d4+1")], "easy", "Wake Clock 5: zombies wake wherever the party isn't.")
enc("clock7", "Mortuary: Clock 7 spreader", [("plague-spreader", 1)], "medium", "Wake Clock 7: a spreader wakes among the dead.")
enc("gauntlet-swarm", "Mortuary 2: Gauntlet swarm (only if cruel to rats)", [("swarm-cranium-rats", 1)], "medium", "Set piece 2 is traps and a hazard; add the swarm only if the party has been cruel to rats.")
enc("dead-rise", "Mortuary 3: The Dead Rise (clock 8)", [("plague-zombie", 10), ("plague-ogre-zombie", 2), ("plague-spreader", 2), ("brother-teth", 1), ("swarm-cranium-rats", 1)], "hard", "The climax. Hold a room or fight out by their chosen route.")
enc("hive-rats", "Mortuary: Hive rats (1d4)", [("hive-rat", "1d4")], "easy", "Scouts, watchers, trap-setters.")
enc("subject-c", "Mortuary: Subject group C (3 freed rats)", [("subject-c-rat", 3)], "easy", "Mercy: free them for telepathic warnings.")

# --- notes (prep, toolkit, tables, credits)
CRED = "atlas-vtt/assets/mortuary/CREDITS.md"
rc = json.load(open("__VAULT__/.atlas-build/web/rat_credits.json"))
cred = "# Art credits: The Mortuary\n\n" + "".join(f"- **{f}**: *{t}*, {m['artist']}. {m['license']}. Source: {m['page']}\n" for f, t, m in rc)
cred += "- **zombie, draugr, ghoul, hooded-men, acolyte, centaur**: from *Illustrated Bestiary* by Oozejar (Gourdin Konbo Club), as cropped by Atlas VTT. CC BY-SA 4.0. See `art/atlas-bestiary-credits.md`.\n"
cred += "- **class-occultist, class-rogue, class-paladin, class-fighter**: class icons by Sketch Studio, commissioned by Maatlock, redrawn by Atlas VTT. CC BY 4.0.\n"
cred += "- **pc-lash**: Lash's character art (the player's own art, used as-is; table use only).\n"
w(f"{V}/{CRED}", cred)
for name, path in [("The Mortuary: DM Prep", PREP), ("Vecna's Reach: DM Toolkit", TOOL), ("The Mortuary: Roll Tables", TABLES), ("The Mortuary: Art credits", CRED)]:
    nid = "note-mortuary-" + name.split(":")[-1].strip().lower().replace(" ", "-")
    wj(f"{CDIR}/notes/Mortuary/{nid}.json", {"atlasRecord": {"format": 1, "type": "note", "id": nid, "name": name, "notePath": path, "collection": COL, "tags": [TAG], "createdAt": NOW, "modifiedAt": NOW}})
col = json.load(open(f"{CDIR}/collection.json"))
col["settings"]["randomTables"] = [t for t in col["settings"].get("randomTables", []) if "Mortuary - Roll Tables" not in t.get("path", "")] + [{"path": TABLES, "index": i, "kind": "text"} for i in range(7)]
col["modifiedAt"] = NOW; wj(f"{CDIR}/collection.json", col)
json.dump(out, open("__VAULT__/.atlas-build/atlas/written2.json", "w"), indent=1)
print(len(out), "files")
