/** Minimal Harness Code API client. Runs in the background service worker only, so the PAT never reaches the page. */

import { repoRef, type PageContext } from './pageContext'

export interface ApiAuth {
  host: string
  accountId: string
  pat: string
}

export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

const TIMEOUT_MS = 10_000

async function request(auth: ApiAuth, path: string, query: Record<string, string> = {}, init: RequestInit = {}): Promise<Response> {
  const url = new URL(`https://${auth.host}/gateway${path}`)
  url.searchParams.set('routingId', auth.accountId)
  for (const [k, v] of Object.entries(query)) url.searchParams.set(k, v)

  const ctl = new AbortController()
  const timer = setTimeout(() => ctl.abort(), TIMEOUT_MS)
  try {
    const res = await fetch(url, {
      ...init,
      signal: ctl.signal,
      credentials: 'omit',
      headers: { 'x-api-key': auth.pat, 'Harness-Account': auth.accountId, ...(init.headers ?? {}) },
    })
    if (!res.ok) {
      let detail = ''
      try {
        detail = (await res.json())?.message ?? ''
      } catch {
        /* body is not JSON */
      }
      // Name the call that failed, so a rejected token can be told apart from a missing permission on one resource.
      const where = `HTTP ${res.status} on ${path}`
      if (res.status === 401 || res.status === 403) {
        throw new ApiError(res.status, `${detail || 'The token was rejected'} (${where}). Check that the token is valid for this account and has Code Repository view access.`)
      }
      throw new ApiError(res.status, `${detail || 'Request failed'} (${where})`)
    }
    return res
  } catch (e) {
    if (e instanceof ApiError) throw e
    if ((e as Error).name === 'AbortError') throw new ApiError(0, 'The request to Harness timed out.')
    throw new ApiError(0, `Could not reach Harness: ${(e as Error).message}`)
  } finally {
    clearTimeout(timer)
  }
}

const base = (ctx: Pick<PageContext, 'accountId' | 'orgId' | 'projectId' | 'repo'>) => `/code/api/v1/repos/${repoRef(ctx)}/+`

export interface RepoInfo {
  identifier: string
  default_branch: string
  git_url: string
  is_public: boolean
}

export interface PrInfo {
  number: number
  title: string
  state: string
  source_branch: string
  source_sha: string
  target_branch: string
}

export interface HeadCommit {
  sha: string
  message?: string
}

export const getRepo = async (auth: ApiAuth, ctx: PageContext): Promise<RepoInfo> => (await request(auth, base(ctx))).json()

export const getPr = async (auth: ApiAuth, ctx: PageContext, n: number): Promise<PrInfo> =>
  (await request(auth, `${base(ctx)}/pullreq/${n}`)).json()

/** Every file path on a branch. With include_directories the list also holds directory entries. */
export async function listPaths(auth: ApiAuth, ctx: PageContext, branch: string): Promise<{ files: string[]; directories: string[] }> {
  const res = await request(auth, `${base(ctx)}/paths`, { git_ref: `refs/heads/${branch}`, include_directories: 'true' })
  const j = await res.json()
  return { files: j.files ?? [], directories: j.directories ?? [] }
}

export async function getHeadCommit(auth: ApiAuth, ctx: PageContext, branch: string): Promise<HeadCommit> {
  const res = await request(auth, `${base(ctx)}/content/`, { git_ref: `refs/heads/${branch}`, include_commit: 'true' })
  const j = await res.json()
  return { sha: j.latest_commit?.sha ?? '', message: j.latest_commit?.message }
}

export async function getRaw(auth: ApiAuth, ctx: PageContext, branch: string, path: string): Promise<ArrayBuffer> {
  const res = await request(auth, `${base(ctx)}/raw/${path.split('/').map(encodeURIComponent).join('/')}`, { git_ref: `refs/heads/${branch}` })
  return res.arrayBuffer()
}

/** The whole branch as a tar.gz stream: one request instead of one per file. */
export async function getArchive(auth: ApiAuth, ctx: PageContext, branch: string): Promise<ReadableStream<Uint8Array>> {
  const res = await request(auth, `${base(ctx)}/archive/refs/heads/${branch.split('/').map(encodeURIComponent).join('/')}.tar.gz`)
  if (!res.body) throw new ApiError(0, 'The archive response was empty.')
  return res.body
}

/** First page of the account's repositories: proves the token can use Harness Code at all. */
export async function listRepos(auth: ApiAuth): Promise<number> {
  const res = await request(auth, `/code/api/v1/spaces/${auth.accountId}/+/repos`, { limit: '1', page: '1', recursive: 'true' })
  const j = await res.json()
  return Array.isArray(j) ? j.length : 0
}

/** Who the token belongs to. Best effort: the endpoint is built for browser sessions and may refuse tokens. */
export async function whoAmI(auth: ApiAuth): Promise<{ name: string; email: string }> {
  try {
    const j = await (await request(auth, '/code/api/v1/user')).json()
    return { name: j.display_name ?? j.uid ?? '', email: j.email ?? '' }
  } catch {
    return { name: '', email: '' }
  }
}
