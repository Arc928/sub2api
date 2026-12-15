import { afterEach, describe, expect, it, vi } from 'vitest'
import router from '@/router'

describe('home section navigation', () => {
  afterEach(() => {
    document.querySelector('.landing')?.remove()
    vi.unstubAllGlobals()
  })

  it('uses the requested section and its header offset even if the previous anchor was at the top', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: false }))
    const home = document.createElement('main')
    home.className = 'landing'
    const section = document.createElement('section')
    section.id = 'usage'
    section.style.scrollMarginTop = '78px'
    home.append(section)
    document.body.append(home)
    const target = router.resolve('/home#usage')
    const from = router.resolve('/home#overview')
    const scroll = router.options.scrollBehavior!
    expect(await scroll(target, from, { left: 0, top: 0 })).toEqual({ el: section, top: 78, behavior: 'smooth' })
    expect(await scroll(target, router.resolve('/login'), null)).toEqual({ el: section, top: 78, behavior: 'instant' })
  })

  it('preserves history positions on other routes', async () => {
    const saved = { left: 0, top: 420 }
    const scroll = router.options.scrollBehavior!
    expect(await scroll(router.resolve('/login'), router.resolve('/home'), saved)).toEqual(saved)
  })
})
