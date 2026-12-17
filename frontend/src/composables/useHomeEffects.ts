import { watch, type Ref } from 'vue'

const layerKinds = ['fluid', 'particles'] as const
type Layer = typeof layerKinds[number]
type Effect = { frame: (time: number) => void; dispose: () => void }
type LayerState = { canvas: HTMLCanvasElement; visible: boolean; started?: boolean; effect?: Effect }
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
  watch(fluidCanvas, (fluid, _previous, onCleanup) => {
    if (!fluid) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    const compact = window.matchMedia('(max-width: 767px), (pointer: coarse)')
    // Desktop auth pages reduce resolution, not pointer responsiveness.
    const fluidFps = compact.matches ? 20 : 30
    const observesVisibility = typeof IntersectionObserver !== 'undefined'
    const fluidLayer: LayerState = { canvas: fluid, visible: !observesVisibility }
    const layers: Record<Layer, LayerState | null> = { fluid: fluidLayer, particles: null }
    let disposed = false
    let contextLost = false
    let raf: number | undefined
    let lastTime: number | undefined
    let fluidTime = 0
    let lastFluidTick = -1
    let particleTime = 0

    // Ignore pauses, but let the fluid catch up on slow frames. Particles
    // still limit their simulation step to avoid jumping between patterns.
    function frame(now: number) {
      const delta = lastTime == null ? 0 : now - lastTime
      lastTime = now
      raf = requestAnimationFrame(frame)
      fluidTime += delta
      particleTime += Math.min(delta, 50)
      // Allow for sub-millisecond rounding of animation frame timestamps.
      const tick = Math.floor((fluidTime + 0.5) * fluidFps / 1000)
      if (fluidLayer.visible && fluidLayer.effect && tick !== lastFluidTick) {
        lastFluidTick = tick
        fluidLayer.effect.frame(fluidTime)
      }
      const particles = layers.particles
      if (particles?.visible) particles.effect?.frame(particleTime)
    }

    function pause() {
      if (raf != null) cancelAnimationFrame(raf)
      raf = undefined
      lastTime = undefined
    }

    function canAnimate(kind: Layer, layer: LayerState) {
      return !disposed && !reduced.matches && !document.hidden && layer.visible
        && !(kind === 'fluid' && contextLost)
    }

    function update() {
      let active = false
      for (const kind of layerKinds) {
        const layer = layers[kind]
        if (!layer || !canAnimate(kind, layer)) continue
        if (!layer.started) void start(kind, layer)
        if (layer.effect) active = true
      }
      if (!active) return pause()
      if (raf == null) raf = requestAnimationFrame(frame)
    }

    async function start(kind: Layer, layer: LayerState) {
      layer.started = true
      try {
        if (kind === 'particles') {
          // Keep the static logo when vendor icons are unavailable.
          await loadScript('/fluid/vendor-svgs.js?v=2').catch(() => undefined)
        }
        await loadScript(kind === 'fluid' ? '/fluid/fluid-bg.js?v=3' : '/fluid/particle-bg.js?v=8')
        if (layers[kind] !== layer || !canAnimate(kind, layer)) {
          layer.started = false
          return
        }
        if (layer.effect) return
        layer.effect = (window as EffectWindow).Sub2APIHomeEffects?.[kind]?.(layer.canvas, lightweight || compact.matches)
        update()
      } catch (error) {
        console.warn(`[home] ${kind} effect unavailable`, error)
      }
    }

    function loseContext(event: Event) {
      event.preventDefault()
      contextLost = true
      fluidLayer.effect?.dispose()
      fluidLayer.effect = undefined
      fluidLayer.started = false
      update()
    }
    function restoreContext() {
      contextLost = false
      update()
    }
    const observer = observesVisibility ? new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const layer = entry.target === fluid ? fluidLayer : layers.particles
        if (layer && layer.canvas === entry.target) layer.visible = entry.isIntersecting
      }
      update()
    }) : null
    observer?.observe(fluid)

    // The foreground canvas can arrive later without replacing the fluid or its clock.
    const stopParticles = watch(particleCanvas, (canvas) => {
      const previous = layers.particles
      if (previous) {
        observer?.unobserve(previous.canvas)
        previous.effect?.dispose()
      }
      layers.particles = canvas ? { canvas, visible: !observesVisibility } : null
      if (canvas) observer?.observe(canvas)
      update()
    }, { immediate: true, flush: 'post' })
    document.addEventListener('visibilitychange', update)
    reduced.addEventListener?.('change', update)
    fluid.addEventListener('webglcontextlost', loseContext)
    fluid.addEventListener('webglcontextrestored', restoreContext)
    onCleanup(() => {
      disposed = true
      stopParticles()
      observer?.disconnect()
      document.removeEventListener('visibilitychange', update)
      reduced.removeEventListener?.('change', update)
      fluid.removeEventListener('webglcontextlost', loseContext)
      fluid.removeEventListener('webglcontextrestored', restoreContext)
      pause()
      fluidLayer.effect?.dispose()
      layers.particles?.effect?.dispose()
    })
  }, { flush: 'post' })
}
