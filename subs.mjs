// Export the burned-in subtitles as cues JSON (same window.SUBS the page draws): node subs.mjs [part] → out/subs_part<part>.json
// Run with LIB set: LIB=~/lemo-opuscar node subs.mjs 1   (then: python $LIB/core/render/srt.py out/subs_part1.json subtitles_hi-latn.srt)
import fs from 'fs'; import path from 'path'; import { fileURLToPath, pathToFileURL } from 'url';
const LIB = process.env.LIB || path.join(process.env.HOME || process.env.USERPROFILE, 'lemo-opuscar');
const { openDemo, closeServer } = await import(pathToFileURL(path.join(LIB, 'core/render/page.mjs')).href);
const dir = path.dirname(fileURLToPath(import.meta.url)), part = process.argv[2] || '1';
const { browser, page } = await openDemo(dir, { q: 'part=' + part, gl: false });
const subs = await page.evaluate(() => window.SUBS);
fs.mkdirSync(path.join(dir, 'out'), { recursive: true });
const out = path.join(dir, 'out', `subs_part${part}.json`);
fs.writeFileSync(out, JSON.stringify(subs.map(s => ({ t0: s.t0, t1: s.t1, text: `${s.who}: ${s.text}` })), null, 1));
console.log('subs', subs.length, '→', out); await browser.close(); closeServer();
