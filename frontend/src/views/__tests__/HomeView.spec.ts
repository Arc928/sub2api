import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount, RouterLinkStub } from '@vue/test-utils'

import HomeSectionNav from '@/components/home/HomeSectionNav.vue'
import HomeView from '../HomeView.vue'

const { appStore, authStore } = vi.hoisted(() => ({
  appStore: {
    cachedPublicSettings: {} as Record<string, unknown>,
    siteName: 'Fallback site',
    siteLogo: '',
    docUrl: '',
    publicSettingsLoaded: true,
    fetchPublicSettings: vi.fn(),
    showSuccess: vi.fn(),
  },
  authStore: {
    isAuthenticated: false,
    isAdmin: false,
    user: null as { email?: string } | null,
    checkAuth: vi.fn(),
  },
}))

vi.mock('@/stores', () => ({
  useAppStore: () => appStore,
  useAuthStore: () => authStore,
}))

vi.mock('@/stores/app', () => ({
  useAppStore: () => appStore,
}))

vi.mock('vue-i18n', async (importOriginal) => {
  const actual = await importOriginal<typeof import('vue-i18n')>()
  return {
    ...actual,
    useI18n: () => ({ t: (key: string) => key }),
  }
})

function mountHome(settings: Record<string, unknown> = {}) {
  appStore.cachedPublicSettings = {
    site_name: 'Test site',
    site_subtitle: 'Test subtitle',
    ...settings,
  }

  return mount(HomeView, {
    global: {
      stubs: {
        RouterLink: RouterLinkStub,
        LocaleSwitcher: { template: '<div data-testid="locale-switcher" />' },
        Icon: { template: '<span data-testid="icon" />' },
      },
    },
  })
}

function homeDestination(wrapper: ReturnType<typeof mountHome>) {
  return wrapper.get('[data-testid="home-page"]').findComponent(RouterLinkStub).props('to')
}

function modelPlazaDestination(wrapper: ReturnType<typeof mountHome>) {
  return wrapper
    .findAllComponents(RouterLinkStub)
    .find((link) => link.props('to') === '/model-plaza')
    ?.props('to')
}

describe('HomeView', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  beforeEach(() => {
    authStore.isAuthenticated = false
    authStore.isAdmin = false
    authStore.user = null
    authStore.checkAuth.mockClear()
    appStore.fetchPublicSettings.mockClear()
    localStorage.clear()
    document.documentElement.classList.remove('dark')
    const matchMedia = window.matchMedia
    vi.stubGlobal('matchMedia', (query: string) => ({ ...matchMedia(query), matches: false }))
  })

  it('renders custom HTML ahead of the built-in home', () => {
    const wrapper = mountHome({
      compact_home_enabled: true,
      home_content: '<section id="custom-home">Custom home</section>',
    })

    expect(wrapper.get('#custom-home').text()).toBe('Custom home')
    expect(wrapper.find('[data-testid="home-page"]').exists()).toBe(false)
    expect(document.documentElement.classList.contains('dark')).toBe(false)
  })

  it('renders custom URL content ahead of the built-in home', () => {
    const wrapper = mountHome({
      compact_home_enabled: true,
      home_content: ' https://example.com/home ',
    })

    expect(wrapper.get('iframe').attributes('src')).toBe('https://example.com/home')
    expect(wrapper.find('[data-testid="home-page"]').exists()).toBe(false)
  })

  it('treats whitespace-only custom content as empty and selects the built-in home', () => {
    const wrapper = mountHome({ compact_home_enabled: true, home_content: ' \n\t ' })

    expect(wrapper.get('[data-testid="home-page"]').text()).toContain('Test site')
  })

  it.each([undefined, false, true])('renders the built-in home regardless of the legacy setting (%s)', (enabled) => {
    const settings = enabled === undefined ? {} : { compact_home_enabled: enabled }
    const wrapper = mountHome(settings)

    expect(wrapper.get('[data-testid="home-page"]').text()).toContain('Test site')
    expect(wrapper.find('.tui-window').exists()).toBe(false)
  })

  it('links unauthenticated visitors to login', () => {
    expect(homeDestination(mountHome({ compact_home_enabled: true }))).toBe('/login')
  })

  it('links the section navigation to each part of the guide in order', () => {
    const wrapper = mountHome()
    const destinations = wrapper.findAll('nav[aria-label="home.guide.nav"] a').map(a => a.attributes('href'))
    expect(destinations).toEqual(['#overview', '#quickstart', '#routing', '#usage', '#capabilities', '#steps', '#finish'])
    destinations.forEach(id => expect(wrapper.find(id).exists()).toBe(true))
    expect(wrapper.findAll('#usage details')).toHaveLength(5)
    expect(wrapper.get('#usage').text()).toContain('home.guide.usage.sample')
    expect(wrapper.findAll('#capabilities h3')).toHaveLength(6)
    expect(wrapper.findAll('#steps h3')).toHaveLength(3)
  })

  it('highlights the same location in the header and section navigation', async () => {
    const wrapper = mountHome()
    const nav = wrapper.getComponent(HomeSectionNav)
    const current = 'a[aria-current="location"]'
    expect(nav.get(current).attributes('href')).toBe('#overview')
    expect(wrapper.find('#home-menu ' + current).exists()).toBe(false)

    nav.vm.$emit('change', 'usage')
    await flushPromises()
    expect(nav.get(current).attributes('href')).toBe('#usage')
    expect(wrapper.get('#home-menu ' + current).attributes('href')).toBe('#usage')
    wrapper.unmount()
  })

  it('shares one fluid background across sections and keeps particles inside the overview', () => {
    const wrapper = mountHome()
    expect(wrapper.find('.landing-backdrop.fixed canvas.fluid-bg').exists()).toBe(true)
    expect(wrapper.find('#overview canvas[data-orbit]').exists()).toBe(true)
    expect(wrapper.findAll('canvas.fluid-bg')).toHaveLength(1)
    expect(wrapper.findAll('canvas[data-orbit]')).toHaveLength(1)
  })

  it('collapses the mobile menu when a section is selected', async () => {
    const wrapper = mountHome()
    const toggle = wrapper.get('[aria-controls="home-menu"]')
    await toggle.trigger('click')
    expect(toggle.attributes('aria-expanded')).toBe('true')
    await wrapper.get('#home-menu a[href="#routing"]').trigger('click')
    expect(toggle.attributes('aria-expanded')).toBe('false')
  })

  it('switches and copies examples using the correct gateway path for each client', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal('isSecureContext', true)
    vi.stubGlobal('navigator', { clipboard: { writeText } })
    const wrapper = mountHome({ api_base_url: 'https://example.test/proxy/v1/' })
    await flushPromises()
    const url = 'https://example.test/proxy/v1'
    const examples = {
      'Claude Code': ["ANTHROPIC_BASE_URL='https://example.test/proxy'", 'ANTHROPIC_AUTH_TOKEN'],
      Codex: [`base_url = "${url}"`, 'wire_api = "responses"'],
      DSH: [`baseURL: "${url}"`, 'api: openai-completions', 'apiKeyEnv: GATEWAY_API_KEY'],
      Grok: [`base_url = "${url}"`, 'api_backend = "responses"', 'env_key = "XAI_API_KEY"'],
      OMP: [`baseUrl: "${url}"`, 'api: openai-responses', 'apiKey: GATEWAY_API_KEY'],
      OpenCode: [`"baseURL": "${url}"`, '{env:GATEWAY_API_KEY}']
    }
    for (const [name, fields] of Object.entries(examples)) {
      await wrapper.get(`#quickstart [role="tab"][aria-label="${name}"]`).trigger('click')
      const code = wrapper.get('#quickstart code').text()
      for (const field of fields) expect(code).toContain(field)
      await wrapper.get('#quickstart .copy').trigger('click')
      await flushPromises()
      expect(writeText).toHaveBeenLastCalledWith(code)
    }
    const config = JSON.parse(wrapper.get('#quickstart code').text())
    expect(config.provider.openai.options.baseURL).toBe(url)
    wrapper.unmount()
  })

  it.each([true, false])('respects registration, payment and navigation settings (%s)', enabled => {
    const wrapper = mountHome({
      registration_enabled: enabled,
      payment_enabled: enabled,
      channel_monitor_enabled: enabled,
      affiliate_enabled: enabled,
    })
    const links = wrapper.findAllComponents(RouterLinkStub).map(link => link.props('to'))
    for (const path of ['/register', '/monitor', '/affiliate']) {
      expect(links.includes(path)).toBe(enabled)
    }
    expect(wrapper.get('#steps').text()).toContain(enabled ? 'home.guide.steps.fund' : 'home.guide.steps.key')
    expect(wrapper.get('#capabilities').text()).toContain(enabled ? 'home.guide.capabilities.payments' : 'home.guide.capabilities.billing')
  })

  it('links authenticated users to their dashboard', () => {
    authStore.isAuthenticated = true

    expect(homeDestination(mountHome({ compact_home_enabled: true }))).toBe('/dashboard')
  })

  it('links administrators to the admin dashboard', () => {
    authStore.isAuthenticated = true
    authStore.isAdmin = true

    const wrapper = mountHome({ compact_home_enabled: true })
    expect(homeDestination(wrapper)).toBe('/admin/dashboard')
    expect(authStore.checkAuth).toHaveBeenCalledOnce()
    expect(appStore.fetchPublicSettings).not.toHaveBeenCalled()
  })

  it('shows the model plaza link to anonymous visitors when public access is enabled', () => {
    const wrapper = mountHome({
      compact_home_enabled: true,
      model_plaza_enabled: true,
      model_plaza_require_auth: false,
    })

    expect(modelPlazaDestination(wrapper)).toBe('/model-plaza')
  })

  it('hides the model plaza link from anonymous visitors when sign-in is required', () => {
    const wrapper = mountHome({
      compact_home_enabled: true,
      model_plaza_enabled: true,
      model_plaza_require_auth: true,
    })

    expect(modelPlazaDestination(wrapper)).toBeUndefined()
  })

  it('shows the model plaza link to authenticated visitors when sign-in is required', () => {
    authStore.isAuthenticated = true

    const wrapper = mountHome({
      compact_home_enabled: true,
      model_plaza_enabled: true,
      model_plaza_require_auth: true,
    })

    expect(modelPlazaDestination(wrapper)).toBe('/model-plaza')
  })

  it('hides the model plaza link when the feature is disabled', () => {
    const wrapper = mountHome({
      compact_home_enabled: true,
      model_plaza_enabled: false,
      model_plaza_require_auth: false,
    })

    expect(modelPlazaDestination(wrapper)).toBeUndefined()
  })

  it.each([
    ['https://api.example.test', 'https://api.example.test/v1'],
    [' https://api.example.test/proxy/ ', 'https://api.example.test/proxy/v1'],
    ['https://api.example.test/proxy/v1/', 'https://api.example.test/proxy/v1'],
    ['/gateway/v1', `${window.location.origin}/gateway/v1`],
    ['', `${window.location.origin}/v1`],
    ['javascript:alert(1)', `${window.location.origin}/v1`],
  ])('uses the configured API base or the current origin for %s', (apiBaseUrl, expected) => {
    const wrapper = mountHome({ api_base_url: apiBaseUrl })
    expect(wrapper.get('[data-home-endpoint] .address').attributes('title')).toBe(expected)
  })

  it('falls back to the configured base when all custom endpoints are invalid', () => {
    const wrapper = mountHome({
      api_base_url: 'https://api.example.test',
      custom_endpoints: [
        { name: 'Blank', endpoint: '   ' },
        { name: 'Unsafe', endpoint: 'javascript:alert(1)' },
        { name: 'Private', endpoint: 'https://user:password@api.example.test' },
      ],
    })
    expect(wrapper.findAll('[data-home-endpoint] li')).toHaveLength(1)
    expect(wrapper.get('[data-home-endpoint] li').text()).toContain('https://api.example.test/v1')
  })

  it('measures only the selected custom endpoint and shows timing for opaque responses', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ type: 'opaque', ok: false, status: 0 })
    vi.stubGlobal('fetch', fetchMock)
    const wrapper = mountHome({
      api_base_url: 'https://default.example.test',
      custom_endpoints: [
        { name: 'Primary', endpoint: 'https://api.example.test/custom', description: '' },
        { name: 'Invalid', endpoint: 'data:text/plain,invalid', description: '' },
        { name: 'Backup', endpoint: 'https://backup.example.test/v1', description: '' },
      ],
    })

    await wrapper.get('button[aria-label="home.endpointCard.speedTest: Primary"]').trigger('click')
    await flushPromises()

    expect(wrapper.findAll('[data-home-endpoint] li')).toHaveLength(2)
    expect(fetchMock).toHaveBeenCalledOnce()
    expect(fetchMock).toHaveBeenCalledWith('https://api.example.test/custom', expect.objectContaining({
      method: 'GET',
      mode: 'no-cors',
      cache: 'no-store',
      credentials: 'omit',
    }))
    expect(wrapper.findAll('[role="status"]')[0].text()).toMatch(/^\d+ ms$/)
    expect(wrapper.findAll('[role="status"]')).toHaveLength(1)
  })

  it.each([404, 500])('includes readable HTTP %i errors alongside latency', async (status) => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ type: 'basic', ok: false, status }))
    const wrapper = mountHome()
    await wrapper.get('button[title="home.endpointCard.speedTest"]').trigger('click')
    await flushPromises()

    expect(wrapper.get('[role="status"]').text()).toContain(`HTTP ${status} · `)
  })

  it('reports failed probes and prevents duplicate requests while testing', async () => {
    let rejectRequest!: (error: Error) => void
    const fetchMock = vi.fn().mockImplementation(() => new Promise((_, reject) => {
      rejectRequest = reject
    }))
    vi.stubGlobal('fetch', fetchMock)
    const wrapper = mountHome()
    const button = wrapper.get('button[title="home.endpointCard.speedTest"]')

    await button.trigger('click')
    expect(button.attributes('disabled')).toBeDefined()
    expect(wrapper.get('[role="status"]').text()).toBe('home.endpointCard.testing')

    rejectRequest(new Error('Network unavailable'))
    await flushPromises()

    expect(fetchMock).toHaveBeenCalledOnce()
    expect(button.attributes('disabled')).toBeUndefined()
    expect(wrapper.get('[role="status"]').text()).toBe('home.endpointCard.error')
  })

  it('shows only dark mode on the built-in home without changing the saved theme', () => {
    localStorage.setItem('theme', 'light')
    const wrapper = mountHome()

    expect(document.documentElement.classList.contains('dark')).toBe(true)
    expect(wrapper.find('[title="home.switchToLight"], [title="home.switchToDark"]').exists()).toBe(false)
    wrapper.unmount()
    expect(document.documentElement.classList.contains('dark')).toBe(false)
    expect(localStorage.getItem('theme')).toBe('light')
  })

  it('preserves an existing dark theme when leaving the home page', () => {
    document.documentElement.classList.add('dark')
    const wrapper = mountHome()

    wrapper.unmount()
    expect(document.documentElement.classList.contains('dark')).toBe(true)
    expect(localStorage.getItem('theme')).toBeNull()
  })
})
