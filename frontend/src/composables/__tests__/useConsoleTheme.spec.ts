import { afterEach, describe, expect, it } from 'vitest'
import { mount, type VueWrapper } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import BaseDialog from '@/components/common/BaseDialog.vue'
import { isConsoleRoute, useConsoleTheme } from '../useConsoleTheme'

let wrapper: VueWrapper | undefined

afterEach(() => {
  wrapper?.unmount()
  wrapper = undefined
  document.documentElement.removeAttribute('data-ui-theme')
  document.body.innerHTML = ''
})

describe('console route theme', () => {
  it.each(['Dashboard', 'AdminDashboard', 'ChannelStatus', 'BatchImageGuide', 'CustomPage'])(
    'inherits the theme for protected %s pages', (name) => {
      expect(isConsoleRoute({ name, meta: { requiresAuth: true } })).toBe(true)
    },
  )

  it.each(['ModelPlaza', 'PaymentResult', 'StripePayment', 'AirwallexPayment', 'StripePopup'])(
    'retains the console theme on public %s pages', (name) => {
      expect(isConsoleRoute({ name, meta: { requiresAuth: false } })).toBe(true)
    },
  )

  it.each(['MCP', 'MCPOAuthAuthorize'])('keeps protected %s pages on the default theme', (name) => {
    expect(isConsoleRoute({ name, meta: { requiresAuth: true } })).toBe(false)
  })

  it.each(['Home', 'Login', 'Register', 'KeyUsage', 'WeChatPaymentOAuthCallback'])(
    'keeps public %s pages on the default theme', (name) => {
      expect(isConsoleRoute({ name, meta: { requiresAuth: false } })).toBe(false)
    },
  )

  it('keeps routes without auth metadata on the default theme', () => {
    expect(isConsoleRoute({ name: 'NotFound', meta: {} })).toBe(false)
  })

  it('supports explicit theme overrides for both protected and public pages', () => {
    expect(isConsoleRoute({
      name: 'Dashboard', meta: { requiresAuth: true, uiTheme: 'default' },
    })).toBe(false)
    expect(isConsoleRoute({
      name: 'Home', meta: { requiresAuth: false, uiTheme: 'claude-console' },
    })).toBe(true)
  })

  it('themes body-level dialogs and clears the theme when returning to login', async () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/dashboard', component: {}, meta: { requiresAuth: true } },
        { path: '/login', component: {} },
      ],
    })
    await router.push('/dashboard')
    const Harness = defineComponent({
      setup() {
        useConsoleTheme()
        return () => h(BaseDialog, { show: true, title: 'Details' })
      },
    })
    wrapper = mount(Harness, { attachTo: document.body, global: { plugins: [router] } })
    await nextTick()
    const dialog = document.body.querySelector('[role="dialog"]')!
    expect(dialog.closest('html[data-ui-theme="claude-console"]')).toBe(document.documentElement)

    await router.push('/login')
    expect(document.documentElement.hasAttribute('data-ui-theme')).toBe(false)
    expect(dialog.closest('[data-ui-theme]')).toBeNull()
  })

  it('shares the plaza theme across layouts and releases it on exit', async () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { name: 'ModelPlaza', path: '/model-plaza', component: {}, meta: { requiresAuth: false } },
        { name: 'Home', path: '/home', component: {} },
      ],
    })
    await router.push('/model-plaza?embedded=1')
    wrapper = mount(defineComponent({
      setup() { useConsoleTheme(); return () => h('div') },
    }), { global: { plugins: [router] } })
    expect(document.documentElement.getAttribute('data-ui-theme')).toBe('claude-console')
    await router.push('/model-plaza')
    expect(document.documentElement.getAttribute('data-ui-theme')).toBe('claude-console')
    await router.push('/home')
    expect(document.documentElement.hasAttribute('data-ui-theme')).toBe(false)
    await router.push('/model-plaza')
    expect(document.documentElement.getAttribute('data-ui-theme')).toBe('claude-console')
    wrapper.unmount()
    wrapper = undefined
    expect(document.documentElement.hasAttribute('data-ui-theme')).toBe(false)
  })
})
