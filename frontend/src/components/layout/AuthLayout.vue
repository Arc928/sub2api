<template>
  <div v-if="homeBackground" class="auth-shell public-page">
    <header class="auth-header">
      <component
        :is="appStore.backendModeEnabled ? 'div' : 'RouterLink'"
        v-if="settingsLoaded"
        class="brand"
        v-bind="appStore.backendModeEnabled ? {} : { to: '/home' }"
      >
        <img :src="siteLogo || '/logo.svg'" alt="" />
        <span class="truncate">{{ siteName }}</span>
      </component>
      <div class="auth-tools">
        <router-link v-if="settingsLoaded && !appStore.backendModeEnabled" to="/home" class="back-home">
          <Icon name="arrowLeft" size="sm" aria-hidden="true" />
          {{ t('auth.backToHome') }}
        </router-link>
        <div class="language">
          <Icon name="globe" size="sm" aria-hidden="true" />
          <LocaleSwitcher />
        </div>
      </div>
    </header>

    <main class="auth-main">
      <AuthArtwork
        :site-name="siteName"
        :logo="siteLogo || '/logo.svg'"
        :subtitle="appStore.cachedPublicSettings?.site_subtitle || ''"
        particle-patterns="ai openai grok"
      />
      <div class="auth-card public-panel">
        <slot />
        <div v-if="$slots.footer" class="auth-links">
          <slot name="footer" />
        </div>
      </div>
    </main>
    <footer class="copyright">&copy; {{ currentYear }} {{ siteName }} · {{ t('home.footer.allRightsReserved') }}</footer>
  </div>

  <!-- OAuth callbacks and completion screens keep their compact layout. -->
  <div v-else class="relative isolate flex min-h-screen items-center justify-center overflow-hidden bg-canvas p-4 dark:bg-dark-950">
    <div class="relative z-10 w-full max-w-md">
      <div class="mb-8 text-center">
        <template v-if="settingsLoaded">
          <img :src="siteLogo || '/logo.svg'" alt="Logo" class="mb-4 inline-block h-16 w-16 object-contain" />
          <h1 class="mb-2 text-2xl font-bold text-ink dark:text-gray-50">{{ siteName }}</h1>
          <p class="text-sm text-gray-500 dark:text-dark-200">{{ siteSubtitle }}</p>
        </template>
      </div>
      <div class="card p-6 sm:p-8"><slot /></div>
      <div class="mt-6 text-center text-sm"><slot name="footer" /></div>
      <div class="mt-8 text-center text-xs text-gray-500 dark:text-dark-300">
        &copy; {{ currentYear }} {{ siteName }}. All rights reserved.
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { useAppStore } from '@/stores'
import { useDarkPage } from '@/composables/useDarkPage'
import { sanitizeUrl } from '@/utils/url'
import AuthArtwork from '@/components/auth/AuthArtwork.vue'
import LocaleSwitcher from '@/components/common/LocaleSwitcher.vue'
import Icon from '@/components/icons/Icon.vue'
import '@/styles/public-page.css'

const props = withDefaults(defineProps<{ homeBackground?: boolean }>(), { homeBackground: false })
useDarkPage(() => props.homeBackground)

const { t } = useI18n()
const appStore = useAppStore()

const siteName = computed(() => appStore.siteName || 'Sub2API')
const siteLogo = computed(() => sanitizeUrl(appStore.siteLogo || '', { allowRelative: true, allowDataUrl: true }))
const siteSubtitle = computed(() => appStore.cachedPublicSettings?.site_subtitle || 'Subscription to API Conversion Platform')
const settingsLoaded = computed(() => appStore.publicSettingsLoaded)
const currentYear = new Date().getFullYear()

onMounted(() => {
  appStore.fetchPublicSettings()
})
</script>

<style scoped>
.auth-shell {
  --ui-radius-lg: 12px;
  --ui-radius-xl: 16px;
  --ui-dark-300: 160 180 205;
  --ui-dark-400: 153 175 204;
  --ui-dark-500: 118 143 178;
  --ui-dark-700: 38 56 80;
  --ui-primary-300: 155 219 255;
  --ui-primary-400: 128 203 255;
  isolation: isolate;
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  min-height: 100svh;
  overflow: clip;
}
.auth-header, .auth-tools, .back-home {
  display: flex;
  align-items: center;
}
.auth-header {
  position: relative;
  z-index: 2;
  width: min(1200px, 88%);
  height: 80px;
  margin-inline: auto;
  gap: 16px;
}
.auth-tools {
  margin-left: auto;
  flex: none;
  gap: 6px;
  padding: 4px;
  border-radius: 999px;
  color: white;
  font-size: 13px;
}
.back-home {
  gap: 8px;
  min-height: 32px;
  padding-inline: 12px;
  border-radius: 999px;
  transition: background-color .18s;
}
.back-home:hover { background: var(--glass-hover); }
.auth-main {
  flex: 1;
  display: grid;
  width: min(88%, 1100px);
  margin-inline: auto;
  grid-template-columns: minmax(0, 1fr) clamp(398px, 38vw, 456px);
  align-items: center;
  gap: clamp(48px, 8vw, 120px);
  padding-block: 20px 34px;
}

.auth-card {
  min-width: 0;
  padding: clamp(30px, 3vw, 42px);
  border-radius: clamp(24px, 3vw, 36px);
}
.auth-card :deep(.auth-content),
.auth-card :deep(.auth-form) {
  display: flex;
  flex-direction: column;
  gap: 28px;
}
.auth-card :deep(.auth-form) { gap: 20px; }
.auth-card :deep(.auth-heading h1) {
  font-size: clamp(27px, 2.4vw, 32px);
  font-weight: 650;
  letter-spacing: -.025em;
  line-height: 1.25;
  text-wrap: balance;
  color: #f8fbff;
}
.auth-card :deep(.auth-heading p) {
  margin-top: 8px;
  line-height: 1.65;
  color: var(--muted);
  overflow-wrap: anywhere;
}
.auth-card :deep(.input-label) {
  color: #e4efff;
  font-weight: 500;
  margin-bottom: 8px;
}
.auth-card :deep(.input-hint) {
  color: var(--muted);
  margin-top: 6px;
  line-height: 1.5;
}
.auth-card :deep(.auth-field) {
  position: relative;
  display: flex;
  align-items: center;
  color: #dae7f8;
}
.auth-card :deep(.auth-field > svg) {
  position: absolute;
  left: 15px;
  pointer-events: none;
  transition: color .18s;
}
.auth-card :deep(.auth-field:focus-within) { color: var(--accent); }
.auth-card :deep(.password-toggle) {
  display: grid;
  place-items: center;
  width: 44px;
  position: absolute;
  inset: 2px 2px 2px auto;
  border-radius: 10px;
  color: var(--muted);
  transition: color .18s, background-color .18s;
}
.auth-card :deep(.password-toggle:hover:enabled) { background-color: #bbdcff0e; color: #eefaff; }
.auth-card :deep(.password-toggle:focus-visible) { outline-offset: -2px; }

.auth-card :deep(.input) {
  min-width: 0;
  height: 50px;
  border-radius: 999px;
  border: 1px solid var(--glass-control-border);
  background: var(--glass-control);
  color: white;
  caret-color: white;
  box-shadow: none;
  transition: background-color .18s, border-color .18s, box-shadow .18s;
}
.auth-card :deep(.input::placeholder) { color: #e0e7f3; }
.auth-card :deep(.input:where(:hover:enabled)) { border-color: #ffffff61; }
.auth-card :deep(.input:focus) {
  background-color: var(--glass-hover);
  border-color: #ffffffbf;
  box-shadow: 0 0 0 3px #ffffff1a;
}
.auth-card :deep(.input.input-valid) { border-color: #53d6b7; }
.auth-card :deep(.input.input-error) { border-color: #ff919b; }
.auth-card :deep(.input.input-error:focus) { box-shadow: 0 0 0 3px #ff919b20; }
.auth-card :deep(.input:disabled) { opacity: .72; }
.auth-card :deep(.input:-webkit-autofill) {
  -webkit-text-fill-color: #f0f7ff;
  -webkit-box-shadow: inset 0 0 0 60px #0b1930;
}
.auth-card :deep(.verification-code) {
  height: 56px;
  font-size: 22px;
  letter-spacing: .5em;
  text-indent: .5em;
}
.auth-card :deep(.auth-notice.warning) { --status: 255 205 129; }
.auth-card :deep(.auth-notice.success) { --status: 117 232 198; }
.auth-card :deep(.auth-notice) {
  background: rgb(var(--status) / 6%);
  border: 1px solid rgb(var(--status) / 18%);
  border-radius: 14px;
  color: rgb(var(--status));
  line-height: 1.6;
}
.auth-card :deep(.auth-notice h3) { color: inherit; }
.auth-card :deep(.auth-notice p + p), .auth-card :deep(.auth-notice h3 + p) { color: var(--copy); }
.auth-card :deep(.notice-icon) {
  display: grid;
  place-items: center;
  width: 48px;
  height: 48px;
  border-radius: 50%;
  background: rgb(var(--status) / 10%);
}

.auth-card :deep(.btn) {
  min-height: 46px;
  height: auto;
  border-radius: 999px;
  padding: 11px 16px;
  box-shadow: none;
  line-height: 1.5;
  overflow-wrap: anywhere;
  transition: background-color .18s, border-color .18s, box-shadow .2s, filter .18s;
}
.auth-card :deep(.btn-primary) {
  min-height: 50px;
  gap: 10px;
  font-size: 15px;
  font-weight: 600;
}
.auth-card :deep(.auth-form > .btn-primary) { margin-top: 6px; }
.auth-card :deep(.btn-primary:active:not(:disabled)) { filter: brightness(.94); }
.auth-card :deep(.btn-secondary) {
  color: white;
  background: var(--glass-control);
  border: 1px solid var(--glass-control-border);
}
.auth-card :deep(.btn-secondary:hover:enabled) { background-color: var(--glass-hover); }
@media (prefers-reduced-motion: no-preference) {
  .auth-card :deep(.btn) { transition: background-color .18s, border-color .18s, box-shadow .2s, filter .18s, scale .2s; }
  .auth-card :deep(.btn:active:enabled) { scale: .97; }
}
.auth-card :deep(.btn:disabled) { opacity: .55; box-shadow: none; cursor: not-allowed; }
.auth-card :deep(.auth-divider) {
  display: flex;
  align-items: center;
  gap: 14px;
  color: var(--muted);
  font-size: 12px;
}
.auth-card :deep(.auth-divider::before),
.auth-card :deep(.auth-divider::after) {
  content: '';
  flex: 1;
  height: 1px;
  background: var(--line);
}
.auth-links {
  margin-top: 26px;
  text-align: center;
  color: var(--muted);
}
.auth-links :deep(button), .auth-card :deep(a:not(.btn)) {
  color: var(--accent);
  font-weight: 540;
  transition: color .18s;
}
.auth-links :deep(button:hover), .auth-card :deep(a:not(.btn):hover) { color: #e1faff; }
.copyright {
  padding: 20px 18px 26px;
  text-align: center;
  font-size: 12px;
  color: #869ab8;
  overflow-wrap: anywhere;
}

/* Keep long registration forms comfortable on shorter screens. */
.auth-card :deep(.registration) { gap: 22px; }
.auth-card :deep(.registration .auth-form) { gap: 15px; }
.auth-card :deep(.registration .input) { height: 46px; }
.auth-card :deep(.registration .input-label) { margin-bottom: 6px; }
@media (prefers-reduced-motion: no-preference) {
  .auth-card :deep(.login-arrow), .back-home > svg { transition: transform .2s; }
  .auth-card :deep(.btn-primary:hover:enabled .login-arrow) { transform: translateX(3px); }
  .back-home:hover > svg { transform: translateX(-3px); }
}
@media (max-height: 900px) {
  .auth-main { padding-block: 12px 20px; }
  .auth-card { padding-block: 30px; }
  .auth-links { margin-top: 22px; }
  .copyright { padding-block: 12px 20px; }
}
@media (max-width: 1023px) {
  .auth-header, .auth-main { width: 91%; }
}
@media (max-width: 940px) {
  .auth-main {
    width: min(456px, 100% - 32px);
    grid-template-columns: minmax(0, 1fr);
    align-content: center;
    gap: 12px;
    padding-block: 4px 10px;
  }
  .auth-card { padding: clamp(24px, 7vw, 36px); }
  .auth-main:has(.registration) { --art-width: clamp(164px, 100svh - 660px, 250px); }
  .auth-card :deep(.registration .auth-form) { gap: 12px; }
  .auth-card :deep(.input:not([inputmode="numeric"])) { font-size: 16px; }
  .copyright { padding: 20px 16px; }
}
@media (max-width: 767px) {
  .auth-header { width: calc(100% - 40px); height: 64px; gap: 8px; }
  .auth-card { padding-inline: clamp(18px, 5.6vw, 32px); }
  .auth-card :deep(.auth-content) { gap: 20px; }
  .auth-card :deep(.auth-form) { gap: 16px; }
  .auth-card :deep(.input:not(.verification-code)) { height: 48px; }
  .auth-links { margin-top: 20px; }
}
@media (max-width: 940px) and (max-height: 730px) {
  .auth-card { padding-block: 21px; }
  .copyright { padding-block: 10px 16px; }
}
@media (max-width: 405px) {
  .back-home { display: none; }
  .auth-card :deep(.auth-field .input::placeholder) { font-size: clamp(13px, 4vw, 15px); }
}
@media (max-width: 359px) {
  .auth-main { width: calc(100% - 24px); }
  .auth-card { padding-inline: 14px; }
}
</style>
