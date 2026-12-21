import { toRawUrl } from './parser';

/** Where to fetch the mod source from, plus a note to show when the link was ambiguous. */
export interface ResolvedUrl {
  raw: string;
  note?: string;
}

interface PrFile {
  filename: string;
  status: string;
  raw_url: string;
}

interface PrInfo {
  head: { sha: string; repo: { full_name: string } | null };
}

const WINDHAWK_RE = /^https?:\/\/(?:www\.)?windhawk\.net\/mods\/([\w.-]+)\/?(?:[?#]|$)/;
const PR_RE = /^https?:\/\/(?:www\.)?github\.com\/([^/]+)\/([^/]+)\/pull\/(\d+)(?:[/?#]|$)/;

async function api<T>(path: string): Promise<T> {
  const res = await fetch('https://api.github.com' + path, { headers: { Accept: 'application/vnd.github+json' } });
  if (res.status === 403 || res.status === 429) {
    throw new Error('GitHub API rate limit reached, try again later or paste a file link instead.');
  }
  if (!res.ok) throw new Error('GitHub API: HTTP ' + res.status + ' ' + res.statusText);
  return res.json() as Promise<T>;
}

async function sha256Hex(text: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** All files changed by a pull request (the API pages at 100 files). */
async function prFiles(owner: string, repo: string, num: string): Promise<PrFile[]> {
  const files: PrFile[] = [];
  for (let page = 1; page <= 30; page++) {
    const batch = await api<PrFile[]>(`/repos/${owner}/${repo}/pulls/${num}/files?per_page=100&page=${page}`);
    files.push(...batch);
    if (batch.length < 100) break;
  }
  return files;
}

/** Picks the mod file of a pull request: the one in the `#diff-<sha256 of path>` anchor, else the first .wh.cpp. */
async function resolvePr(url: string, m: RegExpMatchArray): Promise<ResolvedUrl> {
  const [, owner, repo, num] = m;
  const [files, pr] = await Promise.all([
    prFiles(owner, repo, num),
    api<PrInfo>(`/repos/${owner}/${repo}/pulls/${num}`),
  ]);
  const candidates = files.filter((f) => f.status !== 'removed');

  let file: PrFile | undefined;
  const anchor = url.match(/#diff-([0-9a-f]{64})/i)?.[1].toLowerCase();
  if (anchor) {
    for (const f of candidates) {
      if ((await sha256Hex(f.filename)) === anchor) {
        file = f;
        break;
      }
    }
  }
  const mods = candidates.filter((f) => f.filename.endsWith('.wh.cpp'));
  if (!file) file = mods[0];
  if (!file) throw new Error(`Pull request #${num} does not add or change a .wh.cpp file.`);

  // Read from the PR's head repository at its latest commit; fall back to the API's raw link if the fork is gone.
  const raw = pr.head.repo
    ? `https://raw.githubusercontent.com/${pr.head.repo.full_name}/${pr.head.sha}/${file.filename.split('/').map(encodeURIComponent).join('/')}`
    : toRawUrl(file.raw_url);

  const note = !anchor && mods.length > 1
    ? `This pull request changes ${mods.length} mods, showing ${file.filename}. Link to a file's diff to pick another.`
    : undefined;
  return { raw, note };
}

/**
 * Turns a pasted link into the URL to fetch the mod source from:
 * windhawk.net mod pages (`https://windhawk.net/mods/<id>`), GitHub pull request links
 * (optionally with a `#diff-...` file anchor), GitHub file (blob/raw) links, raw.githubusercontent.com links,
 * or any other URL as is.
 */
export async function resolveModUrl(url: string): Promise<ResolvedUrl> {
  // windhawk.net mod page: the published source Windhawk installs
  const site = url.match(WINDHAWK_RE);
  if (site) return { raw: `https://mods.windhawk.net/mods/${encodeURIComponent(site[1])}.wh.cpp` };
  const pr = url.match(PR_RE);
  if (pr) return resolvePr(url, pr);
  return { raw: toRawUrl(url) };
}
