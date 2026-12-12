import type { TrilogyProgress, TrilogyTool } from './trilogy-types'

/** All recordable actions, including optional comparisons. Keep legacy keys readable. */
export const petActions = {
  decay: ['half', 'quarter', 'elapsed'],
  coincidence: ['pair', 'true', 'scatter', 'random', 'reject'],
  fusion: ['ct', 'pet', 'overlay', 'shift', 'restore'],
  collimator: ['length', 'pulse'],
  spect: ['four', 'sixteen', 'sixtyFour'],
  counting: ['single', 'pin', 'batch', 'full', 'several'],
} as const
export type PetAction = typeof petActions[keyof typeof petActions][number] | 'demo'

export function toolReady(tool: TrilogyTool, saved: TrilogyProgress['tools'][string]): boolean {
  if (tool.kind !== 'pet') return true
  const saw = (action: PetAction) => !!saved.actions?.includes(action)
  // A single clear comparison is enough. Merely opening the lab/help isn't.
  switch (tool.task) {
    case 'decay': return saw('half') || saw('quarter') || saw('elapsed')
    case 'coincidence': return saw('pair') && (saw('true') || saw('scatter') || saw('random'))
    case 'fusion': return saw('shift') || (saw('ct') && saw('pet'))
    case 'collimator': return saw('length')
    case 'spect': return saw('sixteen') || saw('sixtyFour')
    case 'counting': return saw('several') || saw('full') || saw('batch')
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
