import { flushPromises, mount, RouterLinkStub } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import AuthLayout from '../AuthLayout.vue'

const settings = {
  siteName: 'Example',
  siteLogo: '/custom.svg',
  cachedPublicSettings: { site_subtitle: 'Custom tagline' },
  backendModeEnabled: false,
  publicSettingsLoaded: true,
  fetchPublicSettings: vi.fn()
}

vi.mock('@/stores', () => ({ useAppStore: () => settings }))
vi.mock('vue-i18n', async (importOriginal) => ({
  ...await importOriginal<typeof import('vue-i18n')>(),
  useI18n: () => ({ t: (key: string) => key })
}))

function mountLayout(homeBackground = true) {
  return mount(AuthLayout, {
    props: { homeBackground },
    slots: { default: '<form />', footer: '<a href="/register">Register</a>' },
    global: { stubs: { LocaleSwitcher: true, RouterLink: RouterLinkStub } }
  })
}

afterEach(() => {
  settings.backendModeEnabled = false
  vi.unstubAllGlobals()
  document.querySelectorAll('script[src^="/fluid/"]').forEach(script => script.remove())
})

describe('AuthLayout', () => {
  it('keeps the form, custom branding and fallback logo when motion is reduced', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }))
    const wrapper = mountLayout()
    await flushPromises()
    expect(wrapper.get('main form').exists()).toBe(true)
    expect(wrapper.get('main a').attributes('href')).toBe('/register')
    expect(wrapper.get('header img').attributes('src')).toBe(settings.siteLogo)
    expect(wrapper.get('canvas[data-auth-art] + img').attributes('src')).toBe(settings.siteLogo)
    expect(wrapper.get('main').text()).toContain('Custom tagline')
    expect(document.querySelector('script[src^="/fluid/"]')).toBeNull()
    wrapper.unmount()
  })

  it('omits home navigation in backend mode', () => {
    settings.backendModeEnabled = true
    const wrapper = mountLayout()
    expect(wrapper.get('header').text()).toContain(settings.siteName)
    expect(wrapper.findAllComponents(RouterLinkStub)).toHaveLength(0)
    wrapper.unmount()
  })

  it('does not load the background on callback screens', () => {
    const wrapper = mountLayout(false)
    expect(wrapper.find('canvas').exists()).toBe(false)
    expect(wrapper.find('form').exists()).toBe(true)
    wrapper.unmount()
  })

  it('starts the lightweight effect on the visible auth canvas and cleans up on exit', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: false }))
    vi.stubGlobal('IntersectionObserver', undefined)
    vi.stubGlobal('requestAnimationFrame', () => 1)
    const dispose = vi.fn()
    const particles = vi.fn(() => ({ frame: vi.fn(), dispose }))
    vi.stubGlobal('Sub2APIHomeEffects', { particles })
    const wrapper = mountLayout()
    await flushPromises()
    const canvas = wrapper.get('canvas[data-auth-art]')
    expect(canvas.attributes('data-patterns')).toBe('ai openai grok')
    expect(wrapper.findAll('canvas')).toHaveLength(2)
    for (const script of ['vendor-svgs', 'particle-bg']) {
      const node = document.querySelector(`script[src^="/fluid/${script}.js"]`)
      expect(node).not.toBeNull()
      node!.dispatchEvent(new Event('load'))
      await flushPromises()
    }
    expect(particles).toHaveBeenCalledWith(canvas.element, true)
    wrapper.unmount()
    expect(dispose).toHaveBeenCalledOnce()
  })
})
