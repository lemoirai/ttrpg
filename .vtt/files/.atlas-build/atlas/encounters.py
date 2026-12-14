"""Core + dial encounters (run after build2.py, which writes the older set)."""
import json, copy, time
E = "__VAULT__/atlas-vtt/collections/Default/encounters/Mortuary"
NOW = int(time.time() * 1000)
def load(s): return json.load(open(f"{E}/encounter-mortuary-{s}.json"))
pool = {t["name"]: t for s in ("waking", "dead-rise") for t in load(s)["tokens"]}
def toks(**n): return [copy.deepcopy(pool[k]) for k, c in n.items() for _ in range(c)]
Z, O, S, T, W = "Plague Zombie", "Plague Ogre Zombie", "Zombie Plague Spreader", "Brother Teth", "Swarm of Cranium Rats"
def save(slug, name, tokens, desc, like="waking"):
    r = load(like); rec = r["atlasRecord"]
    rec.update(id=f"encounter-mortuary-{slug}", name=name, modifiedAt=NOW)
    r.update(tokens=tokens, description=desc)
    json.dump(r, open(f"{E}/encounter-mortuary-{slug}.json", "w"), indent=2)
    print(name, len(tokens))
save("waking", "Mortuary 1: The Waking (core)", toks(**{Z: 8, O: 2}), "1,300 XP. Already on scene 1: unhide instead of spawning there. Dial up: add the spreader at round 2.")
save("dead-rise", "Mortuary 3a: Dead Rise round 1", toks(**{Z: 6, O: 1, S: 1}), "1,850 XP.", "dead-rise")
save("dead-rise-2", "Mortuary 3b: Dead Rise round 2", toks(**{Z: 4, O: 1, T: 1}), "1,100 XP. Drop Teth if he is dead or elsewhere.", "dead-rise")
save("dead-rise-3", "Mortuary 3c: Dead Rise round 3", toks(**{W: 1}), "1,800 XP. Hold it if the party has been kind to rats.", "dead-rise")
save("unit", "Mortuary: Reinforcement unit", toks(**{O: 1, Z: 2}), "550 XP. Add to any fight.", "dead-rise")
