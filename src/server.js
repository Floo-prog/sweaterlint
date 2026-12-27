import http from 'node:http';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { buildSweater, giftList } from './agent.js';
import { fetchRepos } from './github.js';

const PORT = process.env.PORT || 8080;
const MEMORY = process.env.SWEATER_MEMORY || new URL('../data/memory.json', import.meta.url).pathname;

// Persistent agent memory on the Sprite's disk: survives sleep/restart.
async function remember(entry) {
  let mem = [];
  try { mem = JSON.parse(await readFile(MEMORY, 'utf8')); } catch {}
  mem.push(entry); mem = mem.slice(-50);
  await mkdir(new URL('.', `file://${MEMORY}`).pathname, { recursive: true }).catch(() => {});
  await writeFile(MEMORY, JSON.stringify(mem, null, 2));
  return mem;
}

const page = (sweater, gifts, source) => `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>🧶 SweaterLint</title>
<style>body{font-family:ui-monospace,monospace;background:repeating-linear-gradient(45deg,#7b241c 0 40px,#145a32 40px 80px);color:#fff;margin:0;padding:24px}
.card{background:#1b1b2f;border:6px dashed #f1c40f;border-radius:16px;padding:20px;max-width:860px;margin:auto}
h1{font-size:2.2rem;margin:.2em 0}.row{white-space:pre;overflow-x:auto;padding:6px;border-radius:8px;margin:6px 0}
small{opacity:.85}a{color:#f9e79f}</style></head><body><div class="card">
<h1>🧶 SweaterLint</h1><p>Your personal agent on a Fly.io Sprite knitted your GitHub into this gloriously ugly sweater.</p>
<p><b>Tackiness score: ${sweater.tackinessScore}/100</b> — ${sweater.verdict}</p>
${sweater.rows.map(r => `<div class="row" style="background:${r.color}">${r.pattern} ${r.repo} <small>(${r.language}) — ${r.roast}</small></div>`).join('')}
<h2>🎁 Gift list (repos needing love)</h2><ul>${gifts.map(g => `<li><b>${g.repo}</b> need ${g.need}/100 → ${g.gift}</li>`).join('')}</ul>
<p><small>Data source: ${source}. Built for Fly.io Hack-mas 2026. <a href="/api/sweater">JSON API</a></small></p>
</div></body></html>`;

export const server = http.createServer(async (req, res) => {
  try {
    if (req.url === '/healthz') { res.writeHead(200); return res.end('ok'); }
    const { source, repos } = await fetchRepos();
    const sweater = buildSweater(repos), gifts = giftList(repos);
    if (req.url === '/api/sweater') {
      await remember({ at: sweater.knittedAt, score: sweater.tackinessScore, source });
      res.writeHead(200, { 'content-type': 'application/json' });
      return res.end(JSON.stringify({ agent: 'SweaterLint', source, sweater, gifts }, null, 2));
    }
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    res.end(page(sweater, gifts, source));
  } catch (e) { res.writeHead(502, { 'content-type': 'text/plain' }); res.end(`SweaterLint dropped a stitch: ${e.message}`); }
});
if (import.meta.url === `file://${process.argv[1]}`) server.listen(PORT, () => console.log(`SweaterLint on :${PORT}`));
