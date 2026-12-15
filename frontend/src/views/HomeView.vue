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
    <HomeBackground :site-name="siteName" :hero-canvas="heroCanvas" />
    <HomeSectionNav :active="activeSection" @change="activeSection = $event" />

    <header class="site-bar sticky top-0 z-30" @keydown.esc="menuOpen = false">
      <div class="home-width flex h-full items-center justify-between gap-3">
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
            type="button" class="menu-button grid h-10 w-10 place-items-center md:hidden" :aria-label="t('home.guide.nav')"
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
            <div class="kicker"><Icon name="sparkles" size="sm" />{{ t('home.heroEyebrow') }}</div>
            <h1>
              <span class="block">{{ t('home.heroTitleLine1') }}</span>
              {{ t('home.heroTitleLine2') }} <span class="ice-text">{{ t('home.heroTitleLine3') }}</span>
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
            <HomeOrbit>
              <canvas ref="heroCanvas" data-orbit></canvas>
              <img :src="siteLogo || '/logo.svg'" alt="" />
            </HomeOrbit>
            <aside data-home-endpoint class="glass-panel endpoint">
              <div class="flex items-center justify-between">
                <h2 class="flex items-center gap-2 text-sm font-semibold">
                  <Icon name="terminal" aria-hidden="true" />{{ t('home.endpointCard.label') }}
                </h2>
                <span class="window-dots" aria-hidden="true"><i></i><i></i><i></i></span>
              </div>
              <ul>
                <li v-for="(ep, i) in endpointCards" :key="ep.endpoint + i">
                  <div class="endpoint-line">
                    <span class="address min-w-0 flex-1 font-mono" :title="ep.endpoint">{{ ep.endpoint }}</span>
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
                  <div class="endpoint-info">
                    <span class="endpoint-name">{{ ep.name }}</span>
                    <span v-if="ep.description" class="description" :title="ep.description">{{ ep.description }}</span>
                    <span
                      v-if="speedResults[ep.endpoint]" class="latency font-mono"
                      :class="['testing', 'timed'].includes(speedResults[ep.endpoint].status) ? 'text-[#8ae7d3]' : 'text-[#ffbdbd]'"
                      role="status" aria-live="polite"
                    >{{ speedResultText(ep.endpoint) }}</span>
                  </div>
                </li>
              </ul>
            </aside>
          </div>
        </div>

        <div class="clients">
          <span class="client-caption">{{ t('home.guide.supported') }}</span>
          <span class="claude"><PlatformIcon platform="anthropic" size="lg" />Claude Code</span>
          <span class="openai"><PlatformIcon platform="openai" size="lg" />Codex</span>
          <span class="gemini"><PlatformIcon platform="gemini" size="lg" />Gemini CLI</span>
          <span><Icon name="terminal" />{{ t('home.guide.compatible') }}</span>
        </div>
      </div>

      <HomeGuide :endpoint="endpointCards[0].endpoint" :logo="siteLogo || '/logo.svg'" :registration="registration" />

      <section id="finish" class="home-width text-center">
        <div class="finish-logo"><img :src="siteLogo || '/logo.svg'" alt="" /></div>
        <h2 class="ice-text">{{ t('home.guide.finish.title') }}</h2>
        <p>{{ t('home.guide.finish.intro', { site: siteName }) }}</p>
        <div class="actions justify-center">
          <router-link :to="startPath" class="home-primary">{{ startLabel }} <Icon name="arrowRight" size="sm" /></router-link>
          <router-link v-if="showModelPlazaEntry" to="/model-plaza" class="home-secondary">{{ t('home.guide.browse') }}</router-link>
          <a v-else href="#quickstart" class="home-secondary">{{ t('home.guide.start') }}</a>
        </div>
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
import '@/styles/public-page.css'
import { useI18n } from 'vue-i18n'
import { useAuthStore, useAppStore } from '@/stores'
import LocaleSwitcher from '@/components/common/LocaleSwitcher.vue'
import Icon from '@/components/icons/Icon.vue'
import PlatformIcon from '@/components/common/PlatformIcon.vue'
import HomeOrbit from '@/components/home/HomeOrbit.vue'
import HomeGuide from '@/components/home/HomeGuide.vue'
import HomeSectionNav from '@/components/home/HomeSectionNav.vue'
import HomeBackground from '@/components/home/HomeBackground.vue'
import { sanitizeUrl } from '@/utils/url'
import { FeatureFlags, isFeatureFlagEnabled } from '@/utils/featureFlags'
import { useClipboard } from '@/composables/useClipboard'
import { useDarkPage } from '@/composables/useDarkPage'

const { t } = useI18n()

const heroCanvas = ref<HTMLCanvasElement | null>(null)
const menuOpen = ref(false)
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
  --claude: #f5a88a;
  --gemini: #91baff;
  --openai: #e8f3ff;
  --ui-radius-md: 10px;
  --ui-radius-lg: 14px;
  --ui-radius-xl: 18px;
  --ui-radius-2xl: 20px;
  overflow-x: clip;
}
.landing :deep(.home-width) {
  width: min(1200px, 88%);
  margin-inline: auto;
}
.landing :deep(.glass-panel) { border-radius: var(--ui-radius-2xl); }
.landing :deep(.ice-text) {
  color: var(--ice);
  background: linear-gradient(110deg, #bffff8, #78e4ff 34%, #75baff 72%, #a8baff);
  background-clip: text;
  -webkit-text-fill-color: transparent;
}
.site-bar {
  height: var(--bar);
  background: linear-gradient(180deg, #040a18d9, #050c1b99);
  border-bottom: 1px solid #c6e1ff17;
  -webkit-backdrop-filter: blur(22px);
  backdrop-filter: blur(22px);
}
.top-links {
  margin-inline: auto;
  align-items: center;
  display: flex;
  gap: clamp(18px, 2.5vw, 40px);
  font-size: .91rem;
  white-space: nowrap;
  color: var(--copy);
}
.top-links a { padding-block: 10px; position: relative; transition: color .2s; }
.top-links a::after {
  content: '';
  position: absolute;
  inset: auto 0 0;
  height: 1px;
  background: linear-gradient(90deg, transparent, var(--ice), transparent);
  opacity: 0;
  transition: opacity .2s;
}
.top-links a:hover, footer a:hover { color: white; }
.top-links a[aria-current] { color: var(--ice); }
.top-links a:is(:hover, :focus-visible, [aria-current])::after { opacity: 1; }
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
.sign-in, .home-secondary {
  border: 1px solid #bedfff40;
  background-color: #c0dbff0f;
  box-shadow: inset 0 1px 0 #ffffff0a;
}
.sign-in {
  order: 1;
  min-height: 40px;
  padding-inline: 19px;
  border-radius: 11px;
  font-size: .88rem;
  gap: 9px;
}
.sign-in:hover, .home-secondary:hover {
  background-color: #addcff21;
  border-color: #cdecff70;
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
.hero-copy { position: relative; }
.kicker {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  color: var(--ice);
  font-size: .75rem;
  font-weight: 600;
  letter-spacing: .16em;
}
.kicker::after {
  content: '';
  width: 66px;
  height: 1px;
  background: linear-gradient(90deg, #8cecffa6, transparent);
}
.kicker svg { width: 18px; height: 18px; }
h1 {
  margin: 1.4rem 0 1.65rem;
  color: #f7fbff;
  font-size: clamp(2rem, 4.72vw, 4.18rem);
  line-height: 1.2;
  letter-spacing: -.045em;
  font-weight: 660;
  text-wrap: balance;
}
h1 .ice-text { white-space: nowrap; }
h1:lang(en) { font-size: clamp(2rem, 4.25vw, 3.68rem); line-height: 1.11; }
.hero-copy p, #finish p {
  font-size: clamp(1rem, 1.24vw, 1.1rem);
  line-height: 1.85;
  color: var(--copy);
  text-wrap: pretty;
  overflow-wrap: anywhere;
}
.hero-copy p { max-width: 29em; }
.actions { margin-top: 2.4rem; flex-wrap: wrap; gap: 14px; }
.home-primary, .home-secondary {
  min-height: 51px;
  padding-inline: 24px;
  border-radius: 13px;
  font-size: .96rem;
}
.home-primary {
  min-width: 128px;
  background: var(--public-action);
  color: #03152b;
  box-shadow: inset 0 1px 0 #e7feffbd, 0 6px 30px -5px #38baff47;
}
.home-primary:hover { box-shadow: inset 0 1px white, 0 6px 32px -3px #47b6ff70; }
.home-secondary svg { color: var(--ice); }
.visual {
  display: grid;
  justify-items: center;
  grid-template-columns: minmax(0, 1fr);
  gap: 14px;
}
.endpoint {
  width: min(100%, 466px);
  padding: 19px 20px 17px;
}
.endpoint h2 { color: #e5f2ff; }
.endpoint h2 svg { color: var(--ice); }
.window-dots { display: flex; gap: 5px; }
.window-dots i { width: 5px; height: 5px; border-radius: 50%; background-color: #a4d9ff; }
.window-dots i:nth-child(2) { opacity: .6; }
.window-dots i:nth-child(3) { opacity: .3; }
.endpoint-line, .endpoint-info, .endpoint-line button { display: flex; align-items: center; }
.endpoint-line {
  padding: 5px 6px 5px 14px;
  gap: 4px;
  margin-top: 15px;
  border-radius: 12px;
  color: #d7efff;
  background: #030b1ba6;
  box-shadow: inset 0 2px 6px #0306142e;
  border: 1px solid var(--line);
}
.address { font-size: .84rem; overflow-wrap: anywhere; user-select: all; }
.endpoint-line button {
  justify-content: center;
  gap: 6px;
  min-height: 36px;
  min-width: 36px;
  font-size: .8rem;
  border-radius: 8px;
  padding-inline: 9px;
  color: var(--copy);
  transition: color .2s, background-color .2s;
}
.endpoint-line button + button {
  color: #d6f4ff;
  background: #9ad6ff1a;
  box-shadow: inset 0 0 0 1px #bceaff14;
}
.endpoint-line button:hover { color: white; background: #abdfff2b; }
.endpoint-line button:disabled { color: var(--ice); cursor: wait; }
.endpoint-line button.copied { color: #94efd3; background-color: #6ce5c91f; }
.endpoint-info {
  flex-wrap: wrap;
  margin-top: 12px;
  font-size: .77rem;
  line-height: 1.55;
  color: var(--muted);
  gap: 6px 10px;
  overflow-wrap: anywhere;
}
.endpoint-name { color: #c3e4ff; font-weight: 500; }
.description { padding-left: 10px; border-left: 1px solid var(--line); }
.latency { margin-left: auto; }
.clients {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: clamp(26px, 4.8vh, 64px) 3%;
  color: #dce8f6;
  font-size: clamp(.9rem, 1.29vw, 1.15rem);
  letter-spacing: -.025em;
  font-weight: 540;
}
/* Keep the horizon above the client labels at any aspect ratio. */
.clients::before {
  content: '';
  pointer-events: none;
  position: absolute;
  z-index: -1;
  width: 180vw;
  height: 300px;
  left: 50%;
  top: -20px;
  transform: translateX(-50%);
  border-radius: 50% 50% 0 0;
  background: linear-gradient(#08162e, #040c1b7a 28%, transparent 100%);
  box-shadow: 0 -1px 0 #69caff78, 0 -4px 18px #2584ff45, 0 -20px 64px #257aff38;
  clip-path: inset(-120px 0 0);
}
.clients::after {
  content: '';
  pointer-events: none;
  position: absolute;
  inset: -23px 24% auto;
  height: 6px;
  background: radial-gradient(ellipse closest-side, #93eeff9c, transparent);
  filter: blur(2px);
}
.clients span { display: inline-flex; align-items: center; gap: .65rem; }
.clients svg { width: 1.3em; height: 1.3em; flex: none; color: var(--muted); }
.claude svg { color: var(--claude); }
.openai svg { color: var(--openai); }
.gemini svg { color: var(--gemini); }
.clients .client-caption {
  font-weight: 450;
  font-size: .82rem;
  color: var(--muted);
  letter-spacing: .08em;
}
.client-caption::after { content: ''; width: 32px; height: 1px; background: #a6cfff4a; }
#finish {
  border-top: 1px solid var(--line);
  min-height: 70svh;
  display: grid;
  place-items: center;
  align-content: center;
  padding-block: 6rem;
  background: radial-gradient(ellipse 48% 50% at 50% 40%, #2365d139, transparent);
}
.finish-logo {
  width: 82px;
  height: 82px;
  padding: 9px;
  border: 1px solid #cae5ff3b;
  border-radius: 24px;
  margin-bottom: 2.2rem;
  background: #d0ebff14;
  box-shadow: 0 0 0 8px #97d2ff0d, 0 0 0 22px #97d2ff08, 0 0 90px #53a5ff66;
}
.finish-logo img { width: 100%; height: 100%; object-fit: contain; border-radius: 16px; }
#finish h2 {
  font-size: clamp(2.2rem, 4vw, 3.6rem);
  font-weight: 640;
  line-height: 1.24;
  letter-spacing: -.045em;
  margin-bottom: 18px;
  text-wrap: balance;
}
footer { color: var(--muted); border-top: 1px solid var(--line); overflow-wrap: anywhere; }
footer .brand { font-size: 1rem; }
footer .brand img { width: 26px; height: 26px; }

@media (prefers-reduced-motion: no-preference) {
  .home-primary:hover, .home-secondary:hover { transform: translateY(-2px); }
  .sign-in svg, .home-primary svg, .home-secondary svg { transition: transform .2s; }
  .sign-in:hover svg, .home-primary:hover svg { transform: translateX(3px); }
  .home-secondary:hover svg { transform: translateY(2px); }
  .home-primary:active, .home-secondary:active { transform: translateY(0); }
}
@media (min-width: 1024px) and (max-height: 780px) {
  .hero { padding-block: 18px 40px; }
  .visual { gap: 6px; }
  .visual :deep(.orbit) { max-width: 66vh; }
  .clients { padding-block: 28px; }
}
@media (max-width: 1180px) {
  .top-links { gap: 1.6vw; font-size: .87rem; }
  .clients { padding-inline: 0; }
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
  .clients { font-size: .87rem; }
  .client-caption::after { display: none; }
}
@media (min-width: 768px) and (max-width: 880px) {
  .endpoint { padding-inline: 12px; }
  .endpoint-line { padding-inline: 9px 4px; gap: 0; }
  .endpoint-line button { padding-inline: 5px; }
  .address { font-size: .74rem; }
}
@media (max-width: 767px) {
  .landing { --bar: 64px; }
  .landing :deep(.home-width) { width: calc(100% - 40px); }
  .brand { margin-right: auto; }
  .sign-in { min-height: 36px; padding-inline: 14px; gap: 6px; font-size: .83rem; }
  .menu-button[aria-expanded="true"] { background-color: #bbcfff14; border-radius: 10px; }
  .top-links {
    display: none;
    position: absolute;
    inset: calc(100% + 8px) 16px auto;
    padding: 12px;
    background: linear-gradient(120deg, #101e35, #081224);
    border: 1px solid var(--line);
    box-shadow: 0 14px 45px #01061688;
    border-radius: 16px;
    max-height: 75svh;
    overflow: auto;
  }
  .top-links.menu-open { display: grid; grid-template-columns: repeat(2, 1fr); gap: 2px; }
  .top-links a { padding: 13px; border-radius: 8px; }
  .top-links a:hover, .top-links a[aria-current] { background: #abcfff12; }
  .top-links a::after { display: none; }
  .hero {
    grid-template-columns: minmax(0, 1fr);
    gap: clamp(14px, 2.6svh, 32px);
    padding-block: clamp(30px, 5svh, 54px) 42px;
  }
  .hero-copy { text-align: center; }
  .hero-copy p { margin-inline: auto; font-size: .94rem; line-height: 1.75; text-wrap: balance; }
  .kicker { font-size: .69rem; letter-spacing: .14em; }
  .kicker::after { display: none; }
  h1 { font-size: clamp(1.8rem, 9.7vw, 3.3rem); margin: 1rem 0; }
  h1:lang(en) { font-size: clamp(1.6rem, 8.3vw, 3rem); }
  .actions { justify-content: center; margin-top: 1.45rem; gap: 10px; }
  .home-primary, .home-secondary { font-size: .87rem; min-height: 46px; padding-inline: 16px; gap: 7px; }
  .visual { max-width: 440px; margin: auto; width: 100%; gap: 9px; }
  .clients { display: grid; grid-template-columns: auto auto; row-gap: 1.6rem; justify-content: space-evenly; }
  .clients .client-caption { display: none; }
  .clients::before { height: 200px; top: -14px; }
  .clients::after { top: -17px; }
  .endpoint-line button { min-width: 38px; min-height: 38px; }
  footer .brand { width: 100%; }
}
@media (max-width: 400px) {
  .sign-in svg { display: none; }
  .clients { font-size: .77rem; }
  .endpoint { padding: 14px; }
  .endpoint-info { font-size: .73rem; }
  .address { font-size: .74rem; }
  .actions:lang(en) > * { flex: 1 0 auto; padding-inline: 10px; }
}
@media (max-width: 359px) {
  .site-bar .home-width { width: calc(100% - 24px); gap: 4px; }
  .home-primary, .home-secondary { padding-inline: 12px; }
  .clients span { gap: .35rem; }
}
</style>
