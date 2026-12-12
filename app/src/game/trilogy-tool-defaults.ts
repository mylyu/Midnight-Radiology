import type { TrilogyProgress, TrilogyTool } from './trilogy-types'

/** An observed comparison survives a return to the starting view and a reload. */
export function toolReady(tool: TrilogyTool, saved: TrilogyProgress['tools'][string]): boolean {
  if (tool.kind !== 'pet' || saved.observed) return true
  switch (tool.task) {
    case 'decay': return saved.value >= 110
    case 'coincidence': return saved.secondary === 3
    case 'fusion': return saved.value !== 50 || saved.choice === 'CT' || saved.choice === 'PET'
    case 'collimator': return saved.value >= 35
    case 'spect': return saved.value >= 25
    case 'counting': return saved.value > 0
    default: return false
  }
}

/** Display and completion must use the same untouched control values. */
export function trilogyToolDefaults(tool: TrilogyTool) {
  if (tool.kind === 'pet') {
    switch (tool.task) {
      case 'coincidence': return { value: 25, secondary: 0, choice: '真符合' }
      case 'fusion': return { value: 50, secondary: 50, choice: '融合' }
      default: return { value: 0, secondary: 0, choice: '' }
    }
  }
  return tool.kind === 'ultrasound' && tool.task === 'tgc'
    ? { value: 45, secondary: 0, choice: '凸阵' }
    : { value: 25, secondary: 50, choice: tool.kind === 'mri' ? 'T1' : '凸阵' }
}
