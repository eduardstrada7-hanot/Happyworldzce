import { useCallback, useEffect, useRef, useState } from 'react'
import Lenis from 'lenis'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { causes, type Journey, clamp, smooth, first, last, end, lab, finale } from './causes'

export function useJourney(blocked: boolean) {
  const [paused, pause] = useState(false)
  const [simple, setSimple] = useState<boolean | null>(null)
  const [step, set] = useState(0)
  const [ready, load] = useState(false)
  const [rendered, render] = useState(false)
  const graphics = useRef(true)
  const path = useRef<Journey>({
    p: 0,
    mx: 0,
    my: 0,
    zoom: 0,
    selected: -1,
    paused: false,
    boost: 0,
    hover: false,
    compact: false,
  }).current
  const smoothScroll = useRef<Lenis | null>(null)
  const lock = useRef(false)
  const movingUntil = useRef(0)
  const distance = () => Math.max(1, (document.documentElement.scrollHeight - innerHeight) / end)
  const jump = useCallback(
    (n: number) => {
      const y = clamp(n, 0, end) * distance()
      const lenis = smoothScroll.current
      if (!lenis || path.paused) window.scrollTo(0, y)
      else {
        const duration = clamp(0.58 + Math.abs(n - path.p) * 0.095, 0.58, 1.65)
        // A slow frame mid-transition isn't a request to snap to the previous card.
        movingUntil.current = performance.now() + duration * 1000
        lenis.scrollTo(y, {
          duration,
          easing: (t) => 1 - Math.pow(1 - t, 3),
          force: true,
        })
      }
    },
    [path],
  )
  const fail = useCallback(() => {
    graphics.current = false
    setSimple(true)
    load(true)
  }, [])
  const loaded = useCallback(() => {
    render(true)
    load(true)
  }, [])
  useEffect(() => {
    const restore = () => {
      const idx = causes.findIndex((c) => location.hash === '#gallery/' + c.id)
      if (idx >= 0) window.scrollTo({ top: (first + idx) * distance(), behavior: 'instant' })
    }
    restore()
    window.addEventListener('hashchange', restore)
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    const data = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData
    graphics.current =
      !!window.WebGL2RenderingContext && !!document.createElement('canvas').getContext('webgl2')
    const simpleMode = () => {
      const lite = !!data || !graphics.current || motion.matches || location.search.includes('lite=1')
      setSimple(lite)
      pause(lite)
      path.paused = lite
      if (lite) load(true)
    }
    simpleMode()
    motion.addEventListener('change', simpleMode)
    const timeout = setTimeout(() => load(true), 3800)
    return () => {
      clearTimeout(timeout)
      window.removeEventListener('hashchange', restore)
      motion.removeEventListener('change', simpleMode)
    }
  }, [path])
  useEffect(() => {
    path.paused = paused
    const html = document.documentElement
    html.classList.toggle('still', paused)
    if (simple === null) return
    gsap.registerPlugin(ScrollTrigger)
    const lenis = paused
      ? null
      : new Lenis({ lerp: 0.115, smoothWheel: true, autoRaf: false, overscroll: false })
    smoothScroll.current = lenis
    const tick = () => lenis?.raf(performance.now())
    lenis?.on('scroll', ScrollTrigger.update)
    if (lenis) gsap.ticker.add(tick)
    let idle = 0,
      active = -1,
      prev = path.p
    let gesture: number | undefined
    let drag: { start: number; pos: number; moved: boolean; pointer: number } | null = null
    // Remember the panel at the start of a wheel gesture. A single mouse
    // notch must not repeatedly snap the visitor back to the same panel.
    const wheel = () => {
      movingUntil.current = 0
      if (!lock.current && gesture === undefined) gesture = path.p
    }
    window.addEventListener('wheel', wheel, { passive: true })
    function sync() {
      const p = clamp(scrollY / distance(), 0, end)
      path.p = p
      const n = Math.round(p)
      if (n !== active) {
        active = n
        set(n)
      }
      const v = html.style
      v.setProperty('--travel', String(p / end))
      v.setProperty('--home', String(1 - smooth(1.05, 1.75, p)))
      v.setProperty('--float', -smooth(1, 1.9, p) * 97 + 'vh')
      v.setProperty('--tree', String(1 - smooth(0.08, 0.84, p)))
      v.setProperty('--grow', String(1 + 0.34 * smooth(0, 1, p)))
      v.setProperty('--intro', String(1 - smooth(0.1, 0.57, p)))
      v.setProperty('--mission', String(smooth(0.46, 0.88, p)))
      v.setProperty(
        '--gallery',
        String(smooth(1.38, 1.9, p) * (1 - smooth(last + 0.12, lab - 0.22, p))),
      )
      v.setProperty(
        '--lab',
        String(smooth(lab - 0.64, lab - 0.14, p) * (1 - smooth(lab + 0.15, lab + 0.7, p))),
      )
      v.setProperty('--gold', String(smooth(finale - 0.85, finale - 0.12, p)))
      v.setProperty(
        '--emblem',
        String(smooth(finale - 0.55, finale - 0.04, p) * (1 - smooth(finale + 0.15, finale + 0.7, p))),
      )
      v.setProperty('--contact', String(smooth(end - 0.74, end - 0.13, p)))
      if (Math.abs(prev - p) > 0.00001) {
        prev = p
        clearTimeout(idle)
        if (!paused)
          idle = window.setTimeout(() => {
            const start = gesture
            gesture = undefined
            if (performance.now() < movingUntil.current) return
            if (lock.current || drag || n < first || n > last || Math.abs(p - n) < 0.008) return
            if (start !== undefined && Math.abs(start - n) < 0.025 && Math.abs(p - start) > 0.1) {
              jump(n + Math.sign(p - start))
            } else if (p >= first && p <= last && Math.abs(p - n) < 0.36) {
              jump(n)
            }
          }, 260)
      }
    }
    function layout() {
      path.compact = matchMedia('(max-aspect-ratio: 4/5)').matches
      sync()
    }
    layout()
    const trigger = ScrollTrigger.create({
      trigger: '#journey',
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: sync,
      onRefresh: sync,
    })
    window.addEventListener('resize', layout)
    const cursor = document.getElementById('cursor')!
    const down = (e: PointerEvent) => {
      if (
        e.pointerType !== 'mouse' ||
        e.button !== 0 ||
        lock.current ||
        path.p < first - 0.1 ||
        path.p > last + 0.1
      )
        return
      if (!(e.target instanceof HTMLCanvasElement)) return
      drag = { start: e.clientX, pos: path.p, moved: false, pointer: e.pointerId }
    }
    const release = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.pointer) return
      const dragStart = drag
      drag = null
      if (!dragStart.moved) return
      const dx = dragStart.start - e.clientX
      const shift = Math.abs(dx) > 42 && Math.abs(path.p - dragStart.pos) < 0.5 ? Math.sign(dx) : 0
      jump(clamp(Math.round(shift ? dragStart.pos : path.p) + shift, first, last))
    }
    const move = (e: PointerEvent) => {
      if (drag && drag.pointer === e.pointerId) {
        const dx = drag.start - e.clientX
        if (Math.abs(dx) > 9) drag.moved = true
        if (drag.moved) {
          gesture = undefined
          const y = distance() * clamp(drag.pos + dx / (innerWidth * 0.44), first, last)
          if (lenis) lenis.scrollTo(y, { immediate: true })
          else window.scrollTo(0, y)
          sync()
        }
      }
      if (e.pointerType === 'touch' || path.paused) return
      path.mx = (e.clientX / innerWidth) * 2 - 1
      path.my = 1 - (e.clientY / innerHeight) * 2
      let x = e.clientX,
        y = e.clientY
      const hit = (e.target as HTMLElement).closest('a,button,[data-magnet]')
      if (hit?.matches('.circle,.node,.stepDot')) {
        const box = hit.getBoundingClientRect()
        x += (box.left + box.width / 2 - x) * 0.45
        y += (box.top + box.height / 2 - y) * 0.45
      }
      cursor.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)'
      cursor.classList.toggle('over', !!hit || path.hover)
      cursor.classList.add('visible')
    }
    const leave = () => cursor.classList.remove('visible')
    const keydown = (e: KeyboardEvent) => {
      if (lock.current || e.altKey || e.ctrlKey || e.metaKey) return
      const forward = ['ArrowDown', 'ArrowRight', 'PageDown'].includes(e.key)
      const back = ['ArrowUp', 'ArrowLeft', 'PageUp'].includes(e.key)
      if (forward || back || e.key === 'Home' || e.key === 'End') {
        e.preventDefault()
        jump(
          e.key === 'Home'
            ? 0
            : e.key === 'End'
              ? end
              : Math.round(scrollY / distance()) + (forward ? 1 : -1),
        )
      }
    }
    let startX = 0,
      startY = 0
    const start = (e: TouchEvent) => {
      movingUntil.current = 0
      startX = e.touches[0].clientX
      startY = e.touches[0].clientY
    }
    const finish = (e: TouchEvent) => {
      if (lock.current || path.p < first - 0.3 || path.p > last + 0.3) return
      const dx = startX - e.changedTouches[0].clientX
      if (Math.abs(dx) > 44 && Math.abs(dx) > 1.5 * Math.abs(startY - e.changedTouches[0].clientY))
        jump(Math.round(path.p) + Math.sign(dx))
    }
    window.addEventListener('pointerdown', down)
    window.addEventListener('pointerup', release)
    window.addEventListener('pointercancel', release)
    window.addEventListener('pointermove', move)
    document.addEventListener('pointerleave', leave)
    window.addEventListener('keydown', keydown)
    window.addEventListener('touchstart', start, { passive: true })
    window.addEventListener('touchend', finish, { passive: true })
    return () => {
      clearTimeout(idle)
      window.removeEventListener('resize', layout)
      window.removeEventListener('wheel', wheel)
      window.removeEventListener('pointerdown', down)
      window.removeEventListener('pointerup', release)
      window.removeEventListener('pointercancel', release)
      window.removeEventListener('pointermove', move)
      document.removeEventListener('pointerleave', leave)
      window.removeEventListener('keydown', keydown)
      window.removeEventListener('touchstart', start)
      window.removeEventListener('touchend', finish)
      trigger.kill()
      gsap.ticker.remove(tick)
      lenis?.destroy()
      smoothScroll.current = null
    }
  }, [path, jump, simple, paused])
  useEffect(() => {
    lock.current = blocked
    const lenis = smoothScroll.current
    if (blocked) {
      lenis?.stop()
      document.documentElement.style.overflow = 'hidden'
    } else {
      document.documentElement.style.overflow = ''
      lenis?.start()
    }
    return () => {
      document.documentElement.style.overflow = ''
    }
  }, [blocked, paused, simple])
  const toggle = () => {
    if (paused && simple && graphics.current) {
      render(false)
      setSimple(false)
    }
    pause(!paused)
  }
  return { step, path, paused, simple, jump, toggle, fail, loaded, ready, rendered }
}
