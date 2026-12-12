import type { TrilogyProgress, TrilogyTool } from './trilogy-types'

/** Keep each comparison per node. The old 'observed' bit only meant one control changed. */
export const petActions = {
  decay: ['half', 'quarter'],
  coincidence: ['pair', 'true', 'scatter', 'random', 'reject'],
  fusion: ['ct', 'pet', 'overlay', 'shift', 'restore'],
  collimator: ['length', 'pulse'],
  spect: ['four', 'sixteen', 'sixtyFour'],
  counting: ['single', 'pin', 'batch', 'full'],
} as const
export type PetAction = typeof petActions[keyof typeof petActions][number]

export function toolReady(tool: TrilogyTool, saved: TrilogyProgress['tools'][string]): boolean {
  if (tool.kind !== 'pet') return true
  return tool.task in petActions && petActions[tool.task as keyof typeof petActions].every(key => saved.actions?.includes(key))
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
