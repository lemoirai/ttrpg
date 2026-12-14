const [, , x, y, count = "1", mods = "0"] = process.argv;
const list = await (await fetch("http://127.0.0.1:9222/json")).json();
const ws = new WebSocket(list.find(t => t.type === "page").webSocketDebuggerUrl); let n = 0; const pend = {};
ws.onmessage = e => { const m = JSON.parse(e.data); if (pend[m.id]) { pend[m.id](m); delete pend[m.id]; } };
await new Promise(r => ws.onopen = r);
const send = (method, params) => new Promise(r => { const id = ++n; pend[id] = r; ws.send(JSON.stringify({ id, method, params })); });
await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: +x, y: +y, modifiers: +mods });
for (let c = 1; c <= +count; c++) {
  await send("Input.dispatchMouseEvent", { type: "mousePressed", x: +x, y: +y, button: "left", clickCount: c, modifiers: +mods });
  await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: +x, y: +y, button: "left", clickCount: c, modifiers: +mods });
}
ws.close();
