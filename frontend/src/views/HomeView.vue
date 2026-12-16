<template>
  <!-- Custom Home Content: Full Page Mode -->
  <div v-if="hasHomeContent" class="min-h-screen">
    <!-- iframe mode -->
    <iframe
      v-if="isHomeContentUrl"
      :src="homeContent.trim()"
      class="h-screen w-full border-0"
      allowfullscreen
    ></iframe>
    <!-- HTML mode - SECURITY: homeContent is admin-only setting, XSS risk is acceptable -->
    <div v-else v-html="homeContent"></div>
  </div>

  <!-- Built-in Home Page -->
  <div v-else data-testid="home-page" class="public-page landing relative isolate min-h-screen">
    <HomeBackground class="overview-sky fixed" :site-name="siteName" :hero-canvas="heroCanvas" />
    <HomeSectionNav :active="activeSection" @change="activeSection = $event" />

    <header class="site-bar sticky top-0 z-30" @keydown.esc="menuOpen = false">
      <div class="nav-capsule flex items-center justify-between gap-3" :class="{ 'is-scrolled': scrolled, 'is-compact': compact }">
        <a href="#overview" :aria-label="siteName" class="brand" @click="menuOpen = false">
          <img :src="siteLogo || '/logo.svg'" alt="" />
          <span class="truncate">{{ siteName }}</span>
        </a>
        <router-link :to="isAuthenticated ? dashboardPath : '/login'" class="sign-in">
          {{ isAuthenticated ? t('home.dashboard') : t('home.login') }}
          <Icon name="arrowRight" size="sm" />
        </router-link>
        <nav id="home-menu" class="top-links" :class="{ 'menu-open': menuOpen }" @click="menuOpen = false">
          <a
            v-for="item in guideLinks" :key="item.id" :href="'#' + item.id"
            :class="item.visibility" :aria-current="activeSection === item.id ? 'location' : undefined"
          >{{ t('home.guide.' + item.id + '.label') }}</a>
          <router-link v-if="showModelPlazaEntry" to="/model-plaza" :title="t('nav.modelPlaza')">{{ t('home.guide.models') }}</router-link>
          <router-link v-if="showMonitor" to="/monitor">{{ t('home.guide.status') }}</router-link>
          <a v-if="docUrl" :href="docUrl" target="_blank" rel="noopener noreferrer">{{ t('home.docs') }}</a>
          <router-link v-if="showAffiliate" to="/affiliate" class="md:hidden xl:block">{{ t('home.guide.affiliate') }}</router-link>
        </nav>
        <div class="flex shrink-0 items-center gap-1">
          <div class="language">
            <Icon name="globe" size="sm" aria-hidden="true" />
            <LocaleSwitcher />
          </div>
          <button
            type="button" class="menu-button grid h-8 w-8 place-items-center md:hidden" :aria-label="t('home.guide.nav')"
            aria-controls="home-menu" :aria-expanded="menuOpen" @click="menuOpen = !menuOpen"
          >
            <Icon :name="menuOpen ? 'x' : 'menu'" />
          </button>
        </div>
      </div>
    </header>

    <main @click="menuOpen = false">
      <div id="overview" class="home-width flex flex-col">
        <div data-home-hero class="hero">
          <section class="hero-copy">
            <h1>
              <span class="block">{{ t('home.heroTitleLine1') }}</span>
              <span class="hero-accent">{{ t('home.heroTitleLine2') }} <span class="whitespace-nowrap">{{ t('home.heroTitleLine3') }}</span></span>
            </h1>
            <p>{{ t('home.heroDescription', { site: siteName }) }}</p>
            <div class="actions">
              <router-link :to="startPath" class="home-primary">
                {{ startLabel }} <Icon name="arrowRight" size="sm" />
              </router-link>
              <a href="#quickstart" class="home-secondary">
                {{ t('home.guide.start') }} <Icon name="arrowDown" size="sm" />
              </a>
            </div>
          </section>

          <div class="visual">
            <div class="hero-mark" aria-hidden="true">
              <canvas ref="heroCanvas" data-orbit></canvas>
              <img :src="siteLogo || '/logo.svg'" alt="" />
            </div>
            <aside data-home-endpoint class="endpoint">
              <div class="flex items-center justify-between">
                <span class="traffic-lights" aria-hidden="true"></span>
                <h2>{{ t('home.endpointCard.label') }}</h2>
              </div>
              <ul>
                <li v-for="(ep, i) in endpointCards" :key="ep.endpoint + i">
                  <div class="endpoint-line">
                    <div class="min-w-0 flex-1">
                      <div class="endpoint-info">
                        <span class="endpoint-name truncate">{{ ep.name }}</span>
                        <span v-if="ep.description" class="truncate" :title="ep.description">{{ ep.description }}</span>
                        <span
                          v-if="speedResults[ep.endpoint]" class="ml-auto shrink-0 font-mono"
                          :class="['testing', 'timed'].includes(speedResults[ep.endpoint].status) ? 'text-[var(--success)]' : 'text-[#ffa69d]'"
                          role="status" aria-live="polite"
                        >{{ speedResultText(ep.endpoint) }}</span>
                      </div>
                      <span class="address block truncate font-mono" :title="ep.endpoint">{{ ep.endpoint }}</span>
                    </div>
                    <button
                      type="button"
                      :disabled="speedResults[ep.endpoint]?.status === 'testing'"
                      :title="t('home.endpointCard.speedTest')"
                      :aria-label="t('home.endpointCard.speedTest') + ': ' + ep.name"
                      @click="testEndpointSpeed(ep.endpoint)"
                    >
                      <Icon name="bolt" size="sm" :class="{ 'animate-pulse': speedResults[ep.endpoint]?.status === 'testing' }" />
                    </button>
                    <button type="button" :class="{ copied: copiedId === ep.name }" :title="t('home.endpointCard.copy')" @click="copyEndpoint(ep.endpoint, ep.name)">
                      <Icon :name="copiedId === ep.name ? 'check' : 'copy'" size="sm" />
                      <span class="hidden sm:inline">{{ copiedId === ep.name ? t('home.endpointCard.copied') : t('home.endpointCard.copy') }}</span>
                    </button>
                  </div>
                </li>
              </ul>
            </aside>
          </div>
        </div>

        <HomeHarnessStrip />
      </div>

      <HomeGuide :endpoint="endpointCards[0].endpoint" :logo="siteLogo || '/logo.svg'" :registration="registration" />

      <section id="finish" class="home-width" aria-labelledby="finish-title">
        <HomeFinishPanel :site-name="siteName">
          <div class="finish-copy">
            <h2 id="finish-title">
              {{ t('home.guide.finish.title') }}
              <span class="block">{{ t('home.guide.finish.accent') }}</span>
            </h2>
            <p>{{ t('home.guide.finish.intro', { site: siteName }) }}</p>
            <div class="actions">
              <router-link :to="startPath" class="home-primary">{{ startLabel }} <Icon name="arrowRight" size="sm" /></router-link>
              <router-link v-if="showModelPlazaEntry" to="/model-plaza" class="home-secondary">{{ t('home.guide.browse') }}</router-link>
              <a v-else href="#quickstart" class="home-secondary">{{ t('home.guide.start') }}</a>
            </div>
          </div>
        </HomeFinishPanel>
      </section>
    </main>

    <footer class="home-width flex flex-wrap items-center gap-5 py-9 text-xs">
      <a href="#overview" class="brand"><img :src="siteLogo || '/logo.svg'" alt="" />{{ siteName }}</a>
      <span class="mr-auto">{{ siteSubtitle }}</span>
      <router-link v-if="showModelPlazaEntry" to="/model-plaza">{{ t('home.guide.models') }}</router-link>
      <router-link v-if="showMonitor" to="/monitor">{{ t('home.guide.status') }}</router-link>
      <a v-if="docUrl" :href="docUrl" target="_blank" rel="noopener noreferrer">{{ t('home.docs') }}</a>
      <router-link v-if="showAffiliate" to="/affiliate">{{ t('home.guide.affiliate') }}</router-link>
      <span>&copy; {{ currentYear }} {{ siteName }} · {{ t('home.footer.allRightsReserved') }}</span>
    </footer>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { useWindowScroll } from '@vueuse/core'
import '@/styles/public-page.css'
import { useI18n } from 'vue-i18n'
import { useAuthStore, useAppStore } from '@/stores'
import LocaleSwitcher from '@/components/common/LocaleSwitcher.vue'
import Icon from '@/components/icons/Icon.vue'
import HomeHarnessStrip from '@/components/home/HomeHarnessStrip.vue'
import HomeGuide from '@/components/home/HomeGuide.vue'
import HomeFinishPanel from '@/components/home/HomeFinishPanel.vue'
import HomeSectionNav from '@/components/home/HomeSectionNav.vue'
import HomeBackground from '@/components/home/HomeBackground.vue'
import { sanitizeUrl } from '@/utils/url'
import { FeatureFlags, isFeatureFlagEnabled } from '@/utils/featureFlags'
import { useClipboard } from '@/composables/useClipboard'
import { useDarkPage } from '@/composables/useDarkPage'

const { t } = useI18n()

const heroCanvas = ref<HTMLCanvasElement | null>(null)
const menuOpen = ref(false)
const { y: scrollY } = useWindowScroll()
const scrolled = computed(() => scrollY.value > 0)
const compact = computed(() => scrollY.value > 80)
const activeSection = ref('overview')
const guideLinks = [
  { id: 'quickstart' },
  { id: 'routing', visibility: 'md:hidden lg:block' },
  { id: 'usage' },
  { id: 'capabilities', visibility: 'md:hidden lg:block' },
  { id: 'steps', visibility: 'md:hidden' },
]
const authStore = useAuthStore()
const appStore = useAppStore()

// Site settings - directly from appStore (already initialized from injected config)
const siteName = computed(() => appStore.cachedPublicSettings?.site_name || appStore.siteName || 'Sub2API')
const siteLogo = computed(() => sanitizeUrl(appStore.cachedPublicSettings?.site_logo || appStore.siteLogo || '', { allowRelative: true, allowDataUrl: true }))
const siteSubtitle = computed(() => appStore.cachedPublicSettings?.site_subtitle || 'AI API Gateway Platform')
const docUrl = computed(() => sanitizeUrl(appStore.cachedPublicSettings?.doc_url || appStore.docUrl || ''))
const homeContent = computed(() => appStore.cachedPublicSettings?.home_content || '')
const hasHomeContent = computed(() => homeContent.value.trim().length > 0)
const modelPlazaEnabled = computed(() => isFeatureFlagEnabled(FeatureFlags.modelPlaza))

// Check if homeContent is a URL (for iframe display)
const isHomeContentUrl = computed(() => {
  const content = homeContent.value.trim()
  return content.startsWith('http://') || content.startsWith('https://')
})

useDarkPage(() => !hasHomeContent.value)

// Auth state
const isAuthenticated = computed(() => authStore.isAuthenticated)
const modelPlazaRequiresAuth = computed(
  () => appStore.cachedPublicSettings?.model_plaza_require_auth === true,
)
const showModelPlazaEntry = computed(
  () => modelPlazaEnabled.value && (isAuthenticated.value || !modelPlazaRequiresAuth.value),
)
const isAdmin = computed(() => authStore.isAdmin)
const dashboardPath = computed(() => isAdmin.value ? '/admin/dashboard' : '/dashboard')

const registration = computed(() => appStore.cachedPublicSettings?.registration_enabled === true && !appStore.cachedPublicSettings.backend_mode_enabled)
const showMonitor = computed(() => isFeatureFlagEnabled(FeatureFlags.channelMonitor))
const showAffiliate = computed(() => isFeatureFlagEnabled(FeatureFlags.affiliate))
const startPath = computed(() => isAuthenticated.value ? dashboardPath.value : registration.value ? '/register' : '/login')
const startLabel = computed(() => t(isAuthenticated.value ? 'home.goToDashboard' : registration.value ? 'auth.signUp' : 'home.login'))

function publicEndpoint(value: unknown): URL | null {
  if (typeof value !== 'string' || value.includes('\\')) return null
  const safe = sanitizeUrl(value, { allowRelative: true })
  if (!safe) return null
  const url = new URL(safe, window.location.origin)
  return url.username || url.password ? null : url
}

const endpointCards = computed(() => {
  const settings = appStore.cachedPublicSettings
  const custom = settings?.custom_endpoints
  if (Array.isArray(custom)) {
    const endpoints = custom.flatMap((ep) => {
      const url = publicEndpoint(ep?.endpoint)
      return url ? [{ ...ep, endpoint: url.href }] : []
    })
    if (endpoints.length) return endpoints
  }

  // Custom endpoints are complete URLs. Only the default API base needs /v1.
  const fallback = publicEndpoint(settings?.api_base_url) ?? new URL(window.location.origin)
  const path = fallback.pathname.replace(/\/+$/, '')
  fallback.pathname = path.endsWith('/v1') ? path : `${path}/v1`
  return [
    {
      name: t('home.endpointCard.fallbackName'),
      endpoint: fallback.href,
      description: t('home.endpointCard.fallbackDesc'),
    },
  ]
})

// Copy-to-clipboard for endpoint rows
const { copyToClipboard } = useClipboard()
const copiedId = ref<string | null>(null)
type SpeedTestResult =
  | { status: 'testing' | 'error' | 'timeout' }
  | { status: 'timed'; latencyMs: number }
  | { status: 'httpError'; latencyMs: number; code: number }
const speedResults = reactive<Record<string, SpeedTestResult>>({})

function speedResultText(endpoint: string): string {
  const result = speedResults[endpoint]
  if (!result) return ''
  if (result.status === 'timed') return `${result.latencyMs} ms`
  if (result.status === 'httpError') return `HTTP ${result.code} · ${result.latencyMs} ms`
  return t(`home.endpointCard.${result.status}`)
}

async function testEndpointSpeed(endpoint: string) {
  if (speedResults[endpoint]?.status === 'testing') return

  speedResults[endpoint] = { status: 'testing' }
  const controller = new AbortController()
  const timeout = window.setTimeout(() => controller.abort(), 8000)
  const startedAt = performance.now()

  try {
    const response = await fetch(endpoint, {
      method: 'GET',
      mode: 'no-cors',
      cache: 'no-store',
      credentials: 'omit',
      signal: controller.signal
    })
    // Cross-origin no-cors responses expose timing only, never HTTP health.
    const latencyMs = Math.max(1, Math.round(performance.now() - startedAt))
    speedResults[endpoint] = response.type === 'opaque' || response.ok
      ? { status: 'timed', latencyMs }
      : { status: 'httpError', code: response.status, latencyMs }
  } catch {
    speedResults[endpoint] = { status: controller.signal.aborted ? 'timeout' : 'error' }
  } finally {
    window.clearTimeout(timeout)
  }
}

async function copyEndpoint(endpoint: string, name: string) {
  const ok = await copyToClipboard(endpoint, t('home.endpointCard.copied'))
  if (ok) {
    copiedId.value = name
    setTimeout(() => {
      if (copiedId.value === name) copiedId.value = null
    }, 2000)
  }
}

// Current year for footer
const currentYear = computed(() => new Date().getFullYear())

onMounted(() => {
  // Check auth state
  authStore.checkAuth()

  // Ensure public settings are loaded (will use cache if already loaded from injected config)
  if (!appStore.publicSettingsLoaded) {
    appStore.fetchPublicSettings()
  }
})
</script>

<style scoped>
.landing {
  --bar: 80px;
  --ink: #f5f5f7;
  --copy: #d1d1d6;
  --muted: #aeaeb2;
  --accent: #99d1ff;
  --accent-light: #c7e6ff;
  --primary: #0071e3;
  --accent-soft: rgb(153 209 255 / 9%);
  --accent-line: rgb(153 209 255 / 28%);
  --selection: rgb(0 113 227 / 55%);
  --success: #8cd4ac;
  --line: rgb(255 255 255 / 10%);
  --menu-surface: #1c1c1e;
  --glass-inset: rgb(0 0 0 / 14%);
  --claude: #e89772;
  --gemini: #a3b9d4;
  --openai: var(--ink);
  color: var(--ink);
  --ui-radius-md: 10px;
  --ui-radius-lg: 14px;
  --ui-radius-xl: 18px;
  --ui-radius-2xl: 20px;
  font-family: -apple-system, BlinkMacSystemFont, 'PingFang SC', Inter, 'Microsoft YaHei', sans-serif;
  overflow-x: clip;
}
.landing :deep(.home-width) {
  width: min(1200px, 88%);
  margin-inline: auto;
}
@media not (prefers-reduced-transparency: reduce) {
  main { --glass-surface: rgb(10 24 47 / 56%); }
}
.landing :deep(.glass-panel), .endpoint, .home-secondary {
  box-shadow: 0 16px 48px rgb(0 8 24 / 15%);
}
.landing :deep(.glass-panel), .endpoint { border-radius: var(--ui-radius-2xl); }
.landing .brand, h1 {
  color: var(--ink);
  font-weight: 600;
  letter-spacing: -.025em;
}
.site-bar {
  height: var(--bar);
  padding-top: 8px;
  pointer-events: none;
}
.nav-capsule {
  --nav-width: min(100% - 144px, 1140px);
  --compact-width: 980px;
  position: relative;
  isolation: isolate;
  pointer-events: auto;
  margin-inline: auto;
  width: var(--nav-width);
  padding: 4px 6px 4px 16px;
  border: 1px solid transparent;
  border-radius: 999px;
}
.nav-capsule.is-compact { width: min(var(--nav-width), var(--compact-width)); }
.nav-capsule::before {
  content: '';
  position: absolute;
  z-index: -1;
  inset: -1px;
  border-radius: inherit;
}
.nav-capsule:not(.is-scrolled)::before { opacity: 0; }
@media (prefers-reduced-motion: no-preference) {
  .nav-capsule::before { transition: opacity .24s ease; }
  .nav-capsule {
    transition: width .8s;
    /* Unit-mass spring: stiffness 180, damping 28, sampled at 50 ms. */
    transition-timing-function: linear(0, .144, .379, .582, .73, .829, .894, .934, .96, .975, .985, .991, .994, .997, .998, .999, 1);
  }
}
@media (min-width: 1560px) {
  .nav-capsule { --nav-width: min(100% - 160px, 1280px); --compact-width: 1180px; }
}
.nav-capsule .brand { gap: 7px; font-size: 19px; }
.nav-capsule .brand img { width: 24px; height: 24px; border-radius: 7px; }
.top-links {
  margin-inline: auto;
  align-items: center;
  display: flex;
  gap: 6px;
  font-size: .91rem;
  white-space: nowrap;
  color: var(--ink);
}
.top-links a {
  padding: 6px min(1vw, 17px);
  border-radius: 999px;
}
.top-links a:hover { background-color: var(--glass-control); }
.top-links a[aria-current] {
  color: white;
  background-color: var(--glass-hover);
  box-shadow: inset 0 0 0 1px var(--line);
}
footer a:hover { color: white; }
.sign-in, .actions, .home-primary, .home-secondary {
  display: flex;
  align-items: center;
  gap: 12px;
}
.sign-in, .home-primary, .home-secondary {
  flex-shrink: 0;
  justify-content: center;
  font-weight: 600;
  transition: background-color .2s, border-color .2s, box-shadow .2s, transform .2s;
}
.sign-in {
  order: 1;
  min-height: 32px;
  padding-inline: 14px;
  border-radius: 999px;
  font-size: .875rem;
  font-weight: 500;
  gap: 10px;
}
.sign-in, .home-primary {
  background: var(--primary);
  color: white;
}
.sign-in:hover, .home-primary:hover { background: #0066cc; }
.actions .home-secondary:hover {
  background-color: color-mix(in srgb, var(--glass-surface), white 6%);
  border-color: var(--glass-control-border);
}

#overview {
  min-height: calc(100svh - var(--bar));
  scroll-margin-top: var(--bar);
}
.hero {
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
  align-items: center;
  flex: 1;
  gap: clamp(28px, 3vw, 52px);
  padding: clamp(24px, 5vh, 76px) 0 clamp(46px, 8vh, 108px);
}
@media (min-width: 768px) {
  .hero { align-content: center; align-items: end; }
}
.hero-copy { position: relative; }
h1 {
  margin-bottom: 1.65rem;
  font-size: clamp(2rem, 4.72vw, 4.18rem);
  line-height: 1.2;
  text-wrap: balance;
}
h1:lang(en) { font-size: clamp(2rem, 4.25vw, 3.68rem); line-height: 1.11; }
.hero-accent { color: var(--accent); }
@media screen and (forced-colors: none) {
  @supports (background-clip: text) {
    .hero-accent {
      background: linear-gradient(105deg, var(--accent-light), var(--accent) 48%, #8dafff);
      background-clip: text;
      color: transparent;
    }
  }
}
.hero-copy p {
  max-width: 29em;
  font-size: clamp(1rem, 1.24vw, 1.1rem);
  line-height: 1.85;
  color: var(--copy);
  text-wrap: pretty;
  overflow-wrap: anywhere;
}
.actions { margin-top: 2.4rem; flex-wrap: wrap; gap: 14px; }
.home-primary, .home-secondary {
  min-height: 51px;
  padding-inline: 24px;
  border-radius: 999px;
  font-size: .96rem;
}
.home-primary { min-width: 128px; }
.visual {
  display: grid;
  justify-items: center;
  grid-template-columns: minmax(0, 1fr);
  gap: 8px;
}
.hero-mark {
  position: relative;
  display: grid;
  place-items: center;
  width: min(100%, 310px, 40svh);
  /* Keep the card in its original slot while the canvas extends behind it. */
  height: 120px;
  pointer-events: none;
}
.hero-mark canvas {
  position: absolute;
  width: 143%;
  aspect-ratio: 1;
  translate: 0 -8%;
}
@media (max-width: 767px) {
  .hero-mark { width: min(48vw, 160px); }
  .hero-mark canvas { translate: 0 2%; }
}
.hero-mark img { width: 80px; }
@media (prefers-reduced-motion: no-preference) {
  .hero-mark canvas[data-ready] + img { display: none; }
}
@media (prefers-reduced-motion: reduce) {
  .hero-mark canvas { visibility: hidden; }
}
.endpoint {
  z-index: 1;
  width: min(100%, 520px);
  padding: 20px;
  color: var(--ink);
}
.endpoint h2 { color: var(--ink); font-size: .75rem; line-height: 20px; letter-spacing: .15em; }
.landing :deep(.traffic-lights) {
  flex-shrink: 0;
  width: 12px;
  height: 12px;
  margin-right: 40px;
  border-radius: 50%;
  background: #ff5f57;
  box-shadow: 20px 0 #febc2e, 40px 0 #28c840;
}
.endpoint-line, .endpoint-info, .endpoint-line button { display: flex; align-items: center; }
.endpoint-line {
  padding: 10px 12px;
  gap: 12px;
  margin-top: 16px;
  border-radius: var(--ui-radius-lg);
  background: var(--glass-inset);
  border: 1px solid var(--glass-control-border);
  font-size: .78rem;
  line-height: 18px;
}
.endpoint-line::before {
  content: '';
  flex: 0 0 8px;
  height: 8px;
  border-radius: 50%;
  background: #ffffff80;
}
.address { user-select: all; }
.endpoint-line button {
  justify-content: center;
  gap: 6px;
  min-height: 36px;
  min-width: 36px;
  font-size: .8rem;
  border-radius: 999px;
  padding-inline: 9px;
  color: white;
  background: var(--glass-control);
  box-shadow: inset 0 0 0 1px var(--glass-control-border);
  transition: color .2s, background-color .2s;
}
.endpoint-line button:hover { background: var(--glass-hover); }
.endpoint-line button:disabled { color: var(--accent); cursor: wait; }
.endpoint-line button.copied { color: var(--success); background-color: #78c79b1f; }
.endpoint-info { gap: 10px; color: var(--muted); }
.endpoint-name { flex-shrink: 0; max-width: 45%; color: var(--ink); font-weight: 700; font-size: .875rem; }
.landing::after {
  content: '';
  position: absolute;
  z-index: -1;
  inset: auto 0 0;
  height: 100svh;
  background: linear-gradient(transparent, #060e1eb3 30%, #060e1ee6);
  pointer-events: none;
}
#finish {
  display: grid;
  align-content: center;
  min-height: calc(100svh - var(--bar) - 6rem);
  padding-block: clamp(3rem, 8svh, 6rem);
  scroll-margin-top: var(--bar);
}
.finish-copy {
  padding: clamp(32px, 4vw, 56px);
  padding-right: 0;
  overflow-wrap: anywhere;
}
.finish-copy h2 {
  color: var(--ink);
  font-size: clamp(1.875rem, 3.35vw, 3rem);
  font-weight: 400;
  line-height: 1.17;
  letter-spacing: -.035em;
}
.finish-copy p {
  margin-top: 16px;
  font-size: 1rem;
  line-height: 1.65;
  color: var(--copy);
  text-wrap: balance;
}
.finish-copy .actions { margin-top: clamp(24px, 2.4vw, 32px); gap: 12px; }
.finish-copy .actions > a { min-width: min(110px, 40%); min-height: 44px; gap: 8px; font-size: .9rem; }
footer { border-top: 1px solid var(--line); color: var(--muted); overflow-wrap: anywhere; }
footer .brand { font-size: 1rem; }
footer .brand img { width: 26px; height: 26px; }

@media (prefers-reduced-motion: no-preference) {
  .top-links a { transition: background-color .2s, box-shadow .2s; }
  .home-primary:hover, .home-secondary:hover { transform: translateY(-2px); }
  .sign-in svg, .home-primary svg, .home-secondary svg { transition: transform .2s; }
  .sign-in:hover svg, .home-primary:hover svg { transform: translateX(3px); }
  .home-secondary:hover svg { transform: translateY(2px); }
  .home-primary:active, .home-secondary:active, .sign-in:active { transform: scale(.97); }
}
@media (min-width: 1024px) and (max-height: 780px) {
  .hero { padding-block: 18px 40px; }
  .visual { gap: 6px; }
}
@media (max-width: 1180px) {
  .top-links { gap: 2px; font-size: .87rem; }
  .top-links a { padding-inline: .65vw; }
}
@media (max-width: 1023px) {
  .landing :deep(.home-width) { width: 91%; }
  .hero { gap: 24px; }
  .hero-copy p { font-size: .96rem; }
  .home-primary, .home-secondary { padding-inline: 18px; gap: 8px; font-size: .89rem; }
  .home-primary { min-width: 110px; }
  .endpoint { padding: 16px; }
  .endpoint-line { padding-left: 10px; }
  .address { font-size: .78rem; }
}
@media (min-width: 768px) and (max-width: 880px) {
  .endpoint { padding-inline: 12px; }
  .endpoint-line { padding-inline: 9px 4px; gap: 4px; }
  .endpoint-line button { padding-inline: 5px; }
  .address { font-size: .74rem; }
}
@media (max-width: 767px) {
  .landing { --bar: 64px; }
  .landing :deep(.home-width) { width: calc(100% - 40px); }
  .brand { margin-right: auto; }
  .nav-capsule { --nav-width: calc(100% - 48px); gap: 6px; }
  .nav-capsule .brand { font-size: 16px; }
  .sign-in { padding-inline: 12px; gap: 6px; font-size: .83rem; }
  .menu-button[aria-expanded="true"] { background-color: var(--glass-hover); border-radius: 10px; }
  .top-links {
    display: none;
    position: absolute;
    inset: calc(100% + 8px) 16px auto;
    padding: 12px;
    background: var(--menu-surface);
    border: 1px solid var(--line);
    box-shadow: 0 16px 45px #0008;
    border-radius: 16px;
    max-height: 75svh;
    overflow: auto;
  }
  .top-links.menu-open { display: grid; grid-template-columns: repeat(2, 1fr); gap: 2px; }
  .top-links a { padding: 13px; border-radius: 8px; }
  .hero {
    grid-template-columns: minmax(0, 1fr);
    gap: clamp(14px, 2.6svh, 32px);
    padding-block: clamp(30px, 5svh, 54px) 42px;
  }
  .hero-copy { text-align: center; }
  .hero-copy p { margin-inline: auto; font-size: .94rem; line-height: 1.75; text-wrap: balance; }
  h1 { font-size: clamp(1.8rem, 9.7vw, 3.3rem); margin-bottom: 1rem; }
  h1:lang(en) { font-size: clamp(1.6rem, 8.3vw, 3rem); }
  .actions { justify-content: center; margin-top: 1.45rem; gap: 10px; }
  .home-primary, .home-secondary { font-size: .87rem; min-height: 46px; padding-inline: 16px; gap: 7px; }
  .visual { max-width: 440px; margin: auto; width: 100%; gap: 9px; }
  .endpoint-line button { min-width: 38px; min-height: 38px; }
  #finish { min-height: calc(100svh - var(--bar) - 10rem); padding-block: 2rem; }
  .finish-copy { padding: clamp(24px, 5svh, 40px) 16px 24px; }
  .finish-copy h2 { font-size: clamp(1.65rem, 7.8vw, 2.25rem); }
  .finish-copy p { font-size: .875rem; margin-top: 12px; }
  footer { justify-content: center; text-align: center; row-gap: 12px; padding-block: 24px; }
  footer .brand, footer > span { width: 100%; justify-content: center; }
}
@media (max-width: 400px) {
  .sign-in svg { display: none; }
  .endpoint { padding: 14px; }
  .endpoint-info { font-size: .73rem; }
  .address { font-size: .74rem; }
  .actions:lang(en) > * { flex: 1 0 auto; padding-inline: 10px; }
}
@media (max-width: 359px) {
  .nav-capsule { --nav-width: calc(100% - 16px); gap: 4px; }
  .home-primary, .home-secondary { padding-inline: 12px; }
}
</style>
