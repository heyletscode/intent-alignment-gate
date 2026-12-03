/**
 * Works out which Harness Code repository (and branch / pull request) a page URL points at.
 *
 * Harness 3.0 URLs look like:
 *   /ng/account/{acc}/all/code/repos/{repo}/summary/refs/heads/{branch}
 *   /ng/account/{acc}/all/code/orgs/{org}/projects/{proj}/repos/{repo}/files/refs/heads/{branch}/~/{path}
 *   /ng/account/{acc}/all/code/orgs/{org}/repos/{repo}/commits/{branch}
 *   /ng/account/{acc}/all/code/repos/{repo}/pulls/{n}/changes
 *
 * Org and project are absent for account-scoped (and org-scoped) repositories.
 */

export type PageKind = 'repo' | 'pr'

export interface PageContext {
  host: string
  accountId: string
  orgId?: string
  projectId?: string
  repo: string
  kind: PageKind
  /** The repo sub page, for example summary, files, commits, pulls. */
  section: string
  prNumber?: number
  /** Branch named in the URL, when there is one. PR pages resolve their branch from the API. */
  branchFromUrl?: string
}

const dec = (s: string) => {
  try {
    return decodeURIComponent(s)
  } catch {
    return s
  }
}

export function parseHarnessUrl(input: string | URL): PageContext | null {
  let url: URL
  try {
    url = typeof input === 'string' ? new URL(input) : input
  } catch {
    return null
  }
  if (!/(^|\.)harness\.io$/.test(url.hostname)) return null

  const m = url.pathname.match(/^\/ng\/account\/([^/]+)\/.*?\/code\/((?:orgs\/[^/]+\/)?(?:projects\/[^/]+\/)?)repos\/([^/]+)(?:\/(.*))?$/)
  if (!m) return null

  const accountId = dec(m[1])
  const scope = m[2]
  const repo = dec(m[3])
  const rest = m[4] ?? ''

  const orgId = scope.match(/orgs\/([^/]+)/)?.[1]
  const projectId = scope.match(/projects\/([^/]+)/)?.[1]

  const segs = rest.split('/')
  const section = segs[0] || 'summary'

  const ctx: PageContext = {
    host: url.host,
    accountId,
    orgId: orgId ? dec(orgId) : undefined,
    projectId: projectId ? dec(projectId) : undefined,
    repo,
    kind: 'repo',
    section,
  }

  if (section === 'pulls' && /^\d+$/.test(segs[1] ?? '')) {
    ctx.kind = 'pr'
    ctx.prNumber = Number(segs[1])
    return ctx
  }

  // Branch: the text after refs/heads/ (files, summary), or after commits/. It ends at "/~/" (file path) or the end.
  const afterSection = segs.slice(1).join('/')
  const beforePath = afterSection.split('/~/')[0]
  if (section === 'summary' || section === 'files') {
    const b = beforePath.match(/^refs\/heads\/(.+)$/)?.[1]
    if (b) ctx.branchFromUrl = dec(b)
  } else if (section === 'commits' && beforePath && !/^[0-9a-f]{40}$/.test(beforePath)) {
    ctx.branchFromUrl = dec(beforePath.replace(/^refs\/heads\//, ''))
  }
  return ctx
}

/** The identifier the Harness Code API uses: acc[/org[/project]]/repo. */
export function repoRef(ctx: Pick<PageContext, 'accountId' | 'orgId' | 'projectId' | 'repo'>): string {
  return [ctx.accountId, ctx.orgId, ctx.projectId, ctx.repo].filter(Boolean).join('/')
}

/** Short label such as "PROD / Quality_Engineering / agentic-testing". */
export function scopeLabel(ctx: PageContext): string {
  return [ctx.orgId, ctx.projectId, ctx.repo].filter(Boolean).join(' / ')
}

/** Two contexts point at the same repo and branch. */
export const sameTarget = (a: PageContext | null, b: PageContext | null) =>
  !!a && !!b && a.host === b.host && repoRef(a) === repoRef(b) && a.kind === b.kind && a.prNumber === b.prNumber && a.branchFromUrl === b.branchFromUrl
