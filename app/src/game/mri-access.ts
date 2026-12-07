import { checkTrilogyPassword, isTrilogyUnlocked, TRILOGY_ACCESS, unlockTrilogy } from './trilogy-access'

export const MRI_PASSWORD = TRILOGY_ACCESS.ch4.password
export const MRI_UNLOCK_KEY = TRILOGY_ACCESS.ch4.key
export const checkMriPassword = (input: string) => checkTrilogyPassword('ch4', input)
export const mriUnlocked = () => isTrilogyUnlocked('ch4')
export const unlockMri = (input: string) => unlockTrilogy('ch4', input)
