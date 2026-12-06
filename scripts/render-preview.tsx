/**
 * Fast template iteration harness — renders templates straight to PDF
 * (no Next.js build) and screenshots every page through pdfjs in Chromium.
 *
 * Usage: npx tsx scripts/render-preview.tsx --templates=a,b [--locale en|hi] [--cover] [--heavy]
 * Output: render-preview/out/<template>-<locale>.png
 */
import { createServer } from "http";
import { readFileSync, existsSync, mkdirSync, writeFileSync, readdirSync, statSync } from "fs";
import { resolve, join } from "path";
import { homedir } from "os";
import { renderToBuffer } from "@react-pdf/renderer";
import { chromium } from "playwright-core";
import { registerFonts } from "../src/pdf/fonts";
import { buildBiodataDocument } from "../src/pdf/document";
import { sampleBiodata } from "../src/lib/biodata";
import path from "path";

async function main() {
  const argT = process.argv.find((a) => a.startsWith("--templates="));
  const argL = process.argv.find((a) => a.startsWith("--locale="));
  const ids = (argT?.split("=")[1] ?? "imperial,sindoor,firuza").split(",");
  const locale = (argL?.split("=")[1] ?? "en") as "en" | "hi";
  const cover = process.argv.includes("--cover");
  const heavy = process.argv.includes("--heavy");
  const devfont = process.argv.includes("--devfont");
  const texArg = process.argv.find((a) => a.startsWith("--tex="));
  const tex = texArg ? texArg.split("=")[1] : undefined;

  const OUT = resolve("render-preview/out");
  mkdirSync(OUT, { recursive: true });
  registerFonts(path.resolve("public/fonts"));

  const pdfs: Record<string, Buffer> = {};
  for (const id of ids) {
    const data = {
      ...sampleBiodata,
      template: id as never,
      outputLocale: locale,
      coverPage: cover ? true : sampleBiodata.coverPage,
      photo: undefined,
      fontPair: devfont ? "devanagari" : sampleBiodata.fontPair,
      bgTexture: (tex ?? sampleBiodata.bgTexture) as never,
    };
    if (heavy) {
      data.aboutMe = sampleBiodata.aboutMe.repeat(3);
      data.familyAbout = sampleBiodata.familyAbout.repeat(3);
      data.expectations = sampleBiodata.expectations.repeat(3);
      data.familyExpectations = sampleBiodata.familyExpectations.repeat(3);
    }
    const buf = await renderToBuffer(buildBiodataDocument(data));
    writeFileSync(join(OUT, `${id}-${locale}.pdf`), buf);
    pdfs[`${id}-${locale}`] = buf;
    console.log(`rendered ${id}-${locale}.pdf (${buf.length} bytes)`);
  }

  const viewer = `<!doctype html><html><head><meta charset="utf-8"><style>
body{margin:0;background:#444;display:flex;flex-direction:column;align-items:center;gap:18px;padding:18px}
canvas{display:block;box-shadow:0 2px 14px #0009}
</style></head><body><script type="module">
import * as pdfjs from '/pdfjs/pdf.mjs';
pdfjs.GlobalWorkerOptions.workerSrc = '/pdfjs/pdf.worker.min.mjs';
const name = location.pathname.split('/')[2];
const scale = 2.0;
const doc = await pdfjs.getDocument({url:'/pdf/'+name+'.pdf'}).promise;
for (let n = 1; n <= doc.numPages; n++) {
  const page = await doc.getPage(n);
  const vp = page.getViewport({scale});
  const c = document.createElement('canvas');
  c.width = vp.width; c.height = vp.height;
  await page.render({canvasContext: c.getContext('2d'), viewport: vp}).promise;
  document.body.appendChild(c);
}
window.__done = true;
<\/script></body></html>`;

  const server = createServer((req, res) => {
    const p = decodeURIComponent((req.url ?? "").split("?")[0]);
    if (p.startsWith("/view/")) { res.writeHead(200, { "Content-Type": "text/html" }); res.end(viewer); return; }
    if (p.startsWith("/pdf/")) {
      const f = join(OUT, p.slice(5));
      if (existsSync(f)) { res.writeHead(200, { "Content-Type": "application/pdf" }); res.end(readFileSync(f)); return; }
    }
    if (p.startsWith("/pdfjs/")) {
      const f = resolve("node_modules/pdfjs-dist/legacy/build", "." + p.slice(6));
      if (existsSync(f) && statSync(f).isFile()) {
        res.writeHead(200, { "Content-Type": "text/javascript" });
        res.end(readFileSync(f));
        return;
      }
    }
    res.writeHead(404); res.end("nf");
  });
  await new Promise<void>((r) => server.listen(0, () => r()));
  const port = (server.address() as { port: number }).port;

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
  for (const name of Object.keys(pdfs)) {
    const page = await browser.newPage({ viewport: { width: 1300, height: 1000 } });
    page.on("pageerror", (e) => console.log("PAGEERR:", String(e).slice(0, 200)));
    await page.goto(`http://localhost:${port}/view/${name}`, { waitUntil: "networkidle" });
    await page.waitForFunction("window.__done === true", undefined, { timeout: 20000 });
    await page.screenshot({ path: join(OUT, `${name}.png`), fullPage: true });
    console.log(`shot ${name}.png`);
    await page.close();
  }
  await browser.close();
  server.close();
  console.log(`done → ${OUT}/`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
