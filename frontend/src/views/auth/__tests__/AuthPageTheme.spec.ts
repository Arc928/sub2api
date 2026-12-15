import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import RegisterView from '../RegisterView.vue'
import EmailVerifyView from '../EmailVerifyView.vue'
import ForgotPasswordView from '../ForgotPasswordView.vue'
import ResetPasswordView from '../ResetPasswordView.vue'

vi.mock('vue-router', () => ({
  useRoute: () => ({ query: { email: 'user@example.com', token: 'reset-token' } }),
  useRouter: () => ({ push: vi.fn() })
}))
vi.mock('vue-i18n', () => ({
  createI18n: () => ({ global: { t: (key: string) => key } }),
  useI18n: () => ({ t: (key: string) => key, locale: { value: 'en' } })
}))
vi.mock('@/stores', () => ({
  useAuthStore: () => ({}),
  useAppStore: () => ({ showError: vi.fn(), fetchPublicSettings: vi.fn() })
}))
vi.mock('@/api/auth', () => ({
  getPublicSettings: async () => ({
    registration_enabled: true,
    turnstile_enabled: true,
    turnstile_site_key: 'site-key'
  }),
  isWeChatWebOAuthEnabled: () => false,
  sendPendingOAuthVerifyCode: async () => ({ countdown: 0 })
}))

afterEach(() => {
  vi.unstubAllGlobals()
  sessionStorage.removeItem('register_data')
  localStorage.removeItem('theme')
  document.documentElement.classList.remove('dark')
})

describe('Authentication page themes', () => {
  it('omits the email delivery message when the registration session has expired', async () => {
    const wrapper = mount(EmailVerifyView, {
      global: { stubs: { AuthArtwork: true, LocaleSwitcher: true, RouterLink: true, Icon: true } }
    })
    try {
      await flushPromises()
      expect(wrapper.text()).toContain('auth.sessionExpired')
      expect(wrapper.text()).not.toContain('auth.sendCodeDesc')
    } finally {
      wrapper.unmount()
    }
  })

  it.each([
    ['registration', RegisterView, 1],
    ['email verification', EmailVerifyView, 2],
    ['forgot password', ForgotPasswordView, 1],
    ['password reset', ResetPasswordView, 0]
  ] as const)('uses dark mode for %s and its widgets until unmount', async (_, view, widgets) => {
    localStorage.setItem('theme', 'light')
    const render = vi.fn<NonNullable<typeof window.turnstile>['render']>(() => 'widget')
    vi.stubGlobal('turnstile', { render, reset: vi.fn(), remove: vi.fn() })
    if (view === EmailVerifyView) {
      sessionStorage.setItem('register_data', JSON.stringify({
        email: 'user@example.com', password: 'test-password', pending_provider: 'wechat'
      }))
    }

    const wrapper = mount(view, {
      global: { stubs: { AuthArtwork: true, LocaleSwitcher: true, RouterLink: true, Icon: true } }
    })
    try {
      await flushPromises()
      expect(document.documentElement.classList.contains('dark')).toBe(true)
      if (view === EmailVerifyView) {
        // The resend widget appears alongside the account creation widget.
        await wrapper.get('form button[type="button"]').trigger('click')
        await flushPromises()
      }
      expect(render).toHaveBeenCalledTimes(widgets)
      for (const [, options] of render.mock.calls) expect(options.theme).toBe('dark')
    } finally {
      wrapper.unmount()
    }
    expect(document.documentElement.classList.contains('dark')).toBe(false)
    expect(localStorage.getItem('theme')).toBe('light')
  })
})
