import type { TrilogyId } from './trilogy-types'

export const TRILOGY_ACCESS = {
  ch4: { password: 'mri2027', key: 'mr-ch4-unlock', label: 'MRI章节访问码' },
  ch5: { password: 'pet2028', key: 'mr-ch5-unlock', label: 'PET章节访问码' },
} as const

export type GatedTrilogyId = keyof typeof TRILOGY_ACCESS
const unlockedThisPage = new Set<GatedTrilogyId>()

export function hasTrilogyAccessCode(id: TrilogyId): id is GatedTrilogyId {
  return id === 'ch4' || id === 'ch5'
}

export function checkTrilogyPassword(id: GatedTrilogyId, input: string): boolean {
  const normalized = input.trim()
    .replace(/[！-～]/g, char => String.fromCharCode(char.charCodeAt(0) - 0xfee0))
    .toLowerCase()
  return normalized === TRILOGY_ACCESS[id].password
}

/** Admission lives in the current browser, independently of chapter progress. */
export function isTrilogyUnlocked(id: TrilogyId): boolean {
  if (!hasTrilogyAccessCode(id) || unlockedThisPage.has(id)) return true
  try { return localStorage.getItem(TRILOGY_ACCESS[id].key) === '1' } catch { return false }
}

export function unlockTrilogy(id: GatedTrilogyId, input: string): boolean {
  if (!checkTrilogyPassword(id, input)) return false
  unlockedThisPage.add(id)
  try { localStorage.setItem(TRILOGY_ACCESS[id].key, '1') } catch { /* The page can still admit this chapter. */ }
  return true
}
