/**
 * getElementById that also looks inside the extension's shadow-DOM panels, where document.getElementById cannot reach.
 * In the plain prototype it behaves exactly like document.getElementById.
 */
export function byId(id: string): HTMLElement | null {
  const direct = document.getElementById(id)
  if (direct) return direct
  for (const host of document.querySelectorAll<HTMLElement>('[data-iag-host]')) {
    const el = host.shadowRoot?.getElementById(id)
    if (el) return el
  }
  return null
}
