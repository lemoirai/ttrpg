// Mortuary cues: buttons in DM notes that drive Atlas VTT scenes.
// Uses Atlas's internal store (tested on 0.22.1); an Atlas update may break it.
const { Plugin, Notice, TFile, ItemView, MarkdownRenderChild, Modal, MarkdownRenderer, parseYaml, setIcon } = require("obsidian");
const PANEL = "mortuary-dm-panel";
const SCENES = "atlas-vtt/collections/Default/scenes/Mortuary/";
const MAPS = [["1-mortuary", "Mortuary"], ["2-ossuary", "Ossuary"], ["3-sewers", "Sewers"]].map(([f, name]) => ({ name, scene: `${SCENES}${f}.atlasmap` }));
const TABLES = "ttrpg-sync/ttrpg-sync/Excluded/Mortuary (17 Dec)/The Mortuary - Roll Tables.md";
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
function button(parent, icon, label, fn, tip) {
  const b = parent.createEl("button");
  b.style.cssText = "display:inline-flex;align-items:center;gap:5px";
  setIcon(b.createSpan(), icon);
  const text = b.createSpan({ text: label });
  if (tip) b.title = tip;
  b.addEventListener("click", async () => {
    try { await fn(); } catch (e) { console.error(e); new Notice(`Mortuary cues: ${e.message}`); }
  });
  b.setLabel = (t) => text.setText(t);
  return b;
}
// every "## Title" followed by a markdown table with a die column
function parseTables(md) {
  return md.split(/^## /m).slice(1).map((part) => {
    const lines = part.split("\n");
    const cells = (l) => l.replace(/^\||\|\s*$/g, "").split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, "|"));
    const rows = lines.filter((l) => l.startsWith("|")).map(cells);
    if (rows.length < 3 || !/^d\d+$/.test(rows[0][0])) return null;
    return { title: lines[0].replace(/\s*\(.*$/, "").trim(), head: rows[0].slice(1), rows: rows.slice(2) };
  }).filter(Boolean);
}
const TOOLKIT = "Vecna's Reach - DM Toolkit";
const CARDS = "atlas-vtt/collections/Default/statblocks/Mortuary/";
const ABILITIES = ["STR", "DEX", "CON", "INT", "WIS", "CHA"];
// "2d8 + 4" -> { total, faces }; a critical rolls the dice twice
function rollDice(expr, crit) {
  const m = expr.replace(/\s+/g, "").match(/^(\d+)d(\d+)([+-]\d+)?$/);
  if (!m) return { total: Number(expr) || 0, faces: [] };
  const faces = Array.from({ length: Number(m[1]) * (crit ? 2 : 1) }, () => die(Number(m[2])));
  return { total: faces.reduce((a, b) => a + b, Number(m[3] || 0)), faces };
}
// what an action's text asks to be rolled
function parseAction(desc) {
  const main = desc.split(/, or (?=\d)/)[0]; // ignore the "half hit points" alternative
  const hit = main.match(/([+-]\d+) to hit/);
  const save = main.match(/DC (\d+) (\w+)(?: saving throw| save)/);
  const damage = [...main.matchAll(/(\d+d\d+(?:\s*[+-]\s*\d+)?)\)?\s*(\w+)?/g)].map((d) => ({ dice: d[1], type: d[2] && d[2] !== "damage" ? d[2] : "" }));
  if (!damage.length) { const flat = main.match(/Hit: (\d+) (\w+) damage/); if (flat) damage.push({ dice: flat[1], type: flat[2] }); }
  return { toHit: hit ? Number(hit[1]) : null, save: save ? `DC ${save[1]} ${save[2]} save` : null, damage };
}
function rollAction(action) {
  const a = parseAction(action.desc), lines = [];
  let crit = false;
  if (a.toHit !== null) {
    const d = die(20);
    crit = d === 20;
    lines.push(`To hit: ${d + a.toHit}  (d20 ${d} ${a.toHit < 0 ? "−" : "+"} ${Math.abs(a.toHit)})${crit ? "  CRITICAL" : d === 1 ? "  natural 1" : ""}`);
  }
  if (a.save) lines.push(a.save);
  for (const x of a.damage) lines.push(`Damage: ${rollDice(x.dice, crit).total} ${x.type}  (${x.dice}${crit ? ", doubled" : ""})`);
  return lines.join("\n");
}
const rollable = (a) => { const x = parseAction(a.desc); return x.toHit !== null || x.damage.length > 0; };

// Atlas keeps zoom only per open tab, in memory; these read and set the live map view
const viewportOf = (leaf) => leaf?.view?._serviceManager?.rendererService?.getViewport?.() || null;
const readView = (vp) => ({ x: Math.round(vp.center.x), y: Math.round(vp.center.y), scale: Math.round(vp.scale.x * 10000) / 10000 });
function setView(vp, view) {
  vp.setZoom(view.scale);
  vp.moveCenter(view.x, view.y);
  for (const e of ["zoomed", "moved"]) vp.emit(e, { viewport: vp, type: "wheel" });
}
const plain = (t) => t.replace(/\*\*|\*|`/g, "").replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, "$1");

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
    // Per map: "start" is the fixed beginning Reset returns to; "saved" is the one slot Save and Load use.
    const read = async (name) => JSON.parse(await this.app.vault.adapter.read(`${this.manifest.dir}/${name}`).catch(() => "{}"));
    this.start = await read("start.json");
    this.saved = await read("saved.json");
    this.views = await read("views.json");
    this.sounds = await read("sounds.json");
    this.seen = new WeakMap();
    this.registerInterval(window.setInterval(() => this.trackViews(), 200));
    this.settings = Object.assign({ hivemind: false, sound: false }, await this.loadData());
    this.history = [];
    this.results = [];
    this.watchers = new Set();
    this.registerView(PANEL, (leaf) => new DmPanel(leaf, this));
    this.addRibbonIcon("swords", "Mortuary DM panel", () => this.showPanel());
    this.addCommand({ id: "open-panel", name: "Open DM panel", callback: () => this.showPanel() });
    this.registerEvent(this.app.workspace.on("layout-change", () => this.mapButtons()));
    this.registerEvent(this.app.workspace.on("active-leaf-change", () => this.mapButtons()));
    this.registerInterval(window.setInterval(() => this.mapButtons(), 1500));
    this.app.workspace.onLayoutReady(() => this.mapButtons());
    this.register(() => document.querySelectorAll(".mortuary-map-button").forEach((b) => b.remove()));
    // "Back to text": remember the note you were last reading, or pressed a button in
    this.origin = null;
    this.registerEvent(this.app.workspace.on("active-leaf-change", (leaf) => {
      if (leaf?.view?.getViewType() !== "markdown" || !leaf.view.file) return;
      this.origin = { leaf, path: leaf.view.file.path, line: null };
      this.changed();
    }));
    this.registerMarkdownPostProcessor((el, ctx) => this.chips(el, ctx));
    this.registerMarkdownCodeBlockProcessor("mortuary", (src, el, ctx) => {
      const keys = ((src.match(/rooms?:\s*(.+)/) || [])[1] || "").split(",").map((k) => k.trim()).filter(Boolean);
      const unknown = keys.filter((k) => !this.rooms[k]);
      if (!keys.length || unknown.length) { el.createEl("p", { text: `Mortuary cues: unknown room "${unknown.join(", ")}"` }); return; }
      this.markOrigin(el, el, ctx);
      const child = new MarkdownRenderChild(el);
      ctx.addChild(child);
      const bar = this.row(el, "Fight");
      this.live(child, this.undoButton(bar));
      this.live(child, this.fightRow(bar, this.rooms[keys[0]]));
      for (const key of keys) this.roomRow(this.row(el, this.rooms[key].name), this.rooms[key]);
    });
  }

  // Pressing anything inside `target` makes this spot in the note the place to come back to.
  markOrigin(target, el, ctx) {
    target.addEventListener("click", () => {
      const leaf = this.app.workspace.getLeavesOfType("markdown").find((l) => l.view.containerEl.contains(target));
      this.origin = { leaf, path: ctx.sourcePath, line: ctx.getSectionInfo(el)?.lineStart ?? null };
      this.changed();
    }, true);
  }

  // Inline `vtt:scene 2`, `vtt:roll Omens` and `vtt:handout A` become buttons.
  chips(el, ctx) {
    for (const code of Array.from(el.querySelectorAll("code"))) {
      if (code.parentElement?.tagName === "PRE") continue;
      const m = code.textContent.match(/^vtt:(scene|roll|handout|sound|trap|dice)\s+(.+)$/);
      if (!m) continue;
      const [, verb, arg] = m, span = createSpan();
      code.replaceWith(span);
      if (verb === "scene" && MAPS[arg - 1]) button(span, "map", `Scene ${arg}`, () => this.open(MAPS[arg - 1], true), `Open the ${MAPS[arg - 1].name} map`);
      else if (verb === "roll") button(span, "dices", `Roll ${arg}`, async () => {
        const r = await this.rollTable(arg);
        new Notice(`${r.title}: ${r.n}\n${r.text}`, 15000);
      });
      else if (verb === "handout") button(span, "scroll-text", `Handout ${arg}`, () => this.handout(arg), "Show the players' text");
      else if (verb === "sound") button(span, "volume-2", `Play ${arg}`, () => this.play(arg), "Play this sound");
      else if (verb === "trap") button(span, "triangle-alert", `Trap: ${arg}`, () => this.springTrap(arg), "DCs, damage roll and sound");
      else if (verb === "dice") button(span, "dices", arg, () => { const r = rollDice(arg); this.note(arg, r.faces.join(" + "), r.total); new Notice(`${arg}: ${r.total}`, 8000); }, "Roll it");
      else span.setText(code.textContent);
      this.markOrigin(span, el, ctx);
    }
  }

  async handout(letter) {
    const file = this.app.metadataCache.getFirstLinkpathDest(TOOLKIT, "");
    if (!file) throw new Error("the DM Toolkit note isn't in this vault");
    const md = await this.app.vault.cachedRead(file);
    const part = md.split(/^(?=\*\*[A-Z] — )/m).find((x) => x.startsWith(`**${letter} — `));
    if (!part) throw new Error(`handout ${letter} not found in the toolkit`);
    const title = part.slice(2, part.indexOf("**", 2));
    // only the quoted lines: anything outside them is for the DM
    const text = part.split("\n").filter((l) => l.startsWith(">")).map((l) => l.replace(/^> ?/, "")).join("\n");
    const modal = new Modal(this.app);
    modal.titleEl.setText(title);
    modal.contentEl.style.cssText = "font-size:1.3em;user-select:text";
    await MarkdownRenderer.render(this.app, text, modal.contentEl, file.path, this);
    modal.open();
  }

  async backToText() {
    const o = this.origin, ws = this.app.workspace;
    if (!o) return;
    const notes = ws.getLeavesOfType("markdown");
    let leaf = notes.includes(o.leaf) && o.leaf.view.file?.path === o.path ? o.leaf : notes.find((l) => l.view.file?.path === o.path);
    if (!leaf) { leaf = ws.getLeaf("tab"); await leaf.openFile(this.app.vault.getAbstractFileByPath(o.path)); }
    ws.revealLeaf(leaf);
    ws.setActiveLeaf(leaf, { focus: true });
    if (o.line === null) return;
    await sleep(150);
    leaf.view.currentMode.applyScroll(o.line);
  }

  // Returns a function that brings the button's label and state up to date.
  backButton(parent) {
    const b = button(parent, "book-open", "Back to text", () => this.backToText());
    const paint = () => {
      b.disabled = !this.origin;
      b.title = this.origin ? this.origin.path.split("/").pop().replace(/\.md$/, "") : "No note opened yet";
    };
    paint();
    return paint;
  }

  row(el, title) {
    const bar = el.createDiv();
    bar.style.cssText = "display:flex;flex-wrap:wrap;gap:4px;align-items:center;margin-bottom:6px";
    if (title) bar.createEl("strong", { text: title }).style.cssText = "min-width:9em";
    return bar;
  }

  // Repaint a note's button for as long as its block exists.
  live(child, paint) {
    this.watchers.add(paint);
    child.register(() => this.watchers.delete(paint));
  }

  changed() { for (const paint of [...this.watchers]) paint(); }

  // Returns a function that brings the button's label up to date.
  undoButton(parent) {
    const b = button(parent, "undo-2", "Undo", () => this.undo());
    b.style.cssText += ";width:17em;max-width:100%;justify-content:flex-start;overflow:hidden";
    b.lastChild.style.cssText = "overflow:hidden;white-space:nowrap;text-overflow:ellipsis;min-width:0";
    const paint = () => {
      const last = this.history[this.history.length - 1];
      b.setLabel(last ? `Undo: ${last.label}` : "Nothing to undo");
      b.disabled = !last;
      b.title = last ? `Undo: ${last.label}` : "";
    };
    paint();
    return paint;
  }

  fightRow(bar, room) {
    button(bar, "user-plus", "Add party", () => this.party(room));
    const label = () => `Hivemind: ${this.settings.hivemind ? "ON" : "off"}`;
    const hive = button(bar, "brain", label(), async () => {
      this.settings.hivemind = !this.settings.hivemind;
      await this.saveData(this.settings);
      this.changed();
      new Notice(this.settings.hivemind ? "Hivemind on: each rat faction added from now shares one roll" : "Hivemind off: rats roll separately");
    }, "On: rats of the same faction share one initiative roll");
    button(bar, "play", "Start combat", () => this.combat(room, "start"));
    button(bar, "square", "End combat", () => this.combat(room, "end"), "Stops the turn order, keeps the list");
    button(bar, "trash-2", "Clear initiative", () => this.combat(room, "clear"), "Empties the list");
    return () => hive.setLabel(label());
  }

  roomRow(bar, room) {
    button(bar, "map", "Open map", () => this.open(room, true));
    button(bar, "eye", "Reveal room", () => this.fog(room, true));
    button(bar, "cloud-fog", "Cover room", () => this.fog(room, false));
    button(bar, "users", "Show creatures", () => this.creatures(room, false));
    button(bar, "eye-off", "Hide creatures", () => this.creatures(room, true));
    button(bar, "swords", "Roll initiative", () => this.initiative(room));
    button(bar, "rat", "Add rat allies", () => this.initiative(room, ALLIES));
    for (const sp of room.spawns) button(bar, "circle-plus", `Spawn ${sp.label}`, () => this.spawn(room, sp), "Arrives hidden");
  }

  mapButtons() {
    for (const leaf of this.app.workspace.getLeavesOfType("atlas-vtt")) {
      const el = leaf.view.containerEl;
      if (el.querySelector(".mortuary-map-button")) continue;
      el.style.position = "relative";
      const bar = el.createDiv({ cls: "mortuary-map-button" });
      bar.style.cssText = "position:absolute;top:8px;right:12px;z-index:50;display:flex;gap:6px";
      const paint = this.backButton(bar);
      this.watchers.add(paint);
      button(bar, "swords", "DM panel", () => this.showPanel(), "Rooms, fights, tables and undo");
    }
  }

  async showPanel() {
    const ws = this.app.workspace;
    let leaf = ws.getLeavesOfType(PANEL)[0];
    if (!leaf) { leaf = ws.getRightLeaf(false); await leaf.setViewState({ type: PANEL, active: true }); }
    ws.revealLeaf(leaf);
  }

  roomKey(room) { return Object.keys(this.rooms).find((k) => this.rooms[k].name === room.name); }

  // Remember how to reverse an action on the scene it happened on.
  record(room, label, revert) {
    this.history.push({ scene: room.scene, label: `${label}`, revert });
    if (this.history.length > 40) this.history.shift();
    this.changed();
  }

  async undo() {
    const last = this.history.pop();
    if (!last) return;
    this.changed();
    try {
      const store = await this.open({ scene: last.scene }, false);
      await last.revert(store);
    } catch (e) { this.history.push(last); this.changed(); throw e; }
    new Notice(`Undone: ${last.label}`);
  }

  async rollTable(title) {
    const table = parseTables(await this.app.vault.adapter.read(TABLES)).find((t) => t.title === title);
    if (!table) throw new Error(`table "${title}" not found`);
    const n = die(table.rows.length), row = table.rows[n - 1];
    const text = row.slice(1).map((c, i) => (table.head.length > 1 ? `${table.head[i]}: ${plain(c)}` : plain(c))).join("\n");
    this.results.unshift({ title, n, text });
    this.results.length = Math.min(this.results.length, 6);
    this.changed();
    return this.results[0];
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
    const before = new Set(Object.keys(store.getState().objects.fog));
    store.getState().addFogOperation({ id: `fog_cue_${Date.now()}`, kind: "fog", timestamp: Date.now(), type: "lasso", isErasing: reveal, points: room.polygon.map((p) => ({ ...p })) });
    const made = Object.keys(store.getState().objects.fog).filter((id) => !before.has(id));
    if (reveal) this.cue(`reveal:${this.roomKey(room)}`);
    this.record(room, `${reveal ? "reveal" : "cover"} ${room.name}`, (st) => {
      // Atlas's removeObjects skips fog patches, so take them out of the list
      const objects = st.getState().objects, left = { ...objects.fog };
      for (const id of made) delete left[id];
      st.setState({ objects: { ...objects, fog: left } });
    });
    new Notice(`${room.name}: ${reveal ? "revealed to players" : "covered"}`);
  }

  inRoom(store, room) {
    return Object.values(store.getState().objects.tokens).filter((t) => inside(t, room.polygon));
  }

  async creatures(room, hide) {
    const store = await this.open(room, false);
    // PCs, Orvan, the sealed specimen and conditional creatures are left alone
    const changes = this.inRoom(store, room)
      .filter((t) => !t.playerCharacter && !["clerk-orvan", "remembering-scout"].includes(kind(t)) && !/sealed|only if/i.test(t.name))
      .filter((t) => !!t.isHidden !== hide);
    if (!changes.length) { new Notice(`${room.name}: nothing to ${hide ? "hide" : "show"}`); return; }
    const ids = changes.map((t) => t.id);
    store.getState().updateTokens(ids.map((id) => ({ id, changes: { isHidden: hide } })));
    if (!hide) { const kinds = new Set(changes.map(kind)); const k = [...kinds].find((x) => this.sounds.triggers?.[`show:${x}`]); if (k) this.cue(`show:${k}`); }
    this.record(room, `${hide ? "hide" : "show"} ${ids.length} in ${room.name}`,
      (st) => st.getState().updateTokens(ids.filter((id) => st.getState().objects.tokens[id]).map((id) => ({ id, changes: { isHidden: !hide } }))));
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
    const shared = {}, rolls = {}, added = [];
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
      added.push(id);
    }
    S().setInitiativeTrackerOpen(true);
    this.record(room, `initiative for ${room.name} (${added.length})`, (st) => added.forEach((id) => st.getState().removeFromInitiative(id)));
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
    const added = fresh.map((t) => S().addToInitiative(this.entry(t, 0)));
    if (added.length) this.record(room, `add party (${added.length})`, (st) => added.forEach((id) => st.getState().removeFromInitiative(id)));
    S().setInitiativeTrackerOpen(true);
    new Notice(`Party: ${fresh.length} added. Type in the players' rolls.`);
  }

  async combat(room, what) {
    const ws = this.app.workspace;
    const store = ws.getLeavesOfType("atlas-vtt")[0]?.view?.store || (await this.open(room, false));
    const was = JSON.parse(JSON.stringify(store.getState().initiative));
    if (what === "start") { this.cue("combat:start"); store.getState().startCombat(); store.getState().setInitiativeTrackerOpen(true); }
    else if (what === "end") store.getState().endCombat();
    else store.getState().resetInitiative();
    this.record({ scene: store.getState().mapPath }, `${what} ${what === "clear" ? "initiative" : "combat"}`,
      (st) => { st.setState({ initiative: was }); st.getState().setInitiativeTrackerOpen(true); });
    new Notice({ start: "Combat started", end: "Combat ended", clear: "Initiative cleared" }[what]);
  }

  note(title, text, n) {
    this.results.unshift({ title, text, n });
    this.results.length = Math.min(this.results.length, 6);
    this.changed();
    return this.results[0];
  }

  // A creature as the card shows it: the bestiary entry with the card's own fields on top.
  async creature(cardName) {
    const file = `${CARDS}${cardName}.md`;
    const md = await this.app.vault.adapter.read(file);
    const own = parseYaml(md.split("```statblock\n")[1].split("\n```")[0]);
    const base = own.creature ? window.FantasyStatblocks?.getCreatureFromBestiary(own.creature) : null;
    return { ...(base || {}), ...own };
  }

  // The card names of everything with a statblock on the open map, hidden or not.
  cardsOnMap(store) {
    const cards = Object.values(store.getState().objects.tokens).map((t) => t.statblockPath).filter(Boolean);
    return [...new Set(cards.map((c) => c.split("/").pop().replace(/\.md$/, "")))].sort();
  }

  async traps() {
    const file = this.app.metadataCache.getFirstLinkpathDest(TOOLKIT, "");
    if (!file) return [];
    const md = await this.app.vault.cachedRead(file);
    const part = md.split(/^## Traps and hazards.*$/m)[1]?.split(/^## /m)[0] || "";
    return part.split("\n").filter((l) => /^\|\s*\*\*/.test(l)).map((l) => {
      const [name, trigger, detect, effect] = l.replace(/^\||\|\s*$/g, "").split("|").map((c) => plain(c.trim()));
      return { name: name.replace(/\s*\(.*$/, ""), where: name, trigger, detect, effect };
    });
  }

  async springTrap(name) {
    const t = (await this.traps()).find((x) => x.name.toLowerCase() === name.toLowerCase());
    if (!t) throw new Error(`trap "${name}" not found in the toolkit`);
    const rolls = [...t.effect.matchAll(/(\d+d\d+)\s*(\w+)?/g)].map((m) => `${m[2] && m[2] !== "damage" ? m[2] : "Roll"}: ${rollDice(m[1]).total}  (${m[1]})`);
    this.cue(`trap:${t.name}`);
    const r = this.note(t.where, [`Trigger: ${t.trigger}`, `Spot / disarm: ${t.detect}`, `Effect: ${t.effect}`, ...rolls].join("\n"));
    new Notice(`${r.title}\n${r.text}`, 20000);
  }

  // ---- Sound, played through the DnDJay soundboard ----
  soundFile(cue) {
    const path = this.sounds.files?.[cue];
    return path && this.app.vault.getAbstractFileByPath(path) ? { name: cue, path } : null;
  }

  async play(cue) {
    const dj = this.app.plugins.plugins.dndjay, ref = this.soundFile(cue);
    if (!dj) { new Notice("Enable the DnDJay Soundboard plugin for sound"); return; }
    if (!ref) { new Notice(`No sound file for "${cue}"`); return; }
    await dj.engine.fireQuick(ref);
  }

  // Plays the cue tied to something that just happened, if sound is on.
  async cue(event) {
    const name = this.settings.sound && this.sounds.triggers?.[event];
    if (name && this.soundFile(name)) await this.play(name);
  }

  // Show the open map's loadout on DnDJay's soundboard, unless another game's loadout is picked.
  loadout(scene) {
    const dj = this.app.plugins.plugins.dndjay;
    const id = "mortuary-" + scene.split("/").pop().replace(/\.atlasmap$/, "");
    const active = dj?.data.activeLoadoutId;
    if (!dj || active === id || !(active === "default" || active.startsWith("mortuary-"))) return;
    if (!dj.data.loadouts.some((l) => l.id === id)) return;
    dj.setActiveLoadout(id);
    dj.refreshViews();
  }

  // The open map's looping background on DnDJay's Ambience channel.
  async ambience(scene) {
    const dj = this.app.plugins.plugins.dndjay;
    if (!dj) return;
    const name = this.settings.sound && this.sounds.maps?.[scene.split("/").pop().replace(/\.atlasmap$/, "")]?.ambience;
    const ref = name && this.soundFile(name);
    if (!ref) { if (this.playing) dj.engine.stopChannel(1); this.playing = null; return; }
    if (this.playing === ref.path && dj.engine.isChannelPlaying(1)) return;
    this.playing = ref.path;
    await dj.engine.loadBed(1, ref, true);
  }

  stopSound() {
    const dj = this.app.plugins.plugins.dndjay;
    if (dj) { for (const c of [0, 1, 2]) dj.engine.stopChannel(c); dj.engine.stopQuick(); }
    this.playing = null;
  }

  async toggleSound() {
    this.settings.sound = !this.settings.sound;
    await this.saveData(this.settings);
    if (!this.settings.sound) this.stopSound();
    else {
      const path = this.app.workspace.getLeavesOfType("atlas-vtt")[0]?.view?.store?.getState().mapPath;
      if (path) await this.ambience(path);
    }
    this.changed();
  }

  // Remember each map's zoom and position, and put it back when that map is opened again.
  async trackViews() {
    let dirty = false;
    for (const leaf of this.app.workspace.getLeavesOfType("atlas-vtt")) {
      const s = leaf.view?.store?.getState(), vp = viewportOf(leaf);
      // a hidden tab has no size, so what it reports isn't a view the DM chose
      if (!s?.mapPath || !s.mapLoaded || s.mapLoading || !vp || !leaf.view.containerEl.offsetParent) continue;
      let seen = this.seen.get(leaf);
      if (seen?.path !== s.mapPath) { this.seen.set(leaf, (seen = { path: s.mapPath, ticks: 0, sample: null })); this.loadout(s.mapPath); this.ambience(s.mapPath).catch(console.error); }
      seen.ticks++;
      // apply at once, and again shortly after in case Atlas placed the map later
      if (this.views[s.mapPath] && (seen.ticks === 1 || seen.ticks === 4)) { setView(vp, this.views[s.mapPath]); continue; }
      if (seen.ticks < 7) continue;
      // store the previous reading: it was taken while this map was certainly the one on screen
      if (seen.sample && JSON.stringify(seen.sample) !== JSON.stringify(this.views[s.mapPath])) { this.views[s.mapPath] = seen.sample; dirty = true; }
      seen.sample = readView(vp);
    }
    if (dirty) await this.app.vault.adapter.write(`${this.manifest.dir}/views.json`, JSON.stringify(this.views));
  }

  leafOf(store) {
    return this.app.workspace.getLeavesOfType("atlas-vtt").find((l) => l.view.store === store);
  }

  // Creatures (with HP and position), fog, initiative and view of the open map.
  snapshot(store) {
    const s = store.getState();
    const vp = viewportOf(this.leafOf(store));
    return JSON.parse(JSON.stringify({ tokens: s.objects.tokens, fog: s.objects.fog, initiative: s.initiative, ...(vp ? { view: readView(vp) } : {}) }));
  }

  apply(store, snap) {
    const objects = store.getState().objects;
    const initiative = snap.initiative || { entries: [], round: 0, isActive: false };
    store.setState({ objects: { ...objects, tokens: JSON.parse(JSON.stringify(snap.tokens)), fog: JSON.parse(JSON.stringify(snap.fog)) },
      initiative: JSON.parse(JSON.stringify(initiative)) });
    const vp = viewportOf(this.leafOf(store));
    if (snap.view && vp) setView(vp, snap.view);
  }

  confirm(title, text, action, fn) {
    const modal = new Modal(this.app);
    modal.titleEl.setText(title);
    modal.contentEl.createEl("p", { text });
    const bar = modal.contentEl.createDiv();
    bar.style.cssText = "display:flex;gap:8px;justify-content:flex-end";
    button(bar, "check", action, async () => { modal.close(); await fn(); }).addClass("mod-warning");
    button(bar, "x", "Cancel", () => modal.close());
    modal.open();
  }

  async saveScene(map) {
    const write = async () => {
      const store = await this.open(map, false);
      this.saved[map.scene] = { ...this.snapshot(store), at: new Date().toLocaleString([], { dateStyle: "medium", timeStyle: "short" }) };
      await this.app.vault.adapter.write(`${this.manifest.dir}/saved.json`, JSON.stringify(this.saved));
      this.changed();
      new Notice(`${map.name}: saved`);
    };
    const old = this.saved[map.scene];
    if (!old) return write();
    this.confirm(`Save over the ${map.name} map?`, `It replaces the save from ${old.at}.`, "Save", write);
  }

  // Load and Reset both put a snapshot on the map, and can be undone.
  restore(map, snap, verb, text) {
    this.confirm(`${verb} the ${map.name} map?`, `${text} Undo can bring the current state back.`, verb, async () => {
      const store = await this.open(map, false);
      const before = this.snapshot(store);
      this.apply(store, snap);
      this.record(map, `${verb.toLowerCase()} ${map.name}`, (st) => this.apply(st, before));
      new Notice(`${map.name}: ${verb === "Load" ? "loaded" : "reset"}`);
    });
  }

  loadScene(map) {
    const snap = this.saved[map.scene];
    if (!snap) { new Notice(`${map.name}: nothing saved yet`); return; }
    this.restore(map, snap, "Load", `Creatures, hit points, fog, initiative and zoom go back to how they were on ${snap.at}.`);
  }

  resetScene(map) {
    const snap = this.start[map.scene];
    if (!snap) { new Notice(`${map.name}: no starting state`); return; }
    this.restore(map, snap, "Reset", "Creatures, hit points, fog and initiative go back to the beginning, and spawned creatures are removed. Your save is kept.");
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
    const before = new Set(Object.keys(store.getState().objects.tokens));
    store.getState().addTokens(tokens);
    const made = Object.keys(store.getState().objects.tokens).filter((id) => !before.has(id));
    this.cue(`spawn:${s.encounter}`);
    this.record(room, `spawn ${s.label} in ${room.name}`, (st) => {
      st.getState().initiative.entries.filter((e) => made.includes(e.tokenId)).forEach((e) => st.getState().removeFromInitiative(e.id));
      st.getState().removeObjects(made);
    });
    new Notice(`${room.name}: ${tokens.length} spawned, hidden (press Show)`);
  }
};

class DmPanel extends ItemView {
  constructor(leaf, plugin) { super(leaf); this.plugin = plugin; this.roomKey = null; this.scene = null; }
  getViewType() { return PANEL; }
  getDisplayText() { return "DM panel"; }
  getIcon() { return "swords"; }

  async onOpen() {
    this.tables = parseTables(await this.app.vault.adapter.read(TABLES).catch(() => ""));
    this.paint = () => this.load();
    this.trapList = await this.plugin.traps().catch(() => []);
    this.plugin.watchers.add(this.paint);
    this.registerInterval(window.setInterval(() => { if (this.currentScene() !== this.loaded) this.load(); }, 1000));
    await this.load();
  }
  async onClose() { this.plugin.watchers.delete(this.paint); }

  // Which creatures are on the open map, and the chosen one's numbers.
  async load() {
    this.loaded = this.currentScene();
    const store = this.app.workspace.getLeavesOfType("atlas-vtt")[0]?.view?.store;
    this.cards = store && this.loaded ? this.plugin.cardsOnMap(store) : [];
    if (!this.cards.includes(this.card)) this.card = this.cards[0];
    this.stat = this.card ? await this.plugin.creature(this.card).catch(() => null) : null;
    this.render();
  }

  currentScene() {
    return this.app.workspace.getLeavesOfType("atlas-vtt")[0]?.view?.store?.getState().mapPath || null;
  }

  render() {
    const p = this.plugin, el = this.contentEl, top = el.scrollTop;
    el.empty();
    this.scene = this.currentScene();
    const head = (t) => el.createEl("h6", { text: t }).style.cssText = "margin:14px 0 6px";
    const stack = () => { const d = el.createDiv(); d.style.cssText = "display:flex;flex-wrap:wrap;gap:4px"; return d; };

    const top2 = stack();
    top2.style.flexWrap = "nowrap";
    p.backButton(top2);
    p.undoButton(top2);
    top2.lastChild.style.cssText += ";width:auto;flex:1;min-width:0";
    const out = el.createDiv();
    out.style.cssText = "height:11em;overflow-y:auto;margin-top:8px;padding:6px 8px;border:1px solid var(--background-modifier-border);border-radius:6px";
    if (!p.results.length) out.createDiv({ text: "Rolls appear here" }).style.color = "var(--text-faint)";

    head("Map");
    const maps = stack();
    for (const m of MAPS) {
      const b = button(maps, "map", m.name, async () => { await p.open(m, true); this.render(); });
      if (m.scene === this.scene) b.addClass("mod-cta");
    }
    const here = MAPS.find((m) => m.scene === this.scene);
    if (here) {
      const bar = stack();
      bar.style.marginTop = "6px";
      const saved = p.saved[here.scene];
      button(bar, "save", "Save", () => p.saveScene(here), `Save the ${here.name} map as it is now`);
      button(bar, "folder-open", "Load", () => p.loadScene(here), saved ? `Back to the save from ${saved.at}` : "Nothing saved yet").disabled = !saved;
      button(bar, "rotate-ccw", "Reset", () => p.resetScene(here), `Back to the beginning of the ${here.name} map`);
      el.createDiv({ text: saved ? `Saved ${saved.at}` : "Not saved yet" }).style.cssText = "font-size:var(--font-ui-smaller);color:var(--text-muted);margin-top:4px";
    }

    let keys = Object.keys(p.rooms).filter((k) => p.rooms[k].scene === this.scene);
    if (!keys.length) keys = Object.keys(p.rooms);
    if (!keys.includes(this.roomKey)) this.roomKey = keys[0];
    head(`Room on this map (${keys.length})`);
    const pick = el.createEl("select", { cls: "dropdown" });
    pick.style.cssText = "width:100%;margin-bottom:6px";
    for (const k of keys) pick.createEl("option", { text: p.rooms[k].name, value: k });
    pick.value = this.roomKey;
    pick.addEventListener("change", () => { this.roomKey = pick.value; this.render(); });
    const room = p.rooms[this.roomKey];
    p.roomRow(stack(), room);

    head("Fight");
    p.fightRow(stack(), room);

    head("Sound");
    const snd = stack();
    button(snd, p.settings.sound ? "volume-2" : "volume-x", `Sound: ${p.settings.sound ? "ON" : "off"}`, () => p.toggleSound(), "On: each map has its background and actions play their effects");
    button(snd, "square", "Stop all", () => p.stopSound());
    const cues = here ? p.sounds.maps?.[here.scene.split("/").pop().replace(/\.atlasmap$/, "")]?.effects || [] : [];
    for (const c of cues) if (p.soundFile(c)) button(snd, "music", c, () => p.play(c));

    if (this.cards?.length) {
      head("Attacks and saves");
      const pickC = el.createEl("select", { cls: "dropdown" });
      pickC.style.cssText = "width:100%;margin-bottom:6px";
      for (const c of this.cards) pickC.createEl("option", { text: c, value: c });
      if (!this.cards.includes(this.card)) this.card = this.cards[0];
      pickC.value = this.card;
      pickC.addEventListener("change", async () => { this.card = pickC.value; await this.load(); });
      const c = this.stat;
      if (c) {
        el.createDiv({ text: `AC ${c.ac}  ·  HP ${c.hp}` }).style.cssText = "margin-bottom:4px;color:var(--text-muted)";
        const acts = stack();
        for (const a of (c.actions || []).filter(rollable)) button(acts, "swords", a.name.replace(/\s*\(.*$/, ""), () => p.note(`${this.card}: ${a.name}`, rollAction(a)), a.desc);
        const saves = stack();
        saves.style.marginTop = "4px";
        ABILITIES.forEach((ab, i) => {
          const mod = Math.floor(((c.stats?.[i] ?? 10) - 10) / 2);
          button(saves, "shield", `${ab} ${mod < 0 ? "−" : "+"}${Math.abs(mod)}`, () => { const d = die(20); p.note(`${this.card}: ${ab} save`, `d20 ${d} ${mod < 0 ? "−" : "+"} ${Math.abs(mod)}`, d + mod); });
        });
        if ((c.traits || []).some((t) => t.name === "Undead Fortitude")) {
          const mod = Math.floor(((c.stats?.[2] ?? 10) - 10) / 2);
          button(stack(), "heart-pulse", "Undead Fortitude", () => { const d = die(20), total = d + mod; p.note(`${this.card}: Undead Fortitude`, total - 5 >= 1 ? `Rolled ${total}: stays up at 1 HP if the damage was ${total - 5} or less (not radiant or a critical)` : `Rolled ${total}: it drops`); });
        }
      }
    }

    if (this.trapList?.length) {
      head("Traps and hazards");
      const tr = stack();
      for (const t of this.trapList) button(tr, "triangle-alert", t.name, () => p.springTrap(t.name), t.where);
    }

    head("Roll tables");
    const tables = stack();
    for (const t of this.tables) button(tables, "dices", t.title, () => p.rollTable(t.title));
    for (const [i, r] of p.results.entries()) {
      const card = out.createDiv();
      card.style.cssText = `${i ? "margin-top:8px;border-top:1px solid var(--background-modifier-border);padding-top:6px;" : ""}white-space:pre-wrap;user-select:text;opacity:${i ? 0.6 : 1}`;
      card.createEl("strong", { text: r.n === undefined ? r.title : `${r.title}: ${r.n}` });
      card.createDiv({ text: r.text });
    }
    el.scrollTop = top;
  }
}
