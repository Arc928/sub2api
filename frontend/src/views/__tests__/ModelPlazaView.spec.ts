import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import type { ModelPlazaResponse } from '@/api/modelPlaza'
import ModelPlazaView from '../ModelPlazaView.vue'

const { auth, route, getModelPlaza } = vi.hoisted(() => ({
  auth: { isAuthenticated: false },
  route: { query: { embedded: '1' } },
  getModelPlaza: vi.fn()
}))

vi.mock('vue-router', () => ({ useRoute: () => route }))
vi.mock('@/stores/auth', () => ({ useAuthStore: () => auth }))
vi.mock('@/stores/app', () => ({ useAppStore: () => ({ fetchPublicSettings: vi.fn() }) }))
vi.mock('@/api/modelPlaza', () => ({ getModelPlaza }))
vi.mock('@/components/layout/AppLayout.vue', () => ({
  default: { template: '<div><slot /></div>' }
}))
vi.mock('@/components/modelPlaza/PlazaNavBar.vue', () => ({
  default: { template: '<nav />' }
}))
vi.mock('@/components/modelPlaza/ModelPlazaContent.vue', () => ({
  default: {
    name: 'ModelPlazaContent',
    props: { response: Object, loading: Boolean, error: Boolean, embedded: Boolean },
    emits: ['retry'],
    template: '<div />'
  }
}))

function deferred() {
  let resolve!: (value: ModelPlazaResponse) => void
  let reject!: (reason: Error) => void
  const promise = new Promise<ModelPlazaResponse>((yes, no) => {
    resolve = yes
    reject = no
  })
  return { promise, resolve, reject }
}

const response = { description: 'current', groups: [] }

describe('ModelPlazaView', () => {
  beforeEach(() => {
    getModelPlaza.mockReset()
    auth.isAuthenticated = false
    route.query.embedded = '1'
  })

  it.each([
    { authenticated: false, query: '1', embedded: false },
    { authenticated: true, query: '', embedded: false },
    { authenticated: true, query: '1', embedded: true }
  ])('retries after a failed load with authenticated=$authenticated, query=$query', async (mode) => {
    auth.isAuthenticated = mode.authenticated
    route.query.embedded = mode.query
    const retry = deferred()
    getModelPlaza.mockRejectedValueOnce(new Error('offline')).mockReturnValueOnce(retry.promise)
    const wrapper = mount(ModelPlazaView)
    const content = wrapper.getComponent({ name: 'ModelPlazaContent' })
    expect(wrapper.find('nav').exists()).toBe(!mode.embedded)
    expect(content.props()).toMatchObject({ embedded: mode.embedded, loading: true, error: false })
    await flushPromises()
    expect(content.props()).toMatchObject({ loading: false, error: true })

    content.vm.$emit('retry')
    await flushPromises()
    expect(content.props()).toMatchObject({ loading: true, error: false })
    retry.resolve(response)
    await flushPromises()
    expect(content.props()).toMatchObject({ loading: false, error: false, response })
    wrapper.unmount()
  })

  it('ignores errors and results from superseded loads', async () => {
    const first = deferred()
    const second = deferred()
    const latest = deferred()
    getModelPlaza.mockReturnValueOnce(first.promise)
      .mockReturnValueOnce(second.promise)
      .mockReturnValueOnce(latest.promise)
    const wrapper = mount(ModelPlazaView)
    const content = wrapper.getComponent({ name: 'ModelPlazaContent' })
    content.vm.$emit('retry')
    content.vm.$emit('retry')
    expect(getModelPlaza.mock.calls[0][0].signal.aborted).toBe(true)
    expect(getModelPlaza.mock.calls[1][0].signal.aborted).toBe(true)
    second.reject(new Error('late error'))
    await flushPromises()
    expect(content.props()).toMatchObject({ loading: true, error: false })
    latest.resolve(response)
    await flushPromises()
    first.resolve({ description: 'stale', groups: [] })
    await flushPromises()
    expect(content.props()).toMatchObject({ loading: false, error: false, response })
    wrapper.unmount()
  })

  it('cancels the pending request on unmount', () => {
    getModelPlaza.mockReturnValueOnce(deferred().promise)
    const wrapper = mount(ModelPlazaView)
    const { signal } = getModelPlaza.mock.calls[0][0]
    expect(signal.aborted).toBe(false)
    wrapper.unmount()
    expect(signal.aborted).toBe(true)
  })
})
