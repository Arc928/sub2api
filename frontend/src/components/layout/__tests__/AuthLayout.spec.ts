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

function mountLayout(fullPage = true) {
  return mount(AuthLayout, {
    props: { entry: fullPage ? 'login' : undefined },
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
  it('keeps the form and branding without loading animations when motion is reduced', async () => {
    vi.stubGlobal('matchMedia', () => Object.assign(new EventTarget(), { matches: true }))
    const wrapper = mountLayout()
    await flushPromises()
    expect(wrapper.get('main form').exists()).toBe(true)
    expect(wrapper.get('main a[href="/register"]').text()).toBe('Register')
    expect(wrapper.get('header img').attributes('src')).toBe(settings.siteLogo)
    expect(wrapper.get('header').text()).toContain(settings.siteName)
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
    vi.stubGlobal('matchMedia', () => Object.assign(new EventTarget(), { matches: false }))
    vi.stubGlobal('IntersectionObserver', undefined)
    vi.stubGlobal('requestAnimationFrame', () => 1)
    const dispose = vi.fn()
    const fluid = vi.fn(() => ({ frame: vi.fn(), dispose }))
    vi.stubGlobal('Sub2APIHomeEffects', { fluid })
    const wrapper = mountLayout()
    await flushPromises()
    const canvas = wrapper.get('canvas.fluid-bg')
    const script = document.querySelector('script[src^="/fluid/fluid-bg.js"]')
    script!.dispatchEvent(new Event('load'))
    await flushPromises()
    expect(fluid).toHaveBeenCalledWith(canvas.element, true)
    expect(document.querySelector('script[src^="/fluid/particle-bg.js"]')).toBeNull()
    wrapper.unmount()
    expect(dispose).toHaveBeenCalledOnce()
  })
})
