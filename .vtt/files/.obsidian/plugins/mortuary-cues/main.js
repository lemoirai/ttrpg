// Mortuary cues: buttons in DM notes that drive Atlas VTT scenes.
// Uses Atlas's internal store (tested on 0.22.1); an Atlas update may break it.
const { Plugin, Notice, TFile } = require("obsidian");
const ENC = "atlas-vtt/collections/Default/encounters/Mortuary/encounter-mortuary-";
const GRID = 75;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const die = (n) => 1 + Math.floor(Math.random() * n);
const kind = (t) => String(t.assetId || "").replace("token-mortuary-", "");
// hp, and the DEX modifier for initiative (from each creature's statblock)
const CREATURE = {
  "plague-zombie": [22, -2], "plague-ogre-zombie": [85, -2], "plague-spreader": [78, 0], "brother-teth": [33, 2],
  "vecnan-cultist": [9, 1], "clerk-orvan": [4, 0], "hive-rat": [1, 2], "subject-c-rat": [1, 2],
  "conflicted-rat": [1, 2], "remembering-scout": [1, 2], "swarm-cranium-rats": [76, 2],
};
const HOSTILE = ["plague-zombie", "plague-ogre-zombie", "plague-spreader", "brother-teth", "vecnan-cultist", "hive-rat", "swarm-cranium-rats"];
// cranium-rat factions: each can act as one mind when the DM switches Hivemind on
const FACTION = { "hive-rat": "Hive", "swarm-cranium-rats": "Hive", "subject-c-rat": "Freed", "conflicted-rat": "Conflicted", "remembering-scout": "Remembering" };
const ALLIES = ["subject-c-rat", "conflicted-rat", "remembering-scout"];
const roll = (q) => {
  const m = String(q || 1).match(/^(\d*)d(\d+)(?:\+(\d+))?$/);
  if (!m) return Number(q) || 1;
  let total = Number(m[3] || 0);
  for (let i = 0; i < Number(m[1] || 1); i++) total += die(Number(m[2]));
  return total;
};

function inside(pt, poly) {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j];
    if (a.y > pt.y !== b.y > pt.y && pt.x < ((b.x - a.x) * (pt.y - a.y)) / (b.y - a.y) + a.x) hit = !hit;
  }
  return hit;
}

module.exports = class MortuaryCues extends Plugin {
  async onload() {
    this.rooms = JSON.parse(await this.app.vault.adapter.read(`${this.manifest.dir}/rooms.json`));
    this.settings = Object.assign({ hivemind: false }, await this.loadData());
    this.hiveButtons = new Set();
    const hiveLabel = () => `Hivemind: ${this.settings.hivemind ? "ON" : "off"}`;
    this.registerMarkdownCodeBlockProcessor("mortuary", (src, el) => {
      const keys = ((src.match(/rooms?:\s*(.+)/) || [])[1] || "").split(",").map((k) => k.trim()).filter(Boolean);
      const unknown = keys.filter((k) => !this.rooms[k]);
      if (!keys.length || unknown.length) { el.createEl("p", { text: `Mortuary cues: unknown room "${unknown.join(", ")}"` }); return; }
      const row = (title) => {
        const bar = el.createDiv();
        bar.style.cssText = "display:flex;flex-wrap:wrap;gap:4px;align-items:center;margin-bottom:6px";
        const name = bar.createEl("strong", { text: title });
        name.style.cssText = "min-width:9em";
        return bar;
      };
      const add = (bar, label, fn) => bar.createEl("button", { text: label }).addEventListener("click", async () => {
        try { await fn(); } catch (e) { console.error(e); new Notice(`Mortuary cues: ${e.message}`); }
      });
      const first = this.rooms[keys[0]];
      const fight = row("Fight");
      add(fight, "Add party", () => this.party(first));
      const hive = fight.createEl("button", { text: hiveLabel() });
      hive.title = "On: rats of the same faction share one initiative roll";
      this.hiveButtons.add(hive);
      hive.addEventListener("click", async () => {
        this.settings.hivemind = !this.settings.hivemind;
        await this.saveData(this.settings);
        for (const b of this.hiveButtons) b.setText(hiveLabel());
        new Notice(this.settings.hivemind ? "Hivemind on: each rat faction added from now shares one roll" : "Hivemind off: rats roll separately");
      });
      add(fight, "Start combat", () => this.combat(first, true));
      add(fight, "Clear initiative", () => this.combat(first, false));
      for (const key of keys) {
        const room = this.rooms[key], bar = row(room.name);
        add(bar, "Open", () => this.open(room, true));
        add(bar, "Reveal", () => this.fog(room, true));
        add(bar, "Fog", () => this.fog(room, false));
        add(bar, "Show", () => this.creatures(room, false));
        add(bar, "Hide", () => this.creatures(room, true));
        add(bar, "Initiative", () => this.initiative(room));
        add(bar, "Rat allies", () => this.initiative(room, ALLIES));
        for (const s of room.spawns) add(bar, `+ ${s.label}`, () => this.spawn(room, s));
      }
    });
  }

  // Returns the Atlas store with the room's scene loaded. Stays on the note unless `focus`.
  async open(room, focus) {
    const ws = this.app.workspace;
    const file = this.app.vault.getAbstractFileByPath(room.scene);
    if (!(file instanceof TFile)) throw new Error("scene file not found");
    let leaf = ws.getLeavesOfType("atlas-vtt")[0];
    const loaded = () => leaf?.view?.store?.getState().mapPath === room.scene;
    if (!leaf || !loaded()) {
      leaf = leaf || ws.getLeaf("tab");
      await leaf.openFile(file);
      for (let i = 0; i < 40 && !loaded(); i++) await sleep(250);
      await sleep(750);
    }
    if (!loaded()) throw new Error("the scene did not load; open it once by hand");
    if (focus) ws.revealLeaf(leaf);
    return leaf.view.store;
  }

  async fog(room, reveal) {
    const store = await this.open(room, false);
    store.getState().addFogOperation({ id: `fog_cue_${Date.now()}`, kind: "fog", timestamp: Date.now(), type: "lasso", isErasing: reveal, points: room.polygon.map((p) => ({ ...p })) });
    new Notice(`${room.name}: ${reveal ? "revealed to players" : "fogged"}`);
  }

  inRoom(store, room) {
    return Object.values(store.getState().objects.tokens).filter((t) => inside(t, room.polygon));
  }

  async creatures(room, hide) {
    const store = await this.open(room, false);
    // PCs, Orvan, the sealed specimen and conditional creatures are left alone
    const ids = this.inRoom(store, room)
      .filter((t) => !t.playerCharacter && !["clerk-orvan", "remembering-scout"].includes(kind(t)) && !/sealed|only if/i.test(t.name))
      .map((t) => t.id);
    store.getState().updateTokens(ids.map((id) => ({ id, changes: { isHidden: hide } })));
    new Notice(`${room.name}: ${ids.length} creature(s) ${hide ? "hidden" : "shown"}`);
  }

  entry(t, mod) {
    return { tokenId: t.id, name: t.name, initiative: 0, awaitingInitiative: true, initiativeModifier: mod, imagePath: t.imagePath,
      isNPC: !t.playerCharacter, ...(t.statblockPath ? { statblockPath: t.statblockPath } : {}) };
  }

  // Shown, living creatures of the given kinds join the tracker, each with its own d20.
  // With Hivemind on, cranium rats of one faction share a roll instead.
  async initiative(room, kinds = HOSTILE) {
    const store = await this.open(room, false);
    const S = () => store.getState();
    const tracked = new Set(S().initiative.entries.map((e) => e.tokenId));
    const fresh = this.inRoom(store, room).filter((t) => kinds.includes(kind(t)) && !t.isHidden && !tracked.has(t.id) && !(t.resources?.hp && t.resources.hp.current <= 0));
    if (!fresh.length) { new Notice(`${room.name}: nothing new to add (press Show first)`); return; }
    const faction = (t) => (this.settings.hivemind ? FACTION[kind(t)] : undefined);
    const shared = {}, rolls = {};
    for (const e of S().initiative.entries) {
      const t = S().objects.tokens[e.tokenId];
      if (t && !e.awaitingInitiative && faction(t)) shared[faction(t)] = e.initiative;
    }
    for (const t of fresh) {
      const mod = CREATURE[kind(t)][1], link = faction(t);
      let total = link ? shared[link] : undefined;
      if (total === undefined) {
        total = die(20) + mod;
        if (link) shared[link] = total;
        const type = link ? `${link} rats as one` : `${t.name.replace(/ \d+$| \(.*\)$/, "")} (${mod < 0 ? "−" : "+"}${Math.abs(mod)})`;
        (rolls[type] ||= []).push(total);
      }
      const id = S().addToInitiative(this.entry(t, mod));
      S().updateInitiativeEntry(id, { initiative: total, awaitingInitiative: false });
    }
    S().setInitiativeTrackerOpen(true);
    new Notice(`${room.name}: ${fresh.length} added\n${Object.entries(rolls).map(([type, r]) => `${type}: ${r.join(", ")}`).join("\n")}`, 10000);
  }

  // PCs join without a number: the players roll their own.
  async party(room) {
    const store = await this.open(room, false);
    const S = () => store.getState();
    const tracked = new Set(S().initiative.entries.map((e) => e.tokenId));
    const pcs = Object.values(S().objects.tokens).filter((t) => t.playerCharacter);
    if (!pcs.length) { new Notice("No PC tokens on this scene. Drag them in from the scene browser's Players tab."); return; }
    const fresh = pcs.filter((t) => !tracked.has(t.id));
    for (const t of fresh) S().addToInitiative(this.entry(t, 0));
    S().setInitiativeTrackerOpen(true);
    new Notice(`Party: ${fresh.length} added. Type in the players' rolls.`);
  }

  async combat(room, start) {
    const ws = this.app.workspace;
    const store = ws.getLeavesOfType("atlas-vtt")[0]?.view?.store || (await this.open(room, false));
    if (start) { store.getState().startCombat(); store.getState().setInitiativeTrackerOpen(true); }
    else store.getState().resetInitiative();
    new Notice(start ? "Combat started" : "Initiative cleared");
  }

  async spawn(room, s) {
    const store = await this.open(room, false);
    const enc = JSON.parse(await this.app.vault.adapter.read(`${ENC}${s.encounter}.json`));
    const list = enc.tokens.flatMap((t) => Array.from({ length: roll(t.quantity) }, () => t));
    const taken = new Set();
    const mark = (x, y, size) => {
      const gx = Math.round(x / GRID - size / 2), gy = Math.round(y / GRID - size / 2);
      for (let i = 0; i < size; i++) for (let j = 0; j < size; j++) taken.add(`${gx + i},${gy + j}`);
    };
    for (const t of Object.values(store.getState().objects.tokens)) mark(t.x, t.y, Math.max(1, t.size || 1));
    const floor = new Set(room.cells.map((c) => c.join(",")));
    const fits = ([gx, gy], size) => {
      for (let i = 0; i < size; i++) for (let j = 0; j < size; j++) {
        const key = `${gx + i},${gy + j}`;
        if (taken.has(key) || (size > 1 && !floor.has(key))) return false;
      }
      return true;
    };
    const tokens = list.sort((a, b) => (b.size || 1) - (a.size || 1)).map((t, i) => {
      const size = t.size || 1;
      const [gx, gy] = room.cells.find((c) => fits(c, size)) || room.cells[i % room.cells.length];
      const x = gx * GRID + (GRID * size) / 2, y = gy * GRID + (GRID * size) / 2;
      mark(x, y, size);
      const max = CREATURE[kind({ assetId: t.id })]?.[0];
      return { kind: "character", x, y, imagePath: t.imagePath, name: t.name, assetId: t.id, size, showRing: true, isHidden: true,
        statblockPath: t.statblockPath, ...(max ? { resources: { hp: { current: max, max } } } : {}) };
    });
    store.getState().addTokens(tokens);
    new Notice(`${room.name}: ${tokens.length} spawned, hidden (press Show)`);
  }
};
