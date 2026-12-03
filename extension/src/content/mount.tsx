import { createRoot } from 'react-dom/client'
import type { PageContext } from '../lib/pageContext'
import { Panel } from './Panel'
import panelCss from './panel.css?inline'
import flowCss from '@xyflow/react/dist/style.css?inline'

export type PanelTab = 'intent' | 'system'

export interface PanelHandle {
  unmount: () => void
}

const PROPERTY_RULE = /@property\s+--[\w-]+\s*\{[^}]*\}/g

/**
 * Chrome ignores @property rules inside a shadow root, and Tailwind v4 relies on them for the initial value of its
 * --tw-* variables (shadows, rings, borders). Register them once on the document instead.
 */
function hoistProperties(css: string): string {
  if (!document.getElementById('iag-properties')) {
    const style = document.createElement('style')
    style.id = 'iag-properties'
    style.textContent = (css.match(PROPERTY_RULE) ?? []).join('\n')
    document.head.appendChild(style)
  }
  return css.replace(PROPERTY_RULE, '')
}

export function mountPanel(host: HTMLElement, ctx: PageContext, tab: PanelTab): PanelHandle {
  const shadow = host.attachShadow({ mode: 'open' })

  const style = document.createElement('style')
  style.textContent = `${flowCss}\n${hoistProperties(panelCss)}`.replace(/:root/g, ':host')
  shadow.appendChild(style)

  const container = document.createElement('div')
  shadow.appendChild(container)

  const root = createRoot(container)
  root.render(<Panel ctx={ctx} initialTab={tab} />)
  return { unmount: () => root.unmount() }
}
