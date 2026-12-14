// Drive Obsidian over the Chrome DevTools Protocol: node cdp.mjs eval "<js>" | shot <out.png>
const [, , cmd, arg] = process.argv;
const list = await (await fetch("http://127.0.0.1:9222/json")).json();
const page = list.find(t => t.type === "page" && /obsidian\.md\/index\.html/.test(t.url)) || list.find(t => t.type === "page");
const ws = new WebSocket(page.webSocketDebuggerUrl);
let n = 0; const pend = {};
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && pend[m.id]) { pend[m.id](m); delete pend[m.id]; } };
await new Promise(r => ws.onopen = r);
const send = (method, params = {}) => new Promise(r => { const id = ++n; pend[id] = r; ws.send(JSON.stringify({ id, method, params })); });
if (cmd === "eval") {
  const r = await send("Runtime.evaluate", { expression: `(async()=>{${arg}})()`, awaitPromise: true, returnByValue: true });
  console.log(JSON.stringify(r.result?.result?.value ?? r.result?.exceptionDetails ?? r, null, 1));
} else if (cmd === "shot") {
  const clip = process.argv[4] ? JSON.parse(process.argv[4]) : undefined; const r = await send("Page.captureScreenshot", { format: "png", ...(clip ? { clip } : {}) });
  (await import("fs")).writeFileSync(arg, Buffer.from(r.result.data, "base64")); console.log("saved", arg);
}
ws.close();
