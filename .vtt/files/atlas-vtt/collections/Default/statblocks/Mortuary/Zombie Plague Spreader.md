---
statblock: inline
tags: [mortuary, creature]
---

```statblock
name: "Zombie Plague Spreader"
size: "Medium"
type: "undead"
alignment: ""
ac: 10
hp: 78
hit_dice: "12d8 + 24"
speed: "30 ft."
stats: [16, 10, 15, 3, 5, 5]
damage_resistances: "necrotic"
damage_immunities: "poison"
condition_immunities: "charmed, exhaustion, poisoned"
senses: "darkvision 60 ft., passive Perception 7"
languages: "understands the languages it knew in life but can't speak"
cr: "4"
image: "atlas-vtt/assets/mortuary/art/ghoul.webp"
traits:
  - name: "Undead Fortitude"
    desc: "If damage reduces the zombie to 0 hit points, it must make a Constitution saving throw with a DC of 5 + the damage taken, unless the damage is radiant or from a critical hit. On a success, the zombie drops to 1 hit point instead."
  - name: "Unusual Nature"
    desc: "The zombie doesn't require air, food, drink, or sleep."
  - name: "Viral Aura"
    desc: "Any creature that starts its turn within 10 feet of the plague spreader must make a DC 12 Constitution saving throw. On a failed save, the creature is poisoned and can't regain hit points until the end of its next turn. On a successful save, the creature is immune to this plague spreader's Viral Aura for 24 hours."
actions:
  - name: "Multiattack"
    desc: "The plague spreader makes two Slam attacks."
  - name: "Slam"
    desc: "Melee Weapon Attack: +5 to hit, reach 5 ft., one target. Hit: 6 (1d6 + 3) bludgeoning damage plus 9 (2d8) necrotic damage."
  - name: "Virulent Miasma (1/Day)"
    desc: "The plague spreader releases toxic gas in a 30-foot-radius sphere centered on itself. Each creature in that area must make a DC 12 Constitution saving throw, taking 14 (4d6) poison damage on a failed save, or half as much damage on a successful one. A Humanoid reduced to 0 hit points by this damage dies and rises as a zombie 1 minute later (PCs: use the decided revival rule). The zombie acts immediately after the plague spreader in the initiative count."
```

*The DM's own stat block from the Sigil prep (Adventure 12), unchanged.*
