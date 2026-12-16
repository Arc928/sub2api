// Only the shell example uses the unversioned root. Config files accept JSON-quoted URLs.
const v1 = (base: string) => JSON.stringify(`${base}/v1`)

export const homeClients = [
  {
    name: 'Claude Code', icon: 'anthropic',
    example: (base: string) => `export ANTHROPIC_BASE_URL='${base.replace(/'/g, "'\\''")}'
export ANTHROPIC_AUTH_TOKEN="sk-..."

claude`
  },
  {
    name: 'Codex', icon: 'codex',
    example: (base: string) => `model_provider = "gateway"

[model_providers.gateway]
name = "Gateway"
base_url = ${v1(base)}
env_key = "GATEWAY_API_KEY"
wire_api = "responses"`
  },
  {
    name: 'DSH', icon: 'deepseek',
    example: (base: string) => `- id: llm-pi-ai
  config:
    providers:
      gateway:
        api: openai-completions
        baseURL: ${v1(base)}
        apiKeyEnv: GATEWAY_API_KEY
        models: [{ id: deepseek-v4-pro }]`
  },
  {
    name: 'Grok', icon: 'grok',
    example: (base: string) => `[model."gateway"]
name = "Grok 4.5"
model = "grok-4.5"
base_url = ${v1(base)}
env_key = "XAI_API_KEY"
api_backend = "responses"
context_window = 500000`
  },
  {
    name: 'OMP', icon: 'omp',
    example: (base: string) => `providers:
  gateway:
    baseUrl: ${v1(base)}
    apiKey: GATEWAY_API_KEY
    api: openai-responses
    models:
      - id: gpt-5.4
        name: GPT-5.4`
  },
  {
    name: 'OpenCode', icon: 'opencode_go',
    example: (base: string) => `{
  "model": "openai/gpt-5.4",
  "provider": {
    "openai": { "options": {
      "baseURL": ${v1(base)},
      "apiKey": "{env:GATEWAY_API_KEY}"
    } }
  }
}`
  }
] as const
