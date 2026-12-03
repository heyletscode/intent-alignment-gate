import { repoRef, type PageContext } from './lib/pageContext'
import * as api from './lib/harnessApi'
import { ApiError } from './lib/harnessApi'
import { accountOfPat, getPat } from './lib/storage'
import { loadSnapshot, saveSnapshot, snapshotKey } from './lib/repoCache'
import { gunzip, readTar } from './lib/tar'
import type { PullProgress, PullResult, Request, Resolved, Response } from './lib/messages'

const MAX_FILES = 5000
const MAX_FILE_BYTES = 512 * 1024
const PARALLEL = 12
const SYSTEM_GRAPH_DIR = '.system-graph'

const fail = (e: unknown): Response => {
  if (e instanceof ApiError) return { ok: false, error: e.message, code: e.status === 401 || e.status === 403 ? 'AUTH' : 'OTHER' }
  return { ok: false, error: (e as Error).message ?? String(e), code: 'OTHER' }
}

async function authFor(ctx: PageContext): Promise<api.ApiAuth | null> {
  const pat = await getPat(ctx.host)
  return pat ? { host: ctx.host, accountId: ctx.accountId, pat } : null
}

/** Branch and head commit for the page: the PR source branch on PR pages, otherwise the URL branch or the default. */
async function resolve(auth: api.ApiAuth, ctx: PageContext): Promise<Resolved> {
  const repo = await api.getRepo(auth, ctx)
  let branch = ctx.branchFromUrl ?? repo.default_branch
  let sha = ''
  let prTitle: string | undefined
  let targetBranch: string | undefined
  if (ctx.kind === 'pr' && ctx.prNumber) {
    const pr = await api.getPr(auth, ctx, ctx.prNumber)
    branch = pr.source_branch
    sha = pr.source_sha
    prTitle = pr.title
    targetBranch = pr.target_branch
  }
  const [paths, head] = await Promise.all([api.listPaths(auth, ctx, branch), sha ? Promise.resolve({ sha }) : api.getHeadCommit(auth, ctx, branch)])
  const systemGraphFiles = paths.files.filter((f) => f === SYSTEM_GRAPH_DIR || f.startsWith(`${SYSTEM_GRAPH_DIR}/`)).length
  const hasSystemGraph =
    systemGraphFiles > 0 ||
    paths.directories.some((d) => d === SYSTEM_GRAPH_DIR || d === `${SYSTEM_GRAPH_DIR}/` || d.startsWith(`${SYSTEM_GRAPH_DIR}/`))
  return { branch, sha: head.sha, hasSystemGraph, systemGraphFiles, fileCount: paths.files.length, defaultBranch: repo.default_branch, prTitle, targetBranch }
}

const decoder = new TextDecoder('utf-8', { fatal: true })

/** Downloads the branch's text files. Binary and very large files are skipped. */
async function pull(auth: api.ApiAuth, ctx: PageContext, branch: string, tabId: number | undefined): Promise<PullResult> {
  const ref = repoRef(ctx)
  const key = snapshotKey(ctx.host, ref, branch)
  const { files: allFiles } = await api.listPaths(auth, ctx, branch)
  const head = await api.getHeadCommit(auth, ctx, branch)

  const cached = await loadSnapshot(key)
  if (cached && cached.sha && cached.sha === head.sha) {
    return { sha: head.sha, fileCount: cached.paths.length, downloaded: Object.keys(cached.files).length, skipped: cached.skipped.length, cached: true, method: 'cache' }
  }
  let method: PullResult['method'] = 'archive'
  let note: string | undefined

  const files: Record<string, string> = {}
  const skipped: { path: string; reason: string }[] = []
  const wanted = new Set(allFiles.slice(0, MAX_FILES))
  for (const p of allFiles.slice(MAX_FILES)) skipped.push({ path: p, reason: 'over file limit' })

  const report = (done: number) => {
    if (tabId === undefined) return
    const msg: PullProgress = { type: 'PULL_PROGRESS', repo: ref, branch, done, total: wanted.size }
    chrome.tabs.sendMessage(tabId, msg).catch(() => {})
  }

  const keep = (path: string, bytes: Uint8Array) => {
    if (bytes.byteLength > MAX_FILE_BYTES) skipped.push({ path, reason: 'over 512 KB' })
    else {
      try {
        files[path] = decoder.decode(bytes)
      } catch {
        skipped.push({ path, reason: 'binary' })
      }
    }
  }

  try {
    // One request for the whole branch.
    const tar = await gunzip(await api.getArchive(auth, ctx, branch))
    let done = 0
    for (const entry of readTar(tar)) {
      // Some archives wrap everything in a top-level folder.
      let path = entry.path
      if (!wanted.has(path)) {
        const stripped = path.split('/').slice(1).join('/')
        if (wanted.has(stripped)) path = stripped
        else continue
      }
      keep(path, entry.data)
      if (++done % 200 === 0) report(done)
    }
    report(done)
  } catch (e) {
    if (e instanceof ApiError && (e.status === 401 || e.status === 403)) throw e
    // Fallback for hosts without the archive endpoint: download file by file.
    method = 'per-file'
    note = (e as Error).message
    console.warn('Archive download failed, falling back to per-file download:', note)
    for (const k of Object.keys(files)) delete files[k]
    skipped.length = 0
    const queue = [...wanted]
    let done = 0
    let next = 0
    const worker = async () => {
      while (next < queue.length) {
        const path = queue[next++]
        try {
          keep(path, new Uint8Array(await api.getRaw(auth, ctx, branch, path)))
        } catch (err) {
          if (err instanceof ApiError && (err.status === 401 || err.status === 403)) throw err
          skipped.push({ path, reason: (err as Error).message })
        }
        if (++done % 25 === 0 || done === queue.length) report(done)
      }
    }
    await Promise.all(Array.from({ length: Math.min(PARALLEL, queue.length) }, worker))
  }

  await saveSnapshot({ key, sha: head.sha, pulledAt: Date.now(), paths: allFiles, files, skipped })
  return { sha: head.sha, fileCount: allFiles.length, downloaded: Object.keys(files).length, skipped: skipped.length, cached: false, method, note }
}

async function handle(req: Request, tabId: number | undefined): Promise<Response> {
  try {
    if (req.type === 'TEST_PAT') {
      const pat = req.pat.trim()
      const tokenAccount = accountOfPat(pat)
      if (req.ctx && tokenAccount && tokenAccount !== req.ctx.accountId) {
        return { ok: false, error: `This token belongs to account ${tokenAccount}, but this page is account ${req.ctx.accountId}.`, code: 'AUTH' }
      }
      const accountId = req.ctx?.accountId ?? tokenAccount
      if (!accountId) return { ok: false, error: 'Open a Harness Code page first, or use a token in the pat.<account>.<id>.<secret> format.' }
      const auth = { host: req.host, accountId, pat }
      // The pass/fail decision is the call the extension really needs: the repo on this page, or any repo in the account.
      if (req.ctx) await api.getRepo(auth, req.ctx)
      else await api.listRepos(auth)
      return { ok: true, data: await api.whoAmI(auth) }
    }

    const auth = await authFor(req.ctx)
    if (!auth) return { ok: false, error: 'No token saved for this Harness host. Open the extension popup and add one.', code: 'NO_PAT' }

    switch (req.type) {
      case 'RESOLVE_CONTEXT':
        return { ok: true, data: await resolve(auth, req.ctx) }
      case 'PULL_REPO':
        return { ok: true, data: await pull(auth, req.ctx, req.branch, tabId) }
      case 'BUILD_SYSTEM_GRAPH':
        // Placeholder: the real graph builder will read the pulled snapshot from IndexedDB.
        console.log('hello world', { repo: repoRef(req.ctx), branch: req.branch })
        return { ok: true, data: null }
    }
  } catch (e) {
    return fail(e)
  }
}

chrome.runtime.onMessage.addListener((req: Request, sender, sendResponse) => {
  if (!req || typeof req !== 'object' || !('type' in req)) return false
  handle(req, sender.tab?.id).then(sendResponse)
  return true
})
