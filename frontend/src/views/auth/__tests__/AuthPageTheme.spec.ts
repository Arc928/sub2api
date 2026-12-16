import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import RegisterView from '../RegisterView.vue'
import EmailVerifyView from '../EmailVerifyView.vue'
import ForgotPasswordView from '../ForgotPasswordView.vue'
import ResetPasswordView from '../ResetPasswordView.vue'

const { route, resetPassword } = vi.hoisted(() => ({
  route: { query: { email: 'user@example.com', token: 'reset-token' } },
  resetPassword: vi.fn()
}))

vi.mock('vue-router', () => ({
  useRoute: () => route,
  useRouter: () => ({ push: vi.fn() })
}))
vi.mock('vue-i18n', () => ({
  createI18n: () => ({ global: { t: (key: string) => key } }),
  useI18n: () => ({ t: (key: string) => key, locale: { value: 'en' } })
}))
vi.mock('@/stores', () => ({
  useAuthStore: () => ({}),
  useAppStore: () => ({ showError: vi.fn(), showSuccess: vi.fn(), fetchPublicSettings: vi.fn() })
}))
vi.mock('@/api/auth', () => ({
  resetPassword,
  getPublicSettings: async () => ({
    registration_enabled: true,
    turnstile_enabled: true,
    turnstile_site_key: 'site-key'
  }),
  isWeChatWebOAuthEnabled: () => false,
  sendPendingOAuthVerifyCode: async () => ({ countdown: 0 })
}))

afterEach(() => {
  route.query.token = 'reset-token'
  resetPassword.mockReset()
  vi.unstubAllGlobals()
  sessionStorage.removeItem('register_data')
  localStorage.removeItem('theme')
  document.documentElement.classList.remove('dark')
})

describe('Authentication page themes', () => {
  function mountResetPassword() {
    return mount(ResetPasswordView, {
      global: { stubs: {
        LocaleSwitcher: true,
        RouterLink: { props: ['to'], template: '<a :href="to"><slot /></a>' },
        Icon: true
      } }
    })
  }

  it('offers a new reset link instead of a password form when the token is missing', async () => {
    route.query.token = ''
    const wrapper = mountResetPassword()
    try {
      await flushPromises()
      expect(wrapper.find('form').exists()).toBe(false)
      expect(wrapper.get('[role="status"]').text()).toContain('auth.invalidResetLink')
      expect(wrapper.get('a[href="/forgot-password"]').text()).toContain('auth.requestNewResetLink')
    } finally {
      wrapper.unmount()
    }
  })

  it('keeps the reset form on mismatch and shows the login action after a successful reset', async () => {
    const wrapper = mountResetPassword()
    try {
      await flushPromises()
      const card = wrapper.get('.auth-card')
      await card.get('#password').setValue('example-new-password')
      await card.get('#confirmPassword').setValue('different-password')
      await card.get('form').trigger('submit')
      expect(card.get('#confirmPassword').attributes('aria-invalid')).toBe('true')
      expect(resetPassword).not.toHaveBeenCalled()

      await card.get('#confirmPassword').setValue('example-new-password')
      await card.get('form').trigger('submit')
      await flushPromises()
      expect(resetPassword).toHaveBeenCalledWith({ ...route.query, new_password: 'example-new-password' })
      expect(card.find('form').exists()).toBe(false)
      expect(card.get('[role="status"]').text()).toContain('auth.passwordResetSuccess')
      expect(card.get('a[href="/login"]').text()).toContain('auth.backToLogin')
    } finally {
      wrapper.unmount()
    }
  })

  it('omits the email delivery message when the registration session has expired', async () => {
    const wrapper = mount(EmailVerifyView, {
      global: { stubs: { LocaleSwitcher: true, RouterLink: true, Icon: true } }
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
      global: { stubs: { LocaleSwitcher: true, RouterLink: true, Icon: true } }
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
