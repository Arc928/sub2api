import { effectScope, nextTick, ref } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises } from '@vue/test-utils'

describe('home effect lifecycle', () => {
  let scope: ReturnType<typeof effectScope>
  const fluidCleanup = vi.fn()
  const particleCleanup = vi.fn()
  const fluidFrame = vi.fn()
  const particleFrame = vi.fn()
  const fluid = vi.fn(() => ({ frame: fluidFrame, dispose: fluidCleanup }))
  const particles = vi.fn(() => ({ frame: particleFrame, dispose: particleCleanup }))
  let motion: EventTarget & { matches: boolean }
  let setInView: (visible: boolean, canvas?: Element) => void
  const disconnect = vi.fn()
  const schedule = vi.fn((_frame: FrameRequestCallback) => 1)
  const cancel = vi.fn()

  beforeEach(() => {
    vi.resetModules()
    vi.clearAllMocks()
    motion = Object.assign(new EventTarget(), { matches: false })
    vi.stubGlobal('matchMedia', (query: string) => query.includes('reduced-motion') ? motion : { matches: false })
    vi.stubGlobal('IntersectionObserver', class {
      targets: Element[] = []
      constructor(callback: (entries: { isIntersecting: boolean; target: Element }[]) => void) {
        setInView = (isIntersecting, canvas) => callback(
          (canvas ? [canvas] : this.targets).map(target => ({ target, isIntersecting })),
        )
      }
      observe(canvas: Element) {
        this.targets.push(canvas)
        setInView(true, canvas)
      }
      unobserve(canvas: Element) {
        this.targets = this.targets.filter(target => target !== canvas)
      }
      disconnect = disconnect
    })
    vi.stubGlobal('requestAnimationFrame', schedule)
    vi.stubGlobal('cancelAnimationFrame', cancel)
    Object.assign(window, { Sub2APIHomeEffects: { fluid, particles } })
    scope = effectScope()
  })

  afterEach(() => {
    scope.stop()
    document.querySelectorAll('script[src^="/fluid/"]').forEach(script => script.remove())
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  async function mountEffects(lightweight = false, withParticles = true) {
    const { useHomeEffects } = await import('../useHomeEffects')
    const fluidCanvas = ref<HTMLCanvasElement | null>(null)
    const particleCanvas = ref<HTMLCanvasElement | null>(null)
    scope.run(() => useHomeEffects(fluidCanvas, particleCanvas, lightweight))
    fluidCanvas.value = document.createElement('canvas')
    if (withParticles) particleCanvas.value = document.createElement('canvas')
    await nextTick()
    return { fluidCanvas, particleCanvas }
  }

  async function finishScript(name: string, event = 'load') {
    const script = document.querySelector(`script[src^="/fluid/${name}.js"]`)
    expect(script).not.toBeNull()
    script!.dispatchEvent(new Event(event))
    await flushPromises()
  }

  async function loadAll() {
    await finishScript('fluid-bg')
    await finishScript('vendor-svgs')
    await finishScript('particle-bg')
  }

  it('starts fluid without particle assets and keeps it running when particles appear', async () => {
    const { fluidCanvas, particleCanvas } = await mountEffects(true, false)
    await finishScript('fluid-bg')

    expect(fluid).toHaveBeenCalledWith(fluidCanvas.value, true)
    expect(document.querySelector('script[src^="/fluid/vendor-svgs.js"]')).toBeNull()
    expect(document.querySelector('script[src^="/fluid/particle-bg.js"]')).toBeNull()
    expect(schedule).toHaveBeenCalledOnce()

    particleCanvas.value = document.createElement('canvas')
    await nextTick()
    await finishScript('vendor-svgs')
    await finishScript('particle-bg')

    expect(particles).toHaveBeenCalledWith(particleCanvas.value, true)
    expect(fluid).toHaveBeenCalledOnce()
    expect(fluidCleanup).not.toHaveBeenCalled()
    expect(schedule).toHaveBeenCalledOnce()
  })

  it('restarts replaced particles without disposing the fluid', async () => {
    const refs = await mountEffects()
    await loadAll()
    const replacement = document.createElement('canvas')
    refs.particleCanvas.value = replacement
    await flushPromises()

    expect(fluidCleanup).not.toHaveBeenCalled()
    expect(particleCleanup).toHaveBeenCalledOnce()
    expect(particles).toHaveBeenLastCalledWith(replacement, false)
    expect(document.querySelectorAll('script[src^="/fluid/"]')).toHaveLength(3)
    scope.stop()
    expect(fluidCleanup).toHaveBeenCalledOnce()
    expect(particleCleanup).toHaveBeenCalledTimes(2)
  })

  it('does not start a stale animation after leaving while scripts load', async () => {
    await mountEffects()
    scope.stop()
    await loadAll()
    expect(fluid).not.toHaveBeenCalled()
    expect(particles).not.toHaveBeenCalled()
  })

  it('defers initialization when the hero leaves view while scripts are loading', async () => {
    await mountEffects()
    setInView(false)
    await loadAll()
    expect(fluid).not.toHaveBeenCalled()
    expect(particles).not.toHaveBeenCalled()
    setInView(true)
    await flushPromises()
    expect(fluid).toHaveBeenCalledOnce()
    expect(particles).toHaveBeenCalledOnce()
  })

  it('keeps particles working when the fluid and optional vendor assets fail', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const refs = await mountEffects()
    await finishScript('fluid-bg', 'error')
    await finishScript('vendor-svgs', 'error')
    await finishScript('particle-bg')
    expect(fluid).not.toHaveBeenCalled()
    expect(particles).toHaveBeenCalledWith(refs.particleCanvas.value, false)
  })

  it('avoids downloads in reduced motion and respects live preference changes', async () => {
    motion.matches = true
    await mountEffects()
    expect(document.querySelector('script[src^="/fluid/"]')).toBeNull()
    motion.matches = false
    motion.dispatchEvent(new Event('change'))
    await loadAll()
    expect(schedule).toHaveBeenCalledOnce()
    motion.matches = true
    motion.dispatchEvent(new Event('change'))
    expect(cancel).toHaveBeenCalledOnce()
    scope.stop()
    motion.matches = false
    motion.dispatchEvent(new Event('change'))
    expect(schedule).toHaveBeenCalledOnce()
    expect(disconnect).toHaveBeenCalledOnce()
  })

  it.each([
    { lightweight: false, compact: false, fps: 30 },
    { lightweight: true, compact: false, fps: 30 },
    { lightweight: true, compact: true, fps: 20 },
  ])('paces fluid independently of resolution (lightweight=$lightweight, compact=$compact)', async ({ lightweight, compact, fps }) => {
    vi.stubGlobal('matchMedia', (query: string) => query.includes('reduced-motion') ? motion : { matches: compact })
    await mountEffects(lightweight, false)
    await finishScript('fluid-bg')

    for (let i = 0; i < 60; i++) schedule.mock.calls[i][0](Math.round(i * 1000 / 60))
    expect(fluidFrame).toHaveBeenCalledTimes(fps)
  })

  it('accounts for a dropped frame without replaying missed fluid updates', async () => {
    await mountEffects(true, false)
    await finishScript('fluid-bg')
    schedule.mock.calls[0][0](100)
    schedule.mock.calls[1][0](116)
    schedule.mock.calls[2][0](200)
    expect(fluidFrame.mock.calls).toEqual([[0], [100]])
  })

  it('keeps the fixed fluid running while the hero particles scroll off screen', async () => {
    const { particleCanvas } = await mountEffects()
    await loadAll()
    schedule.mock.calls[0][0](100)
    setInView(false, particleCanvas.value!)
    schedule.mock.calls[1][0](134)
    expect(fluidFrame).toHaveBeenLastCalledWith(34)
    expect(particleFrame).toHaveBeenCalledOnce()
    expect(cancel).not.toHaveBeenCalled()
    setInView(true, particleCanvas.value!)
    schedule.mock.calls[2][0](168)
    expect(particleFrame).toHaveBeenLastCalledWith(68)
  })

  it('pauses both layers offscreen or in a hidden tab and resumes without a clock jump', async () => {
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(false)
    await mountEffects()
    await loadAll()
    schedule.mock.calls[0][0](100)
    schedule.mock.calls[1][0](134)
    expect(fluidFrame).toHaveBeenLastCalledWith(34)
    setInView(false)
    expect(cancel).toHaveBeenCalledOnce()
    hidden.mockReturnValue(true)
    document.dispatchEvent(new Event('visibilitychange'))
    setInView(true)
    expect(schedule).toHaveBeenCalledTimes(3)
    hidden.mockReturnValue(false)
    document.dispatchEvent(new Event('visibilitychange'))
    schedule.mock.calls[3][0](20000)
    expect(particleFrame).toHaveBeenLastCalledWith(34)
    schedule.mock.calls[4][0](20034)
    expect(fluidFrame).toHaveBeenLastCalledWith(68)
    expect(fluid).toHaveBeenCalledOnce()
    expect(particles).toHaveBeenCalledOnce()
  })

  it('restores only the WebGL layer, keeping the lightweight profile on auth pages', async () => {
    const { fluidCanvas, particleCanvas } = await mountEffects(true)
    await loadAll()
    const canvas = fluidCanvas.value!
    expect(particles).toHaveBeenCalledWith(particleCanvas.value, true)
    const lost = new Event('webglcontextlost', { cancelable: true })
    canvas.dispatchEvent(lost)
    expect(lost.defaultPrevented).toBe(true)
    expect(fluidCleanup).toHaveBeenCalledOnce()
    canvas.dispatchEvent(new Event('webglcontextrestored'))
    await flushPromises()
    expect(fluid).toHaveBeenCalledTimes(2)
    expect(fluid).toHaveBeenLastCalledWith(canvas, true)
    expect(particles).toHaveBeenCalledOnce()
    expect(particleCleanup).not.toHaveBeenCalled()
  })
})
