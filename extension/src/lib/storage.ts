/** The PAT lives in chrome.storage.local (never sync) and is keyed by Harness host, for example qa.harness.io. */

const KEY = 'pats'

type PatMap = Record<string, string>

async function all(): Promise<PatMap> {
  const r = await chrome.storage.local.get(KEY)
  return (r[KEY] as PatMap | undefined) ?? {}
}

export async function getPat(host: string): Promise<string | null> {
  return (await all())[host] ?? null
}

export async function setPat(host: string, pat: string): Promise<void> {
  await chrome.storage.local.set({ [KEY]: { ...(await all()), [host]: pat.trim() } })
}

export async function clearPat(host: string): Promise<void> {
  const m = await all()
  delete m[host]
  await chrome.storage.local.set({ [KEY]: m })
}

export async function hasPat(host: string): Promise<boolean> {
  return !!(await getPat(host))
}

/** PATs look like pat.{accountId}.{tokenId}.{secret}. Returns the account id, or null for other shapes. */
export function accountOfPat(pat: string): string | null {
  const p = pat.split('.')
  return p.length >= 4 && p[0] === 'pat' ? p[1] : null
}

export const PATS_KEY = KEY
