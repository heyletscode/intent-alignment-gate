import type { PageContext } from './pageContext'

/** What the panel knows about the active branch after the background has talked to Harness. */
export interface Resolved {
  branch: string
  sha: string
  /** True when the branch has a top-level .system-graph folder. */
  hasSystemGraph: boolean
  /** Number of files under .system-graph/. */
  systemGraphFiles: number
  fileCount: number
  defaultBranch: string
  prTitle?: string
  targetBranch?: string
}

export type Request =
  | { type: 'RESOLVE_CONTEXT'; ctx: PageContext }
  | { type: 'PULL_REPO'; ctx: PageContext; branch: string }
  | { type: 'BUILD_SYSTEM_GRAPH'; ctx: PageContext; branch: string }
  | { type: 'TEST_PAT'; ctx: PageContext | null; host: string; pat: string }

export type Response<T = unknown> = { ok: true; data: T } | { ok: false; error: string; code?: 'NO_PAT' | 'AUTH' | 'OTHER' }

export interface PullResult {
  sha: string
  fileCount: number
  downloaded: number
  skipped: number
  cached: boolean
  /** How the files were downloaded. */
  method: 'archive' | 'per-file' | 'cache'
  /** Why the archive download was not used, when it was not. */
  note?: string
}

export interface PullProgress {
  type: 'PULL_PROGRESS'
  repo: string
  branch: string
  done: number
  total: number
}

export const send = <T>(req: Request): Promise<Response<T>> => chrome.runtime.sendMessage(req)
