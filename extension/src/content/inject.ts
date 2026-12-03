/**
 * Adds the Intent and System graph tabs to the Harness Code tab bars and swaps the page content for the extension panel.
 *
 * Harness 3.0 renders tab bars as plain DOM (no shadow root):
 *   repo pages: nav.cn-tabs-list-underlined   (Summary, Files, Commits, ...)
 *   PR pages:   nav.cn-tabs-list-overlined    (Conversation, Commits, Changes)
 * Each tab is a.cn-tabs-trigger[role=tab], and cn-tabs-trigger-active marks the selected one.
 */

import { parseHarnessUrl, type PageContext } from '../lib/pageContext'
import { mountPanel, type PanelHandle, type PanelTab } from './mount'

const ACTIVE = 'cn-tabs-trigger-active'
const HIDDEN_ATTR = 'data-iag-hidden'
const TAB_ATTR = 'data-iag-tab'
const HOST_ATTR = 'data-iag-host'

const TAB_LABEL: Record<PanelTab, string> = { intent: 'Intent', system: 'System graph' }

interface Active {
  tab: PanelTab
  url: string
  nav: HTMLElement
  /** The element after which the page content starts. */
  anchor: HTMLElement
  hidden: HTMLElement[]
  /** The native tab that was selected before ours took over. */
  restore: HTMLElement | null
  host: HTMLElement
  handle: PanelHandle
}

let active: Active | null = null

function ensureStyle() {
  if (document.getElementById('iag-style')) return
  const s = document.createElement('style')
  s.id = 'iag-style'
  s.textContent = `[${HIDDEN_ATTR}]{display:none !important}`
  document.head.appendChild(s)
}

const triggers = (nav: HTMLElement) => [...nav.querySelectorAll<HTMLElement>('[role=tab]')]
const nativeTriggers = (nav: HTMLElement) => triggers(nav).filter((t) => !t.hasAttribute(TAB_ATTR))

/** The element after which the page content starts: the first ancestor of the nav that has a following sibling. */
function contentAnchor(nav: HTMLElement): HTMLElement | null {
  let el: HTMLElement | null = nav
  while (el && el.id !== 'main-content-layout' && el.tagName !== 'BODY') {
    let sib = el.nextElementSibling
    while (sib && sib.hasAttribute(HOST_ATTR)) sib = sib.nextElementSibling
    if (sib) return el
    el = el.parentElement
  }
  return null
}

function findNav(ctx: PageContext): HTMLElement | null {
  const sel = ctx.kind === 'pr' ? 'nav.cn-tabs-list-overlined' : 'nav.cn-tabs-list-underlined'
  // On a PR page the overlined bar that holds Conversation / Changes is the one we want.
  const navs = [...document.querySelectorAll<HTMLElement>(sel)]
  if (ctx.kind === 'pr') return navs.find((n) => nativeTriggers(n).some((t) => /^Changes/.test(t.textContent?.trim() ?? ''))) ?? null
  return navs[0] ?? null
}

function wantedTabs(ctx: PageContext): PanelTab[] {
  return ctx.kind === 'pr' ? ['intent', 'system'] : ['system']
}

function makeTab(nav: HTMLElement, tab: PanelTab): HTMLElement | null {
  const model = nativeTriggers(nav)[0]
  if (!model) return null
  const el = model.cloneNode(false) as HTMLElement
  el.className = model.className
  el.classList.remove(ACTIVE)
  el.removeAttribute('style')
  el.removeAttribute('aria-current')
  el.removeAttribute('aria-selected')
  el.setAttribute(TAB_ATTR, tab)
  el.setAttribute('role', 'tab')
  if (el instanceof HTMLAnchorElement) el.setAttribute('href', '#')
  el.textContent = TAB_LABEL[tab]
  el.addEventListener('click', (e) => {
    e.preventDefault()
    e.stopPropagation()
    open(tab)
  })
  return el
}

function ensureTabs(nav: HTMLElement, ctx: PageContext) {
  const want = wantedTabs(ctx)
  // Drop tabs that do not belong on this page type (for example after moving from a repo page to a PR).
  for (const t of triggers(nav)) {
    const id = t.getAttribute(TAB_ATTR) as PanelTab | null
    if (id && !want.includes(id)) t.remove()
  }
  for (const tab of want) {
    if (nav.querySelector(`[${TAB_ATTR}="${tab}"]`)) continue
    const el = makeTab(nav, tab)
    if (el) nav.appendChild(el)
  }
  if (!nav.hasAttribute('data-iag-bound')) {
    nav.setAttribute('data-iag-bound', '1')
    // Capture phase, so a click on a native tab closes our panel before Harness handles the click.
    nav.addEventListener(
      'click',
      (e) => {
        const t = (e.target as HTMLElement).closest('[role=tab]')
        if (active && t && !t.hasAttribute(TAB_ATTR)) close()
      },
      true,
    )
  }
}

function removeAllTabs() {
  document.querySelectorAll(`[${TAB_ATTR}]`).forEach((t) => t.remove())
}

function open(tab: PanelTab) {
  const ctx = parseHarnessUrl(location.href)
  if (!ctx) return
  const nav = findNav(ctx)
  if (!nav) return
  if (active?.tab === tab && active.nav === nav) return
  if (active) close()

  const anchor = contentAnchor(nav)
  if (!anchor) return

  ensureStyle()
  const hidden = hideContent(anchor)

  const host = document.createElement('div')
  host.setAttribute(HOST_ATTR, '')
  host.style.cssText = 'display:block;width:100%;flex:1 1 auto;min-width:0;'
  anchor.after(host)

  const restore = nativeTriggers(nav).find((t) => t.classList.contains(ACTIVE)) ?? null
  restore?.classList.remove(ACTIVE)

  const handle = mountPanel(host, ctx, tab)
  active = { tab, url: location.href, nav, anchor, hidden, restore, host, handle }
  markActive()
}

/** Hides everything after the anchor except our host. Returns what was hidden. */
function hideContent(anchor: HTMLElement): HTMLElement[] {
  const hidden: HTMLElement[] = []
  for (let s = anchor.nextElementSibling; s; s = s.nextElementSibling) {
    if (s.hasAttribute(HOST_ATTR)) continue
    s.setAttribute(HIDDEN_ATTR, '')
    hidden.push(s as HTMLElement)
  }
  return hidden
}

function markActive() {
  if (!active) return
  // Harness renders the tab content after the tab bar, so content that arrives late has to be hidden too.
  active.hidden = hideContent(active.anchor)
  for (const t of triggers(active.nav)) {
    const id = t.getAttribute(TAB_ATTR)
    if (id === active.tab) t.classList.add(ACTIVE)
    else if (id) t.classList.remove(ACTIVE)
    else if (t.classList.contains(ACTIVE)) {
      active.restore = t
      t.classList.remove(ACTIVE)
    }
  }
}

function close() {
  if (!active) return
  const a = active
  active = null
  a.handle.unmount()
  a.host.remove()
  a.hidden.forEach((h) => h.removeAttribute(HIDDEN_ATTR))
  document.querySelectorAll(`[${HIDDEN_ATTR}]`).forEach((h) => h.removeAttribute(HIDDEN_ATTR))
  a.nav.querySelectorAll(`[${TAB_ATTR}]`).forEach((t) => t.classList.remove(ACTIVE))
  a.restore?.classList.add(ACTIVE)
}

/** Brings the DOM in line with the current URL. Safe to call as often as needed. */
export function sync() {
  const ctx = parseHarnessUrl(location.href)
  if (!ctx) {
    close()
    removeAllTabs()
    return
  }
  // Moving to another URL (a native tab, another PR, another branch) always returns to the normal Harness page.
  if (active && active.url !== location.href) close()

  const nav = findNav(ctx)
  // Remove our tabs from any other bar on the page, such as the repo bar behind a PR.
  for (const t of document.querySelectorAll<HTMLElement>(`[${TAB_ATTR}]`)) if (nav && !nav.contains(t)) t.remove()
  if (!nav) return
  ensureTabs(nav, ctx)

  if (active) {
    if (!active.nav.isConnected || !active.host.isConnected) close()
    else markActive()
  }
}
