/** Screenshot any PDF in render-preview/out via pdfjs — usage: node scripts/shot-pdf.mjs <name-without-ext> */
import { createServer } from "http";
import { readFileSync, existsSync, readdirSync, statSync } from "fs";
import { resolve, join } from "path";
import { homedir } from "os";
import { chromium } from "playwright-core";

const name = process.argv[2];
const OUT = resolve("render-preview/out");
const viewer = `<!doctype html><html><head><meta charset="utf-8"><style>
body{margin:0;background:#444;display:flex;flex-direction:column;align-items:center;gap:18px;padding:18px}
canvas{display:block}
</style></head><body><script type="module">
import * as pdfjs from '/pdfjs/pdf.mjs';
pdfjs.GlobalWorkerOptions.workerSrc = '/pdfjs/pdf.worker.min.mjs';
const doc = await pdfjs.getDocument({url:'/pdf/'+location.pathname.split('/')[2]+'.pdf'}).promise;
for (let n = 1; n <= doc.numPages; n++) {
  const page = await doc.getPage(n);
  const vp = page.getViewport({scale: 2.0});
  const c = document.createElement('canvas');
  c.width = vp.width; c.height = vp.height;
  await page.render({canvasContext: c.getContext('2d'), viewport: vp}).promise;
  document.body.appendChild(c);
}
window.__done = true;
</script></body></html>`;
const server = createServer((req, res) => {
  const p = decodeURIComponent((req.url ?? "").split("?")[0]);
  if (p.startsWith("/view/")) { res.writeHead(200, { "Content-Type": "text/html" }); res.end(viewer); return; }
  if (p.startsWith("/pdf/")) {
    const f = join(OUT, p.slice(5));
    if (existsSync(f)) { res.writeHead(200, { "Content-Type": "application/pdf" }); res.end(readFileSync(f)); return; }
  }
  if (p.startsWith("/pdfjs/")) {
    const f = resolve("node_modules/pdfjs-dist/legacy/build", "." + p.slice(6));
    if (existsSync(f) && statSync(f).isFile()) { res.writeHead(200, { "Content-Type": "text/javascript" }); res.end(readFileSync(f)); return; }
  }
  res.writeHead(404); res.end("nf");
});
await new Promise((r) => server.listen(0, r));
const port = server.address().port;
function findChromium() {
  const root = `${homedir()}/Library/Caches/ms-playwright`;
  for (const dir of readdirSync(root).filter((d) => d.startsWith("chromium-")).sort().reverse()) {
    for (const c of [
      join(root, dir, "chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing"),
      join(root, dir, "chrome-mac/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing"),
    ]) if (existsSync(c)) return c;
  }
  throw new Error("no chromium");
}
const browser = await chromium.launch({ executablePath: findChromium() });
const page = await browser.newPage({ viewport: { width: 1300, height: 1000 } });
page.on("pageerror", (e) => console.log("PAGEERR:", String(e).slice(0, 200)));
page.on("console", (m) => console.log("console:", m.text().slice(0, 160)));
await page.goto(`http://localhost:${port}/view/${name}`, { waitUntil: "networkidle" });
await page.waitForFunction("window.__done === true", undefined, { timeout: 20000 });
await page.screenshot({ path: join(OUT, `${name}.png`), fullPage: true });
console.log(`shot ${name}.png`);
await browser.close();
server.close();
