// GitHub via Sprites connector gateway.
// Docs: https://docs.fly.io/sprites/concepts/connectors
// Gateway: http://sprite.internal/v1/gateway/<provider>/<connection_id>/<path> (Sprites 2)
//          https://api.sprites.dev/v1/gateway/<provider>/<connection_id>/<path> (Sprites 1)
// No Authorization header: the gateway identifies the Sprite and attaches the credential.
// Set GITHUB_CONNECTOR_GATEWAY to the full gateway base from the Fly dashboard,
// e.g. http://sprite.internal/v1/gateway/github/<connection_id>
// Without it we serve clearly-labelled demo data so the UI/demo still works.

export const DEMO_REPOS = [
  { full_name: 'demo/santa-tracker', language: 'JavaScript', stargazers_count: 42, forks_count: 7, open_issues_count: 3, pushed_at: new Date(Date.now() - 2 * 864e5).toISOString() },
  { full_name: 'demo/eggnog-api', language: 'Python', stargazers_count: 0, forks_count: 0, open_issues_count: 27, pushed_at: new Date(Date.now() - 210 * 864e5).toISOString() },
  { full_name: 'demo/reindeer-racing', language: 'Rust', stargazers_count: 128, forks_count: 19, open_issues_count: 5, pushed_at: new Date(Date.now() - 1 * 864e5).toISOString() },
  { full_name: 'demo/tinsel-css', language: 'CSS', stargazers_count: 8, forks_count: 2, open_issues_count: 1, pushed_at: new Date(Date.now() - 90 * 864e5).toISOString(), fork: true },
];

export function gatewayCandidates(env = process.env) {
  if (env.GITHUB_CONNECTOR_GATEWAY) return [env.GITHUB_CONNECTOR_GATEWAY.replace(/\/$/, '')];
  const id = env.SPRITES_GITHUB_CONNECTION_ID;
  if (!id) return [];
  // Sprites 2 gateway first, Sprites 1 gateway as fallback (docs.fly.io/sprites/concepts/connectors).
  return [`http://sprite.internal/v1/gateway/github/${id}`,
          `https://api.sprites.dev/v1/gateway/github/${id}`];
}

export async function fetchRepos({ gateway, env = process.env, fetchFn = fetch } = {}) {
  const bases = gateway !== undefined ? (gateway ? [gateway.replace(/\/$/, '')] : []) : gatewayCandidates(env);
  let lastErr;
  for (const base of bases) {
    try {
      const res = await fetchFn(`${base}/user/repos?per_page=30&sort=pushed`,
        { headers: { accept: 'application/vnd.github+json' } });
      if (!res.ok) throw new Error(`GitHub connector gateway returned ${res.status}`);
      return { source: 'github via Sprites connector', repos: await res.json() };
    } catch (e) { lastErr = e; }
  }
  // Some Sprite setups inject GH_TOKEN for api.github.com instead of a gateway URL.
  if (env.GH_TOKEN) {
    const res = await fetchFn('https://api.github.com/user/repos?per_page=30&sort=pushed',
      { headers: { accept: 'application/vnd.github+json', authorization: `Bearer ${env.GH_TOKEN}` } });
    if (!res.ok) throw new Error(`GitHub API returned ${res.status}`);
    return { source: 'github via Sprites connector (injected GH_TOKEN)', repos: await res.json() };
  }
  if (bases.length) throw lastErr;
  return { source: 'demo (connector not configured yet)', repos: DEMO_REPOS };
}
