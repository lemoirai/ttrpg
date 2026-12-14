*Every step here was tried in this vault on 13 Dec 2026 (Atlas 0.22.1). The prep links here the first time each one comes up. Toolbar icons, left to right along the bottom of the map: ✋ Move · ☁ Fog · ✏ Draw · 📏 Measure · 💡 Light · 📍 Pins · … · 🪙 Loot and tables · 🖼 Images · ⌘ Command palette · 👁 GM / player view.*

## Open the scenes
- **Ctrl+P → "Atlas VTT: Open scene browser" → Scenes → Mortuary** folder, then double-click a scene. A scene never opened shows a blank map icon instead of a preview; it is still there.
- Or, in the file tree: `atlas-vtt/collections/Default/scenes/Mortuary/` → `1-mortuary`, `2-ossuary`, `3-sewers`.
- Open scenes sit as **tabs along the top of the map**. Click **+** to open another.

| Scene | Map | Starts with |
|---|---|---|
| 1 The Mortuary | Cinereous Basilica (church above, crypt below) | Party on the front steps (NE); only the steps revealed |
| 2 Drains and Ossuary | Ossuary of Whispers | Everything fogged |
| 3 The Hive's Sewers | Imperial Sewers | Party at the street manhole; only that end revealed |

## Reveal a room (fog of war)
The fog is one solid sheet: players see black. Each map is divided into **rooms** along its walls (doors split rooms), so you reveal one room at a time.
1. Click **☁ Fog** in the toolbar. A second bar appears.
2. On its left, pick **Eraser** (not the cloud).
3. Pick the **Room** shape (the doorway icon, sixth along).
4. **Click inside the room.** That whole room opens for the players.

**Handwave freely.** Reveal a room when they look into it, a corridor when they walk it, or nothing at all if the room doesn't matter tonight: describe it and move on. The map can stay a mystery to them, never to you: in your view, fog is a grey veil, so you always see everything underneath.

- **Part of a room** (a peek through a door): Eraser with the **Rectangle** or **Brush** shape instead.
- **Hide a room again** (they leave and the dead move in): the **cloud** (not Eraser) with **Room**, then click inside it.
- **Check what they see:** click **👁** (bottom right). Black = hidden. Click again to return to your view.
- **Undo:** Ctrl+Z.
- **Leave the fog tool:** **✋ Move** (or press V) before you drag tokens.

## Show a hidden token
Monsters start **hidden**: you see them faded, players don't. When the party can see one: **right-click it → Show**. To hide it again: **right-click → Hide**.
*Revealing a room does not show the monsters in it. That's deliberate: zombies on slabs look like corpses until they move.*

## Read a statblock (cards)
Every enemy token is linked to its statblock.
- **Right-click the token → Preview:** a card with the full statblock, clickable dice, a **pin** icon to keep it open and a handle to drag it aside. Pin one card per enemy type during a fight.
- **Ctrl-hover** a token for a quick look.
- Click a token to select it: its **HP bar** shows, with **−** and **+**.

## Run a fight
1. Select the enemies (drag a box with ✋ Move, or Shift-click), then **right-click → Add to Initiative**. Add the PCs the same way.
2. **Start combat**, then **Next turn** as you go. **End combat** when it's over.
3. Damage: select a token and use **−** on its HP bar. At 0: **right-click → Kill**. Then apply **Plague Burst** (it's on the zombie's card).

## Spawn an encounter (the Wake Clock)
For the Wake Clock, the Dead Rise or a reinforcement:
1. **Ctrl+P → "Open scene browser" → Encounters** tab → **Mortuary** folder → **double-click** the encounter. A ghost group follows your mouse.
2. **Click** to place them all, or **Shift-click** to place one at a time (handy for scattering the dead). **Esc** cancels.

- **They arrive visible.** Place them in a room that's still fogged, or select them and **right-click → Hide**.
- **Atlas rolls the dice:** Clock 5 wake (1d4+1) and Hive rats (1d4) spawn a rolled number.
- **The Dead Rise** is three encounters (3a, 3b, 3c): one per round. 3b includes Brother Teth; delete him if he's dead or elsewhere.
- **Reinforcement unit** (1 ogre zombie, 2 zombies): whenever a fight needs more weight.
- **The Waking** is already placed on scene 1: unhide those tokens instead of spawning it there.
- **Spawned by mistake?** Press Esc before placing. After placing, the undo button doesn't remove them: **right-click → Delete**.

## Move between scenes
When the party goes below (crypt passage → drains) or into the sewers: open the next scene's tab, drag the **PCs** in from the scene browser's **Players** tab, and reveal the room they arrive in.

## Show the players
- In person, on a second screen: **Ctrl+P → "Open player window"**, drag that window to the TV, then **"Show current map in local player window"**.
- **"Send current map to player view"** sends the scene you're on.
- The **👁** button previews exactly what they'll see.

## Roll a table
Click **🪙** in the toolbar: all seven Mortuary tables are listed (fingerprints, omens, someone was here, bodies, what Lucida hears, wandering finds, rewards). Pick one, then **Roll**. The same tables are in [[The Mortuary - Roll Tables]].

## Use the pins
The numbered and lettered circles are **GM-only**. **Click one** to open its section of the prep.

| Pin | Opens |
|---|---|
| 1–6 | The areas |
| Q | Researcher Quell's body and the sigil key |
| W | Ways in |
| X | Ways out |
| T | Trap placement |
| H | Handouts (toolkit) |
| L | The lockdown |
| C | The Wake Clock |
| R / ? | The roof and wandering content |
| ↓ | Stairs between floor and crypt |

## Buttons in the prep
The same buttons are in two places: the **DM panel** beside the map, and a block under each area of the prep (reading view; the sewers' block is a folded **Sewer controls** box after area 6).

**Open the panel:** **DM panel** at the top right of the map, or the crossed-swords ribbon icon. Switch maps with the **Mortuary**, **Ossuary** and **Sewers** buttons, then pick a room from the list (the rooms on that map). It also has the roll tables. Keep it off any screen your players see.

| Button | What it does |
|---|---|
| **Undo: …** | Reverses the last button action and names it first. Press again to go further back |
| **Open map** | Brings up that room's scene |
| **Reveal room** / **Cover room** | Opens or re-covers the room for players |
| **Show creatures** / **Hide creatures** | The room's creatures (not the party, Orvan, the sealed specimen, the scout or the cruelty-only swarm) |
| **Roll initiative** | Adds the room's **shown** enemies; each rolls its own d20 plus DEX |
| **Add rat allies** | Adds shown freed, conflicted or Remembering rats, for when they fight |
| **Spawn …** | Adds that group to the room, **hidden** |
| **Add party** | Adds the PCs with no number: type in what the players roll |
| **Hivemind** | On: rats of one faction added from then on share a roll. Stays as you left it |
| **Start combat** / **End combat** / **Clear initiative** | Starts the turn order, stops it, or empties the list |

- **A fight:** Show creatures → Roll initiative → Add party → type their rolls → Start combat.
- **Undo only covers these buttons.** For things you did by hand, use Atlas's own undo arrow or right-click the token. It forgets its history if Obsidian restarts.
- Undoing **End combat** or **Clear initiative** brings the list back.
- Pressing **Spawn** twice spawns twice: press Undo.
- Made by the local plugin **Mortuary cues** (Settings → Community plugins). It relies on Atlas 0.22.1's internals, so **don't update Atlas before the session**. If a button fails, the manual steps above still work.

## Jump between text and map
- **In the prep**, small buttons sit in the sentences: **Scene 1/2/3** opens that map, **Roll …** rolls a table and shows the result, **Handout A–J** pops up only the players' text (read it out, or show your screen).
- **Back to text** (top right of the map, and in the DM panel) returns you to the line whose button you last pressed, or else to the note you were last reading.
- Following an ordinary link between notes? Use the **←** arrow at the top left of the note.

## Save, load, reset
In the **DM panel**, pick the map first. Each map has **one save**.

| Button | What it does |
|---|---|
| **Save** | Keeps the map as it is now: creatures (position, hit points, hidden or shown), fog, initiative and zoom. Asks before replacing an older save |
| **Load** | Goes back to that save |
| **Reset** | Goes back to the beginning, and removes spawned creatures. Your save is kept |

**Undo** reverses a Load or a Reset. Pins and drawings are left alone.

**Zoom:** each map remembers where you left it, also after restarting Obsidian. Reset doesn't move your view.

## Rolls and traps
In the DM panel, rolls appear in the box at the top.

- **Attacks and saves:** pick a creature on the map, then an attack (to hit and damage), a save (STR to CHA) or **Undead Fortitude**. A natural 20 doubles the damage dice.
- **Traps and hazards:** shows the trigger, the DCs and the effect, and rolls the damage.
- **In the prep:** **Trap: …** and dice buttons sit at the lines where they happen.

## Sound
In the DM panel, press **Sound** to turn it on (it starts off). Then:

- Each map plays its own background: rain (Mortuary), cave (Ossuary and Sewers).
- Effects fire on their own: revealing some rooms, showing or spawning creatures, and springing traps. The bell plays for the second Dead Rise wave.
- The buttons under **Sound** play this map's effects by hand. **Stop all** silences everything.
- Played by **DnDJay Soundboard**, which has a loadout for each map (Mortuary, Ossuary, Sewers) with volume sliders. Its loadout switches with the map.

Sound credits: `atlas-vtt/assets/mortuary/sounds/effects/CREDITS.md`.

*Art and map credits: `atlas-vtt/assets/mortuary/CREDITS.md`. Maps by Dyson Logos (free for personal use): [Basilica](https://dysonlogos.blog/wp-content/uploads/2024/09/basilica.jpg), [Ossuary](https://dysonlogos.blog/wp-content/uploads/2025/11/ossuary-of-whispers-untagged.png), [Sewers](https://dysonlogos.blog/wp-content/uploads/2022/08/imperial-sewers.jpg).*
