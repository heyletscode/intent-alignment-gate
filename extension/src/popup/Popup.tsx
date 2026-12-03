import { useEffect, useState } from 'react'
import { parseHarnessUrl, scopeLabel, type PageContext } from '../lib/pageContext'
import { accountOfPat, clearPat, getPat, setPat } from '../lib/storage'
import { send } from '../lib/messages'

type Notice = { tone: 'ok' | 'error' | 'info'; text: string } | null

export function Popup() {
  const [host, setHost] = useState<string | null>(null)
  const [ctx, setCtx] = useState<PageContext | null>(null)
  const [saved, setSaved] = useState(false)
  const [pat, setPatInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<Notice>(null)

  useEffect(() => {
    chrome.tabs.query({ active: true, currentWindow: true }).then(async ([tab]) => {
      const url = tab?.url ?? null
      let h: string | null = null
      try {
        if (url) {
          const u = new URL(url)
          if (/(^|\.)harness\.io$/.test(u.hostname)) h = u.host
        }
      } catch {
        /* not a URL */
      }
      setHost(h)
      setCtx(url ? parseHarnessUrl(url) : null)
      if (h) setSaved(!!(await getPat(h)))
    })
  }, [])

  const mismatch = ctx && pat ? (() => {
    const a = accountOfPat(pat.trim())
    return a && a !== ctx.accountId ? a : null
  })() : null

  async function save() {
    if (!host || !pat.trim()) return
    await setPat(host, pat)
    setPatInput('')
    setSaved(true)
    setNotice({ tone: 'ok', text: 'Token saved. Reload the Harness tab if the Intent and System graph tabs are not showing.' })
  }

  async function test() {
    if (!host) return
    const token = pat.trim() || (await getPat(host)) || ''
    if (!token) {
      setNotice({ tone: 'error', text: 'Enter a token first.' })
      return
    }
    setBusy(true)
    setNotice({ tone: 'info', text: 'Testing...' })
    const res = await send<{ name: string; email: string }>({ type: 'TEST_PAT', ctx, host, pat: token })
    setBusy(false)
    if (res.ok) {
      const who = res.data.email || res.data.name
      setNotice({ tone: 'ok', text: `Token works${who ? ` for ${who}` : ''}${ctx ? ` and can read ${ctx.repo}` : ''}.` })
    } else setNotice({ tone: 'error', text: res.error })
  }

  async function clear() {
    if (!host) return
    await clearPat(host)
    setSaved(false)
    setPatInput('')
    setNotice({ tone: 'info', text: 'Token removed.' })
  }

  return (
    <div className="popup">
      <header>
        <div className="logo" />
        <div>
          <h1>Intent Review</h1>
          <p className="muted">for Harness Code</p>
        </div>
      </header>

      <section>
        <h2>This page</h2>
        {!host ? (
          <p className="muted">Open a Harness Code page, for example a repository or pull request, to use the extension.</p>
        ) : !ctx ? (
          <p className="muted">
            {host} is a Harness page, but not a Code repository page. Open a repository or pull request.
          </p>
        ) : (
          <dl>
            <dt>Host</dt>
            <dd>{ctx.host}</dd>
            <dt>Account</dt>
            <dd>{ctx.accountId}</dd>
            <dt>Org</dt>
            <dd>{ctx.orgId ?? 'none (account level)'}</dd>
            <dt>Project</dt>
            <dd>{ctx.projectId ?? 'none'}</dd>
            <dt>Repository</dt>
            <dd>{scopeLabel(ctx)}</dd>
            <dt>{ctx.kind === 'pr' ? 'Pull request' : 'Branch'}</dt>
            <dd>{ctx.kind === 'pr' ? `#${ctx.prNumber}` : (ctx.branchFromUrl ?? 'default branch')}</dd>
          </dl>
        )}
      </section>

      <section>
        <h2>Personal access token</h2>
        <p className="muted">
          Create one in Harness under your profile, Personal Access Tokens, with Code Repository view access. It is stored only in this browser and
          sent only to {host ?? 'Harness'}.
        </p>
        <input
          type="password"
          autoComplete="off"
          spellCheck={false}
          placeholder={saved ? 'Token saved. Paste a new one to replace it.' : 'pat.<account>.<id>.<secret>'}
          value={pat}
          onChange={(e) => setPatInput(e.target.value)}
          disabled={!host}
        />
        {mismatch && <p className="notice error">This token is for account {mismatch}, but this page is account {ctx?.accountId}.</p>}
        <div className="row">
          <button className="primary" onClick={save} disabled={!host || !pat.trim()}>
            Save
          </button>
          <button onClick={test} disabled={!host || busy || (!pat.trim() && !saved)}>
            Test
          </button>
          <button onClick={clear} disabled={!host || !saved}>
            Clear
          </button>
        </div>
        {saved && <p className="status">Token saved for {host}</p>}
        {notice && <p className={`notice ${notice.tone}`}>{notice.text}</p>}
      </section>
    </div>
  )
}
