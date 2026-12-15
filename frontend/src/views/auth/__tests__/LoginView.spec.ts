import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import LoginView from '@/views/auth/LoginView.vue'

const { getPublicSettingsMock, pushMock } = vi.hoisted(() => ({
  getPublicSettingsMock: vi.fn(),
  pushMock: vi.fn()
}))

const publicSettings = {
  registration_enabled: true,
  turnstile_enabled: false,
  turnstile_site_key: '',
  tencent_captcha_enabled: false,
  tencent_captcha_app_id: '',
  aliyun_captcha_enabled: false,
  aliyun_captcha_scene_id: '',
  aliyun_captcha_prefix: '',
  linuxdo_oauth_enabled: false,
  dingtalk_oauth_enabled: false,
  wechat_oauth_enabled: false,
  backend_mode_enabled: false,
  oidc_oauth_enabled: false,
  oidc_oauth_provider_name: 'OIDC',
  github_oauth_enabled: false,
  google_oauth_enabled: false,
  password_reset_enabled: false,
  passkey_enabled: false,
  login_agreement_enabled: false,
  login_agreement_documents: []
}

vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: pushMock,
    currentRoute: { value: { query: {} } }
  })
}))

vi.mock('vue-i18n', () => ({
  createI18n: () => ({
    global: {
      t: (key: string) => key
    }
  }),
  useI18n: () => ({
    t: (key: string) => key
  })
}))

vi.mock('@/stores', () => ({
  useAuthStore: () => ({
    login: vi.fn(),
    loginWithPasskey: vi.fn(),
    login2FA: vi.fn()
  }),
  useAppStore: () => ({
    fetchPublicSettings: vi.fn(),
    showError: vi.fn(),
    showSuccess: vi.fn(),
    showWarning: vi.fn()
  })
}))

vi.mock('@/api/auth', () => ({
  buildOAuthLoginStartURL: vi.fn(),
  getPublicSettings: (...args: unknown[]) => getPublicSettingsMock(...args),
  isTotp2FARequired: vi.fn(() => false),
  isWeChatWebOAuthEnabled: vi.fn(() => false),
  startOAuthLogin: vi.fn()
}))

let mounted: VueWrapper | undefined

function mountLogin() {
  const wrapper = mount(LoginView, {
    global: {
      stubs: {
        AuthArtwork: true,
        LocaleSwitcher: true,
        DingTalkOAuthSection: true,
        EmailOAuthButtons: true,
        Icon: true,
        LinuxDoOAuthSection: true,
        LoginAgreementPrompt: true,
        OidcOAuthSection: true,
        RouterLink: { props: ['to'], template: '<a :href="to"><slot /></a>' },
        TotpLoginModal: true,
        WechatOAuthSection: true,
        transition: false
      }
    }
  })
  mounted = wrapper
  return wrapper
}

function unmountLogin() {
  mounted?.unmount()
  mounted = undefined
}

describe('LoginView', () => {
  let wasDark: boolean

  beforeEach(() => {
    wasDark = document.documentElement.classList.contains('dark')
    document.documentElement.classList.remove('dark')
    getPublicSettingsMock.mockReset()
    pushMock.mockReset()
    getPublicSettingsMock.mockResolvedValue(publicSettings)
  })

  afterEach(() => {
    unmountLogin()
    vi.unstubAllGlobals()
    document.documentElement.classList.toggle('dark', wasDark)
  })

  it.each([false, true])('restores the initial dark mode setting (%s) after leaving login', async (dark) => {
    document.documentElement.classList.toggle('dark', dark)
    mountLogin()
    await flushPromises()

    expect(document.documentElement.classList.contains('dark')).toBe(true)
    unmountLogin()
    expect(document.documentElement.classList.contains('dark')).toBe(dark)
  })

  it('labels the login fields and updates the password toggle without losing the value', async () => {
    const wrapper = mountLogin()
    await flushPromises()

    expect(wrapper.get('label[for="email"]').text()).toContain('auth.emailLabel')
    expect(wrapper.get('label[for="password"]').text()).toContain('auth.passwordLabel')
    const password = wrapper.get<HTMLInputElement>('#password')
    const toggle = wrapper.get('button[aria-label="auth.showPassword"]')
    expect(toggle.attributes('type')).toBe('button')
    expect(password.element.type).toBe('password')
    await password.setValue('example-password')

    await toggle.trigger('click')
    expect(password.element.type).toBe('text')
    expect(toggle.attributes('aria-label')).toBe('auth.hidePassword')
    await toggle.trigger('click')
    expect(password.element.type).toBe('password')
    expect(toggle.attributes('aria-label')).toBe('auth.showPassword')
    expect(password.element.value).toBe('example-password')
  })

  it.each([
    { reset: true, backend: false, visible: true },
    { reset: false, backend: false, visible: false },
    { reset: true, backend: true, visible: false }
  ])('sets reset link visibility for reset=$reset, backend=$backend', async ({ reset, backend, visible }) => {
    getPublicSettingsMock.mockResolvedValueOnce({
      ...publicSettings,
      password_reset_enabled: reset,
      backend_mode_enabled: backend
    })
    const wrapper = mountLogin()
    await flushPromises()

    const link = wrapper.find('a[href="/forgot-password"]')
    expect(link.exists()).toBe(visible)
    if (visible) expect(link.text()).toContain('auth.forgotPassword')
  })

  it('renders Turnstile in dark mode and requires a current verification before sign-in', async () => {
    const render = vi.fn<NonNullable<typeof window.turnstile>['render']>(() => 'widget-1')
    vi.stubGlobal('turnstile', { render, remove: vi.fn(), reset: vi.fn() })
    getPublicSettingsMock.mockResolvedValueOnce({
      ...publicSettings,
      turnstile_enabled: true,
      turnstile_site_key: 'site-key'
    })
    const wrapper = mountLogin()
    await flushPromises()

    expect(render).toHaveBeenCalledOnce()
    const options = render.mock.calls[0]![1]
    expect(options).toMatchObject({ theme: 'dark', sitekey: 'site-key' })
    const submit = wrapper.get<HTMLButtonElement>('button[type="submit"]')
    expect(submit.element.disabled).toBe(true)
    options.callback('verified-token')
    await flushPromises()
    expect(submit.element.disabled).toBe(false)
    options['expired-callback']?.()
    await flushPromises()
    expect(submit.element.disabled).toBe(true)
  })

  it('shows the registration entry when registration is enabled', async () => {
    const wrapper = mountLogin()
    await flushPromises()

    expect(wrapper.text()).toContain('auth.signUp')
  })

  it('hides the registration entry when registration is disabled', async () => {
    getPublicSettingsMock.mockResolvedValueOnce({
      ...publicSettings,
      registration_enabled: false
    })

    const wrapper = mountLogin()
    await flushPromises()

    expect(wrapper.text()).not.toContain('auth.signUp')
  })
})
