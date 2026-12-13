export interface ModelAllowlistConfig {
  enabled: boolean
  models: string[]
}

export interface ModelAllowlistItem {
  id: string
  selected: boolean
}

export interface ModelAllowlistState {
  enabled: boolean
  items: ModelAllowlistItem[]
}

// 自定义条目校验错误码，由视图映射为 i18n 提示。
export type ModelAllowlistAddError = 'empty' | 'duplicate'

export const createModelAllowlistState = (
  config?: Partial<ModelAllowlistConfig> | null,
): ModelAllowlistState => ({
  enabled: config?.enabled ?? false,
  items: normalizeModels(config?.models ?? []).map(id => ({ id, selected: true })),
})

export const hydrateModelAllowlistState = (
  config: Partial<ModelAllowlistConfig> | null | undefined,
  candidates: string[],
): ModelAllowlistState => {
  const state = createModelAllowlistState(config)
  setModelAllowlistCandidates(state, candidates)
  return state
}

export const setModelAllowlistCandidates = (
  state: ModelAllowlistState,
  candidates: string[],
) => {
  // 候选只供选择。首次加载和刷新都不自动授权，也不重置手动选择和排序。
  const known = new Set(state.items.map(item => item.id.toLowerCase()))
  for (const id of normalizeModels(candidates)) {
    if (!known.has(id.toLowerCase())) state.items.push({ id, selected: false })
  }
}

// 只对已知类型的档位做界面分组，不生成新的请求 ID 或通配符。
export const antigravityModelFamily = (id: string): string => {
  if (id.includes('*')) return id
  return id.replace(/^((?:gemini-|claude-).+)-(low|medium|high|xhigh|tiered|thinking)$/i, '$1')
}

export const toggleModelAllowlistItem = (
  state: ModelAllowlistState,
  modelID: string,
) => {
  const item = state.items.find(item => item.id === modelID)
  if (item) {
    item.selected = !item.selected
  }
}

export const setModelAllowlistSelection = (items: ModelAllowlistItem[], selected: boolean) => {
  for (const item of items) item.selected = selected
}

export const invertModelAllowlistSelection = (items: ModelAllowlistItem[]) => {
  items.forEach(item => {
    item.selected = !item.selected
  })
}

export const moveModelAllowlistItem = (
  state: ModelAllowlistState,
  fromIndex: number,
  toIndex: number,
) => {
  if (
    fromIndex === toIndex ||
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= state.items.length ||
    toIndex >= state.items.length
  ) {
    return
  }
  const [item] = state.items.splice(fromIndex, 1)
  state.items.splice(toIndex, 0, item)
}

// addCustomModelAllowlistItem 把手工输入的条目追加到白名单末尾（选中状态）。
// 去重；`*` 可出现在任意位置。返回错误码或 null（成功）。
export const addCustomModelAllowlistItem = (
  state: ModelAllowlistState,
  raw: string,
): ModelAllowlistAddError | null => {
  const entry = raw.trim()
  if (!entry) {
    return 'empty'
  }
  if (state.items.some(item => item.id.toLowerCase() === entry.toLowerCase())) {
    return 'duplicate'
  }
  state.items.push({ id: entry, selected: true })
  return null
}

export const buildModelAllowlistConfig = (
  state: ModelAllowlistState,
): ModelAllowlistConfig => ({
  enabled: state.enabled,
  models: state.items.filter(item => item.selected).map(item => item.id),
})

export const selectedModelAllowlistCount = (state: ModelAllowlistState): number =>
  state.items.filter(item => item.selected).length

const normalizeModels = (models: string[]): string[] => {
  const seen = new Set<string>()
  const out: string[] = []
  for (const raw of models) {
    const model = raw.trim()
    if (!model || seen.has(model.toLowerCase())) {
      continue
    }
    seen.add(model.toLowerCase())
    out.push(model)
  }
  return out
}
