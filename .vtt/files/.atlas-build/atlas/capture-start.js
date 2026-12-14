// Re-capture what "Reset" returns to. Run right after rebuilding the scenes, while they are clean:
//   node atlas/cdp.mjs eval "$(cat atlas/capture-start.js)"
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const p = app.plugins.plugins["mortuary-cues"], out = {};
for (const n of ["3-sewers", "2-ossuary", "1-mortuary"]) {
  const scene = `atlas-vtt/collections/Default/scenes/Mortuary/${n}.atlasmap`;
  const store = await p.open({ scene }, true);
  await sleep(2000);
  const { tokens, fog } = p.snapshot(store);
  out[scene] = { tokens, fog };
}
p.start = out;
await app.vault.adapter.write(`${p.manifest.dir}/start.json`, JSON.stringify(out));
return Object.keys(out).length;
