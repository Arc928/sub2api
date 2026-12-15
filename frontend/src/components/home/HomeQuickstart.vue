<template>
  <div class="glass-panel editor min-w-0 overflow-hidden">
    <div class="client-tabs" role="group" :aria-label="t('home.guide.quickstart.client')">
      <button
        v-for="(client, i) in clients" :key="client.name" type="button"
        :aria-pressed="selected === i" @click="selected = i; copied = false"
      >
        <PlatformIcon v-if="client.platform" :platform="client.platform" :data-platform="client.platform" size="md" />
        <Icon v-else name="terminal" size="sm" />
        {{ client.name }}
      </button>
    </div>
    <div class="source">
      <div class="toolbar">
        <span class="flex min-w-0 items-center gap-2 font-mono">
          <Icon name="terminal" class="shrink-0" size="sm" />{{ current.path }}
        </span>
        <button type="button" class="copy" :class="{ copied }" @click="copyToClipboard(current.code, t('home.endpointCard.copied'))">
          <Icon :name="copied ? 'check' : 'copy'" size="sm" />
          {{ t(copied ? 'home.endpointCard.copied' : 'home.endpointCard.copy') }}
        </button>
      </div>
      <pre tabindex="0"><code><span v-for="(part, i) in tokens" :key="i" :class="part.kind"><wbr v-if="part.kind === 'string'"/>{{ part.text }}</span></code></pre>
    </div>
    <p class="hint flex items-start gap-2.5">
      <Icon name="infoCircle" class="mt-1 shrink-0" size="sm" />
      <span class="min-w-0 break-words">{{ t(current.hint) }}</span>
    </p>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import PlatformIcon from '@/components/common/PlatformIcon.vue'
import Icon from '@/components/icons/Icon.vue'
import { useClipboard } from '@/composables/useClipboard'

const props = defineProps<{ endpoint: string }>()
const { t } = useI18n()
const { copyToClipboard, copied } = useClipboard()
const selected = ref(0)

const clients = computed(() => {
  const url = new URL(props.endpoint)
  url.search = ''
  url.hash = ''
  const base = url.href.replace(/\/+$/, '').replace(/\/v1$/, '')
  const v1 = JSON.stringify(base + '/v1')
  const shell = "'" + base.replace(/'/g, "'\\''") + "'"
  const terminal = t('home.guide.quickstart.terminal')
  const hint = 'home.guide.quickstart.hint'
  return [
    {
      name: 'Claude Code', platform: 'anthropic', path: terminal, hint,
      code: `export ANTHROPIC_BASE_URL=${shell}
export ANTHROPIC_AUTH_TOKEN="sk-..."

claude`
    },
    {
      name: 'Codex', platform: 'openai', path: '~/.codex/config.toml', hint: 'home.guide.quickstart.codexHint',
      code: `model_provider = "gateway"

[model_providers.gateway]
name = "Gateway"
base_url = ${v1}
env_key = "GATEWAY_API_KEY"
wire_api = "responses"`
    },
    {
      name: 'Gemini CLI', platform: 'gemini', path: terminal, hint,
      code: `export GOOGLE_GEMINI_BASE_URL=${shell}
export GEMINI_API_KEY="sk-..."

gemini`
    },
    {
      name: 'OpenAI SDK', platform: null, path: 'Python', hint,
      code: `from openai import OpenAI

client = OpenAI(
    base_url=${v1},
    api_key="sk-...",
)
print(client.models.list())`
    }
  ] as const
})
const current = computed(() => clients.value[selected.value])

// Keep a single source for the highlighted example and the copied text.
const tokens = computed(() => current.value.code
  .split(/("[^"]*"|'[^']*'|\b(?:export|from|import|print)\b)/g)
  .map((text, i) => ({ text, kind: i % 2 === 0 ? '' : /^['"]/.test(text) ? 'string' : 'keyword' })))
</script>

<style scoped>
.editor { color: var(--copy); }
.client-tabs {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  padding: 10px;
  gap: 4px;
}
.client-tabs button, .copy {
  font-size: .815rem;
  font-weight: 500;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  border-radius: 11px;
  min-height: 44px;
  transition: color .2s, background-color .2s, box-shadow .2s;
}
.client-tabs button:hover, .copy:hover { background: #b2dfff12; color: white; }
.client-tabs button[aria-pressed="true"] {
  background: linear-gradient(135deg, #73cbff22, #7bafff15);
  box-shadow: inset 0 0 0 1px #afe9ff42, inset 0 1px 1px #b2f8ff14, 0 3px 7px #010a1c44;
  color: #f4fbff;
}
.source {
  margin-inline: 10px;
  background: linear-gradient(135deg, #060e20f2, #030a17d9);
  border-radius: 13px;
  border: 1px solid var(--line);
  color: var(--muted);
}
.toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 9px 12px 9px 20px;
  font-size: .79rem;
  overflow-wrap: anywhere;
  border-bottom: 1px solid #a9d4ff1a;
}
.toolbar span svg, .hint svg { color: var(--ice); }
.copy {
  flex-shrink: 0;
  padding-inline: 10px;
  min-height: 34px;
  border-radius: 8px;
  font-size: .78rem;
  color: var(--copy);
  background: #b2dfff0a;
  box-shadow: inset 0 0 0 1px #afdfff24;
}
.copied { color: #97e8cf; }
pre {
  padding: 22px 20px;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  min-height: 222px;
  line-height: 1.9;
  font-size: .86rem;
  color: #c2e7ff;
  border-radius: 0 0 12px 12px;
}
code::after {
  content: '';
  display: inline-block;
  margin-left: 3px;
  width: .5em;
  height: 1em;
  vertical-align: -.14em;
  background: var(--ice);
  box-shadow: 0 0 10px #76cbff66;
}
.string { color: #9eead2; }
.keyword { color: #c6b3ff; }
.hint { padding: 16px 20px; font-size: .835rem; line-height: 1.7; }
@media (max-width: 579px), (min-width: 1024px) and (max-width: 1100px) {
  .client-tabs { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .client-tabs button { min-height: 42px; }
  .toolbar { padding: 8px 10px 8px 13px; font-size: .75rem; }
  .copy { min-height: 38px; }
  pre { font-size: .78rem; padding: 18px 13px; min-height: 188px; }
  .hint { padding: 14px 16px; }
}
@media (max-width: 359px) {
  .toolbar { padding-inline: 8px; gap: 4px; }
  .toolbar span { font-size: .71rem; gap: 4px; letter-spacing: -.02em; }
  .copy { padding-inline: 6px; gap: 5px; }
}
</style>
