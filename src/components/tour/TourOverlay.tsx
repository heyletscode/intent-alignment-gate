import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, ArrowRight, X } from 'lucide-react'
import { useUi } from '../../store/uiStore'
import { applyTourStep, tourSteps } from '../../lib/tour'
import { Button } from '../ui'

interface Box {
  top: number
  left: number
  width: number
  height: number
}

const CARD_W = 380
const GAP = 16
const PAD = 8

export function TourOverlay() {
  const active = useUi((s) => s.tourActive)
  const step = useUi((s) => s.tourStep)
  const nonce = useUi((s) => s.nonce)
  const goTo = useUi((s) => s.goTo)
  const stop = useUi((s) => s.stop)
  const bump = useUi((s) => s.bump)
  const nav = useNavigate()
  const [box, setBox] = useState<Box | null>(null)
  const [cardH, setCardH] = useState(200)
  const cardRef = useRef<HTMLDivElement>(null)
  const def = tourSteps[step]
  const last = step === tourSteps.length - 1

  // Entering a step: set the demo state, go to the right page, remount it.
  useEffect(() => {
    if (!active) return
    const s = tourSteps[step]
    applyTourStep(s)
    nav(s.path)
    bump()
    setBox(null)
    window.scrollTo({ top: 0 })
  }, [active, step, nav, bump])

  // Keep the spotlight locked on the target element.
  useEffect(() => {
    if (!active || !def.target) {
      setBox(null)
      return
    }
    let raf = 0
    let scrolled = false
    const sel = `[data-tour="${def.target}"]`
    const tick = () => {
      const el = document.querySelector(sel) as HTMLElement | null
      if (el) {
        if (!scrolled) {
          scrolled = true
          const r0 = el.getBoundingClientRect()
          const tooTall = r0.height > window.innerHeight * 0.7
          el.scrollIntoView({ block: tooTall ? 'start' : 'center', behavior: 'instant' as ScrollBehavior })
          if (tooTall) window.scrollBy({ top: -80 })
        }
        const r = el.getBoundingClientRect()
        setBox((prev) =>
          prev && prev.top === r.top && prev.left === r.left && prev.width === r.width && prev.height === r.height
            ? prev
            : { top: r.top, left: r.left, width: r.width, height: r.height },
        )
      } else {
        setBox((prev) => (prev ? null : prev))
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [active, step, nonce, def?.target])

  useLayoutEffect(() => {
    if (cardRef.current) setCardH(cardRef.current.offsetHeight)
  })

  const next = () => (last ? stop() : goTo(step + 1))
  const prev = () => step > 0 && goTo(step - 1)

  useEffect(() => {
    if (!active) return
    const h = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        e.preventDefault()
        if (last) stop()
        else goTo(step + 1)
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        if (step > 0) goTo(step - 1)
      } else if (e.key === 'Escape') stop()
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [active, step, last, goTo, stop])

  if (!active || !def) return null

  const vw = window.innerWidth
  const vh = window.innerHeight

  // Spotlight rectangle, clipped to the viewport.
  let hole: Box | null = null
  if (box && def.target) {
    const top = Math.max(box.top - PAD, 6)
    const left = Math.max(box.left - PAD, 6)
    const bottom = Math.min(box.top + box.height + PAD, vh - 6)
    const right = Math.min(box.left + box.width + PAD, vw - 6)
    if (bottom > top && right > left) hole = { top, left, width: right - left, height: bottom - top }
  }

  // Card placement: below, above, right, left, else floating bottom-right.
  let cardStyle: React.CSSProperties
  if (!hole) {
    cardStyle = { top: Math.max((vh - cardH) / 2, 16), left: (vw - CARD_W) / 2 }
  } else {
    const clampX = (x: number) => Math.min(Math.max(x, 16), vw - CARD_W - 16)
    const below = vh - (hole.top + hole.height) - GAP
    const above = hole.top - GAP
    const rightSpace = vw - (hole.left + hole.width) - GAP
    const leftSpace = hole.left - GAP
    if (below >= cardH + 8) cardStyle = { top: hole.top + hole.height + GAP, left: clampX(hole.left) }
    else if (above >= cardH + 8) cardStyle = { top: hole.top - GAP - cardH, left: clampX(hole.left) }
    else if (rightSpace >= CARD_W + 8)
      cardStyle = { top: Math.min(Math.max(hole.top, 16), vh - cardH - 16), left: hole.left + hole.width + GAP }
    else if (leftSpace >= CARD_W + 8)
      cardStyle = { top: Math.min(Math.max(hole.top, 16), vh - cardH - 16), left: hole.left - GAP - CARD_W }
    else cardStyle = { top: vh - cardH - 24, left: vw - CARD_W - 24 }
  }

  return (
    <div className="pointer-events-none fixed inset-0 z-[100]">
      {/* Blocks clicks on the page body while the tour runs; the header stays usable (Exit demo, Reset demo). */}
      <div className="pointer-events-auto absolute inset-x-0 top-12 bottom-0" />
      {hole ? (
        <div
          className="pointer-events-none absolute rounded-lg ring-2 ring-brand transition-all duration-200"
          style={{
            top: hole.top,
            left: hole.left,
            width: hole.width,
            height: hole.height,
            boxShadow: '0 0 0 9999px rgba(18, 20, 33, 0.55)',
          }}
        />
      ) : (
        <div className="pointer-events-none absolute inset-0 bg-[rgba(18,20,33,0.55)]" />
      )}

      <div
        ref={cardRef}
        key={step}
        className="fade-in pointer-events-auto absolute rounded-xl bg-white p-4 shadow-xl ring-1 ring-foreground/10"
        style={{ width: CARD_W, ...cardStyle }}
        role="dialog"
        aria-label={def.title}
      >
        <div className="mb-2 flex items-center justify-between">
          <span className="text-[11px] font-semibold tracking-wide text-brand uppercase">
            Step {step + 1} of {tourSteps.length}
          </span>
          <button onClick={stop} className="rounded p-0.5 text-muted-foreground hover:bg-muted" aria-label="Exit demo">
            <X className="size-4" />
          </button>
        </div>
        <h3 className="text-[16px] leading-snug font-semibold tracking-tight">{def.title}</h3>
        <p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">{def.body}</p>

        <div className="mt-3 h-1 overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-brand transition-all duration-300"
            style={{ width: `${((step + 1) / tourSteps.length) * 100}%` }}
          />
        </div>

        <div className="mt-3 flex items-center justify-between">
          <button onClick={stop} className="text-[12px] text-muted-foreground hover:text-foreground hover:underline">
            Skip tour
          </button>
          <div className="flex items-center gap-2">
            <Button size="lg" disabled={step === 0} onClick={prev}>
              <ArrowLeft className="size-3.5" /> Previous
            </Button>
            <Button size="lg" variant="primary" onClick={next}>
              {last ? 'Finish' : 'Next'} {!last && <ArrowRight className="size-3.5" />}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
