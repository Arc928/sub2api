import { defineComponent, h } from 'vue'
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import ForgotPasswordView from '@/views/auth/ForgotPasswordView.vue'

const getPublicSettingsMock = vi.fn()
const forgotPasswordMock = vi.fn()
const verifyActionMock = vi.fn()
const captchaResetMock = vi.fn()

vi.mock('vue-i18n', async () => {
  const actual = await vi.importActual<typeof import('vue-i18n')>('vue-i18n')
  return {
    ...actual,
    useI18n: () => ({ t: (key: string) => key })
  }
})

vi.mock('@/stores', () => ({
  useAppStore: () => ({
    fetchPublicSettings: vi.fn(),
    showError: vi.fn(),
    showSuccess: vi.fn()
  })
}))

vi.mock('@/api/auth', () => ({
  getPublicSettings: (...args: unknown[]) => getPublicSettingsMock(...args),
  forgotPassword: (...args: unknown[]) => forgotPasswordMock(...args)
}))

const CaptchaChallengeStub = defineComponent({
  props: {
    tencentEnabled: Boolean,
    tencentAppId: String,
    tencentRegion: String
  },
  setup(_, { expose }) {
    expose({
      verifyAction: verifyActionMock,
      reset: captchaResetMock
    })
    return () => h('div', { 'data-testid': 'captcha-challenge' })
  }
})

let mounted: VueWrapper | undefined

function mountForgotPassword() {
  mounted = mount(ForgotPasswordView, {
    global: {
      stubs: {
        LocaleSwitcher: true,
        Icon: true,
        RouterLink: { props: ['to'], template: '<a :href="to"><slot /></a>' },
        TurnstileWidget: CaptchaChallengeStub
      }
    }
  })
  return mounted
}

afterEach(() => {
  mounted?.unmount()
  mounted = undefined
})

describe('忘记密码腾讯验证码门禁', () => {
  beforeEach(() => {
    getPublicSettingsMock.mockReset()
    forgotPasswordMock.mockReset()
    verifyActionMock.mockReset()
    captchaResetMock.mockReset()
    getPublicSettingsMock.mockResolvedValue({
      turnstile_enabled: false,
      turnstile_site_key: '',
      tencent_captcha_enabled: true,
      tencent_captcha_app_id: '123456789',
      tencent_captcha_region: 'intl',
      aliyun_captcha_enabled: false
    })
    verifyActionMock.mockResolvedValue({ token: 'ticket-value', randstr: '@rand-value' })
    forgotPasswordMock.mockResolvedValue({ message: 'ok' })
  })

  it('把公开设置中的站点传给验证码组件', async () => {
    const wrapper = mountForgotPassword()
    await flushPromises()

    const captcha = wrapper.findComponent(CaptchaChallengeStub)
    expect(captcha.props('tencentEnabled')).toBe(true)
    expect(captcha.props('tencentAppId')).toBe('123456789')
    expect(captcha.props('tencentRegion')).toBe('intl')
  })

  it('提交前获取新票据并原样发送到忘记密码接口', async () => {
    const wrapper = mountForgotPassword()
    await flushPromises()
    expect(wrapper.get('.auth-card').text()).toContain('auth.rememberedPassword')
    expect(wrapper.get('.entry-panel a[href="/login"]').text()).toContain('auth.signIn')
    await wrapper.get('#email').setValue('user@example.com')

    await wrapper.get('form').trigger('submit')
    await flushPromises()

    expect(verifyActionMock).toHaveBeenCalledOnce()
    expect(forgotPasswordMock).toHaveBeenCalledWith({
      email: 'user@example.com',
      turnstile_token: undefined,
      tencent_captcha_ticket: 'ticket-value',
      tencent_captcha_randstr: '@rand-value'
    })
    expect(captchaResetMock).toHaveBeenCalledOnce()
    const card = wrapper.get('.auth-card')
    expect(card.get('[role="status"]').text()).toContain('auth.resetEmailSentHint')
    expect(card.find('form').exists()).toBe(false)
    expect(card.text()).not.toContain('auth.rememberedPassword')
    expect(card.get('a[href="/login"]').text()).toContain('auth.backToLogin')
  })
})
