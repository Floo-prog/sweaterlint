import { test } from 'node:test';
import assert from 'node:assert/strict';
import { knitRow, buildSweater, giftList, roast, hashSeed } from '../src/agent.js';
import { fetchRepos, gatewayCandidates, DEMO_REPOS } from '../src/github.js';

test('knitRow is deterministic per repo', () => {
  const r = { full_name: 'a/b', language: 'Go' };
  assert.equal(knitRow(r).pattern, knitRow(r).pattern);
  assert.notEqual(hashSeed('a/b'), hashSeed('a/c'));
});
test('buildSweater scores and verdicts', () => {
  const s = buildSweater(DEMO_REPOS);
  assert.equal(s.rows.length, DEMO_REPOS.length);
  assert.ok(s.tackinessScore >= 50 && s.tackinessScore <= 100);
  assert.ok(s.verdict.length > 5);
});
test('giftList ranks neediest first', () => {
  const g = giftList(DEMO_REPOS);
  assert.ok(g[0].need >= g[g.length - 1].need);
  assert.equal(g[0].repo, 'demo/eggnog-api'); // stale + 27 issues
});
test('roast covers zero-star and issue-heavy repos', () => {
  assert.match(roast({ stargazers_count: 0, open_issues_count: 0 }), /Zero stars/);
  assert.match(roast({ open_issues_count: 99 }), /tinsel/);
});
test('fetchRepos falls back to labelled demo data without connector', async () => {
  const { source, repos } = await fetchRepos({ gateway: '' });
  assert.match(source, /demo/); assert.ok(repos.length >= 3);
});
test('fetchRepos calls gateway without Authorization header', async () => {
  let seen;
  const fetchFn = async (url, opts) => { seen = { url, opts }; return { ok: true, json: async () => DEMO_REPOS }; };
  const { source } = await fetchRepos({ gateway: 'http://sprite.internal/v1/gateway/github/conn123', fetchFn });
  assert.match(seen.url, /gateway\/github\/conn123\/user\/repos/);
  assert.equal(seen.opts.headers.authorization, undefined);
  assert.match(source, /Sprites connector/);
});

test('gatewayCandidates builds Sprites 2 then Sprites 1 bases from connection id', () => {
  assert.deepEqual(gatewayCandidates({ SPRITES_GITHUB_CONNECTION_ID: 'abc' }), [
    'http://sprite.internal/v1/gateway/github/abc',
    'https://api.sprites.dev/v1/gateway/github/abc']);
  assert.deepEqual(gatewayCandidates({}), []);
});
test('fetchRepos uses injected GH_TOKEN against api.github.com when no gateway', async () => {
  let seen;
  const fetchFn = async (url, opts) => { seen = { url, opts }; return { ok: true, json: async () => DEMO_REPOS }; };
  const { source } = await fetchRepos({ env: { GH_TOKEN: 'test-token' }, fetchFn });
  assert.match(seen.url, /^https:\/\/api\.github\.com\/user\/repos/);
  assert.equal(seen.opts.headers.authorization, 'Bearer test-token');
  assert.match(source, /Sprites connector/);
});
