import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ChevronLeft, ChevronRight, Maximize2, StickyNote } from 'lucide-react'
import { slides } from '../deck/slides'
import { cn } from '../components/ui'

const W = 1280
const H = 720

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n))

function useViewport() {
  const [size, setSize] = useState({ w: window.innerWidth, h: window.innerHeight })
  useEffect(() => {
    const on = () => setSize({ w: window.innerWidth, h: window.innerHeight })
    window.addEventListener('resize', on)
    return () => window.removeEventListener('resize', on)
  }, [])
  return size
}

export function DeckPage() {
  const { n } = useParams()
  const nav = useNavigate()
  const total = slides.length
  const idx = clamp((parseInt(n ?? '1', 10) || 1) - 1, 0, total - 1)

  // Build step is tied to the slide it belongs to, so a URL change always starts at step 0.
  const [bs, setBs] = useState({ idx, b: 0 })
  const build = bs.idx === idx ? bs.b : 0
  const [showNotes, setShowNotes] = useState(false)
  const vp = useViewport()

  const slide = slides[idx]
  const builds = slide.builds ?? 0

  const go = useCallback(
    (to: number, b: number) => {
      setBs({ idx: to, b })
      nav(`/deck/${to + 1}`, { replace: true })
    },
    [nav],
  )

  const next = useCallback(() => {
    if (build < builds) setBs({ idx, b: build + 1 })
    else if (idx < total - 1) go(idx + 1, 0)
  }, [build, builds, idx, total, go])

  const prev = useCallback(() => {
    if (build > 0) setBs({ idx, b: build - 1 })
    else if (idx > 0) go(idx - 1, slides[idx - 1].builds ?? 0)
  }, [build, idx, go])

  const toggleFullscreen = useCallback(() => {
    if (document.fullscreenElement) void document.exitFullscreen()
    else void document.documentElement.requestFullscreen()
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const onButton = (e.target as HTMLElement | null)?.tagName === 'BUTTON'
      switch (e.key) {
        case 'ArrowRight':
        case 'PageDown':
          e.preventDefault()
          next()
          break
        case ' ':
        case 'Enter':
          if (onButton) return
          e.preventDefault()
          next()
          break
        case 'ArrowLeft':
        case 'PageUp':
          e.preventDefault()
          prev()
          break
        case 'Home':
          e.preventDefault()
          go(0, 0)
          break
        case 'End':
          e.preventDefault()
          go(total - 1, 0)
          break
        case 'f':
        case 'F':
          toggleFullscreen()
          break
        case 'n':
        case 'N':
          setShowNotes((v) => !v)
          break
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [next, prev, go, total, toggleFullscreen])

  const scale = Math.min(vp.w / W, vp.h / H)
  const left = (vp.w - W * scale) / 2
  const top = (vp.h - H * scale) / 2

  const progress = ((idx + (builds ? build / (builds + 1) : 0)) / (total - 1)) * 100

  return (
    <div className="fixed inset-0 overflow-hidden bg-[#e9eaf2] select-none">
      <div
        className="absolute overflow-hidden bg-white shadow-xl"
        style={{ width: W, height: H, left, top, transform: `scale(${scale})`, transformOrigin: 'top left' }}
      >
        <div key={idx} className="fade-in h-full w-full">
          {slide.render(build)}
        </div>

        <div className="absolute inset-x-0 bottom-0 flex items-center justify-between px-[88px] pb-[22px] text-[12px] text-muted-foreground">
          <span className={cn('font-medium tracking-wide', slide.dark && 'text-white/50')}>Intent Review</span>
          <span className={cn('font-mono', slide.dark && 'text-white/50')}>
            {idx + 1} / {total}
          </span>
        </div>
        <div className={cn('absolute inset-x-0 bottom-0 h-[3px]', slide.dark ? 'bg-white/10' : 'bg-muted')}>
          <div className="h-full bg-brand transition-all duration-300" style={{ width: `${progress}%` }} />
        </div>
      </div>

      {/* Controls sit outside the scaled canvas so they stay a constant size. */}
      <div className="absolute top-3 right-3 flex items-center gap-1 opacity-30 transition-opacity hover:opacity-100">
        <ControlButton label="Previous slide" onClick={prev} disabled={idx === 0 && build === 0}>
          <ChevronLeft className="size-4" />
        </ControlButton>
        <ControlButton label="Next slide" onClick={next} disabled={idx === total - 1 && build === builds}>
          <ChevronRight className="size-4" />
        </ControlButton>
        <ControlButton label="Speaker notes (N)" onClick={() => setShowNotes((v) => !v)} active={showNotes}>
          <StickyNote className="size-4" />
        </ControlButton>
        <ControlButton label="Fullscreen (F)" onClick={toggleFullscreen}>
          <Maximize2 className="size-4" />
        </ControlButton>
      </div>

      {showNotes && (
        <div className="fade-in absolute inset-x-0 bottom-0 max-h-[34vh] overflow-y-auto border-t bg-white/95 px-8 py-4 shadow-lg backdrop-blur">
          <div className="mx-auto max-w-[900px]">
            <div className="mb-1 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
              Speaker notes, slide {idx + 1}
            </div>
            <p className="text-[14px] leading-relaxed whitespace-pre-line">{slide.notes}</p>
          </div>
        </div>
      )}
    </div>
  )
}

function ControlButton({
  children,
  label,
  onClick,
  disabled,
  active,
}: {
  children: React.ReactNode
  label: string
  onClick: () => void
  disabled?: boolean
  active?: boolean
}) {
  return (
    <button
      title={label}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'flex size-8 items-center justify-center rounded-md border bg-white text-foreground hover:bg-muted disabled:opacity-40',
        active && 'border-brand/50 bg-brand-soft text-brand',
      )}
    >
      {children}
    </button>
  )
}
