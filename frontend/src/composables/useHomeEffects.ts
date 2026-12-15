import { watch, type Ref } from 'vue'

type Layer = 'fluid' | 'particles'
type Effect = { frame: (time: number) => void; dispose: () => void }
type Factory = (canvas: HTMLCanvasElement, lightweight: boolean) => Effect | undefined
type EffectWindow = Window & { Sub2APIHomeEffects?: Partial<Record<Layer, Factory>> }
const scripts = new Map<string, Promise<void>>()

function loadScript(src: string): Promise<void> {
  const existing = scripts.get(src)
  if (existing) return existing
  const request = new Promise<void>((resolve, reject) => {
    const script = document.createElement('script')
    script.src = src
    script.onload = () => resolve()
    script.onerror = () => {
      script.remove()
      scripts.delete(src)
      reject(new Error(`Failed to load ${src}`))
    }
    document.body.appendChild(script)
  })
  scripts.set(src, request)
  return request
}

export function useHomeEffects(
  fluidCanvas: Ref<HTMLCanvasElement | null>,
  particleCanvas: Ref<HTMLCanvasElement | null>,
  lightweight = false,
) {
  // Watch the actual canvases: navigation and template hot reload can replace them.
  watch([fluidCanvas, particleCanvas], ([fluid, particles], _previous, onCleanup) => {
    if (!fluid || !particles) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    const compact = window.matchMedia('(max-width: 767px), (pointer: coarse)')
    const canvases = { fluid, particles }
    const effects: Partial<Record<Layer, Effect>> = {}
    const started = new Set<Layer>()
    let disposed = false
    const visible = {
      fluid: typeof IntersectionObserver === 'undefined',
      particles: typeof IntersectionObserver === 'undefined',
    }
    let contextLost = false
    let raf: number | undefined
    let lastTime: number | undefined
    let elapsed = 0

    // Both layers share one clock. Pausing also stops pattern changes and
    // avoids recompiling the WebGL programs every time the hero scrolls away.
    function frame(now: number) {
      if (lastTime != null) elapsed += Math.min(now - lastTime, 50)
      lastTime = now
      raf = requestAnimationFrame(frame)
      if (visible.fluid) effects.fluid?.frame(elapsed)
      if (visible.particles) effects.particles?.frame(elapsed)
    }

    function pause() {
      if (raf != null) cancelAnimationFrame(raf)
      raf = undefined
      lastTime = undefined
    }

    function canAnimate(kind: Layer) {
      return !disposed && !reduced.matches && !document.hidden && visible[kind]
        && !(kind === 'fluid' && contextLost)
    }

    function update() {
      let active = false
      for (const kind of ['fluid', 'particles'] as const) {
        if (!canAnimate(kind)) continue
        if (!started.has(kind)) void start(kind)
        if (effects[kind]) active = true
      }
      if (!active) return pause()
      if (raf == null) raf = requestAnimationFrame(frame)
    }

    async function start(kind: Layer) {
      started.add(kind)
      try {
        if (kind === 'particles') {
          // Auth pages can still show the AI pattern when vendor icons are unavailable.
          await loadScript('/fluid/vendor-svgs.js?v=2').catch(() => undefined)
        }
        await loadScript(kind === 'fluid' ? '/fluid/fluid-bg.js?v=2' : '/fluid/particle-bg.js?v=6')
        if (!canAnimate(kind)) {
          started.delete(kind)
          return
        }
        if (effects[kind]) return
        effects[kind] = (window as EffectWindow).Sub2APIHomeEffects?.[kind]?.(canvases[kind], lightweight || compact.matches)
        update()
      } catch (error) {
        console.warn(`[home] ${kind} effect unavailable`, error)
      }
    }

    function loseContext(event: Event) {
      event.preventDefault()
      contextLost = true
      effects.fluid?.dispose()
      delete effects.fluid
      started.delete('fluid')
      update()
    }
    function restoreContext() {
      contextLost = false
      update()
    }
    const observer = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver((entries) => {
      for (const entry of entries) {
        visible[entry.target === fluid ? 'fluid' : 'particles'] = entry.isIntersecting
      }
      update()
    })
    observer?.observe(fluid)
    observer?.observe(particles)
    document.addEventListener('visibilitychange', update)
    reduced.addEventListener?.('change', update)
    fluid.addEventListener('webglcontextlost', loseContext)
    fluid.addEventListener('webglcontextrestored', restoreContext)
    update()
    onCleanup(() => {
      disposed = true
      observer?.disconnect()
      document.removeEventListener('visibilitychange', update)
      reduced.removeEventListener?.('change', update)
      fluid.removeEventListener('webglcontextlost', loseContext)
      fluid.removeEventListener('webglcontextrestored', restoreContext)
      pause()
      effects.fluid?.dispose()
      effects.particles?.dispose()
    })
  }, { flush: 'post' })
}
