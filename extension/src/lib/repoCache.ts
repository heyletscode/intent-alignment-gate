/** Pulled repo snapshots, kept in IndexedDB (extension origin) keyed by host|repoRef|branch. */

export interface RepoSnapshot {
  key: string
  sha: string
  pulledAt: number
  /** Every path on the branch. */
  paths: string[]
  /** Text file contents that were downloaded. */
  files: Record<string, string>
  skipped: { path: string; reason: string }[]
}

const DB = 'intent-review'
const STORE = 'snapshots'

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1)
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'key' })
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

export const snapshotKey = (host: string, ref: string, branch: string) => `${host}|${ref}|${branch}`

export async function saveSnapshot(s: RepoSnapshot): Promise<void> {
  const db = await open()
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite')
    tx.objectStore(STORE).put(s)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
  db.close()
}

export async function loadSnapshot(key: string): Promise<RepoSnapshot | null> {
  const db = await open()
  const out = await new Promise<RepoSnapshot | null>((resolve, reject) => {
    const req = db.transaction(STORE).objectStore(STORE).get(key)
    req.onsuccess = () => resolve((req.result as RepoSnapshot | undefined) ?? null)
    req.onerror = () => reject(req.error)
  })
  db.close()
  return out
}
