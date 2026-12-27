// SweaterLint agent core — pure, testable, zero dependencies.
// The agent lives on a Fly.io Sprite (persistent disk = its memory file)
// and reads GitHub through a Sprites connector, so no token ever lands here.

const MOTIFS = ['🎄','🦌','⛄','🎁','🔔','🧦','🍬','⭐','🕯️','🦃'];
const PALETTE = ['#c0392b','#1e8449','#f1c40f','#7d3c98','#e67e22','#16a085','#d35400','#2e4053'];

// Deterministic hash so the same repo always knits the same sweater row.
export function hashSeed(str) {
  let h = 2166136261;
  for (const ch of String(str)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function rng(seed) { let s = seed || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; }; }

// One sweater row per repo: width = stars+forks activity, motif from language.
export function knitRow(repo, width = 24) {
  const rand = rng(hashSeed(repo.full_name || repo.name));
  const cells = [];
  for (let i = 0; i < width; i++) {
    const r = rand();
    cells.push(r < 0.18 ? MOTIFS[Math.floor(rand() * MOTIFS.length)] : (r < 0.5 ? '▓' : '░'));
  }
  return {
    repo: repo.full_name || repo.name,
    language: repo.language || 'Unknown',
    color: PALETTE[hashSeed(repo.language || repo.name) % PALETTE.length],
    pattern: cells.join(''),
    tackiness: Math.round(50 + rand() * 50),
  };
}

export function roast(repo) {
  const ageDays = repo.pushed_at ? Math.floor((Date.now() - Date.parse(repo.pushed_at)) / 864e5) : null;
  if (repo.open_issues_count > 20) return `${repo.open_issues_count} open issues — that's not a backlog, that's tinsel.`;
  if (ageDays !== null && ageDays > 180) return `No push in ${ageDays} days. This sweater is vintage now.`;
  if ((repo.stargazers_count || 0) === 0) return `Zero stars. Knitted with love, worn by nobody. Yet.`;
  if (repo.fork) return `A fork! Grandma's recipe, reheated.`;
  return `Fresh stitches, ${repo.stargazers_count || 0} star(s) of approval.`;
}

export function buildSweater(repos) {
  const rows = repos.slice(0, 12).map(r => ({ ...knitRow(r), roast: roast(r) }));
  const avg = rows.length ? Math.round(rows.reduce((a, r) => a + r.tackiness, 0) / rows.length) : 0;
  const verdict = avg >= 85 ? '🏆 Ugliest Sweater material. Judges, take note.'
    : avg >= 70 ? 'Gloriously tacky. Auntie approved.'
    : avg >= 55 ? 'Festive, with commitment issues.'
    : 'Suspiciously tasteful. Add more reindeer.';
  return { rows, tackinessScore: avg, verdict, knittedAt: new Date().toISOString() };
}

// Gift list: repos needing love first (stale / many issues), agent-style advice.
export function giftList(repos) {
  return repos.map(r => {
    const stale = r.pushed_at ? (Date.now() - Date.parse(r.pushed_at)) / 864e5 : 999;
    const need = Math.min(100, Math.round((r.open_issues_count || 0) * 2 + Math.min(stale, 365) / 4));
    return { repo: r.full_name || r.name, need,
      gift: need > 70 ? 'A maintainer weekend + issue triage' : need > 40 ? 'A README refresh & one good-first-issue' : 'A star and a kind word' };
  }).sort((a, b) => b.need - a.need).slice(0, 5);
}
