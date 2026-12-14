const [, , x0, y0, x1, y1] = process.argv.map(Number);
const list = await (await fetch("http://127.0.0.1:9222/json")).json();
const ws = new WebSocket(list.find(t => t.type === "page").webSocketDebuggerUrl); let n = 0; const pend = {};
ws.onmessage = e => { const m = JSON.parse(e.data); if (pend[m.id]) { pend[m.id](m); delete pend[m.id]; } };
await new Promise(r => ws.onopen = r);
const send = (method, params) => new Promise(r => { const id = ++n; pend[id] = r; ws.send(JSON.stringify({ id, method, params })); });
const sleep = ms => new Promise(r => setTimeout(r, ms));
await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: x0, y: y0 });
await send("Input.dispatchMouseEvent", { type: "mousePressed", x: x0, y: y0, button: "left", buttons: 1, clickCount: 1 });
for (let i = 1; i <= 12; i++) { await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: x0 + (x1 - x0) * i / 12, y: y0 + (y1 - y0) * i / 12, button: "left", buttons: 1 }); await sleep(40); }
await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: x1, y: y1, button: "left", buttons: 0, clickCount: 1 });
ws.close();
