const [, , x, y, out] = process.argv;
const list = await (await fetch("http://127.0.0.1:9222/json")).json();
const ws = new WebSocket(list.find(t => t.type === "page").webSocketDebuggerUrl); let n = 0; const pend = {};
ws.onmessage = e => { const m = JSON.parse(e.data); if (pend[m.id]) { pend[m.id](m); delete pend[m.id]; } };
await new Promise(r => ws.onopen = r);
const send = (method, params) => new Promise(r => { const id = ++n; pend[id] = r; ws.send(JSON.stringify({ id, method, params })); });
const sleep = ms => new Promise(r => setTimeout(r, ms));
await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: +x - 40, y: +y });
await send("Input.dispatchKeyEvent", { type: "rawKeyDown", key: "Control", code: "ControlLeft", windowsVirtualKeyCode: 17, modifiers: 2 });
for (let i = 0; i <= 4; i++) { await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: +x - 40 + i * 10, y: +y, modifiers: 2 }); await sleep(100); }
await sleep(2000);
const r = await send("Page.captureScreenshot", { format: "png" });
(await import("fs")).writeFileSync(out, Buffer.from(r.result.data, "base64"));
await send("Input.dispatchKeyEvent", { type: "keyUp", key: "Control", code: "ControlLeft", windowsVirtualKeyCode: 17 });
ws.close(); console.log("saved");
