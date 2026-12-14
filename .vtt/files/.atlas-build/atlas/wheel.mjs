const [, , x, y, dy, times] = process.argv;
const list = await (await fetch("http://127.0.0.1:9222/json")).json();
const page = list.find(t => t.type === "page");
const ws = new WebSocket(page.webSocketDebuggerUrl); let n = 0; const pend = {};
ws.onmessage = e => { const m = JSON.parse(e.data); if (pend[m.id]) { pend[m.id](m); delete pend[m.id]; } };
await new Promise(r => ws.onopen = r);
const send = (method, params) => new Promise(r => { const id = ++n; pend[id] = r; ws.send(JSON.stringify({ id, method, params })); });
for (let i = 0; i < +times; i++) { await send("Input.dispatchMouseEvent", { type: "mouseWheel", x: +x, y: +y, deltaX: 0, deltaY: +dy }); await new Promise(r => setTimeout(r, 120)); }
ws.close();
