import type { TrilogyId } from './trilogy-types'

/** Admission is separate from saved progress and the full historical registry. */
export const TRILOGY_AVAILABILITY: Readonly<Record<TrilogyId, boolean>> = {
  ch3: true,
  ch4: true,
  ch5: Boolean(import.meta.env?.DEV && import.meta.env.VITE_CH5_PREVIEW === '1'),
}

export const isTrilogyPlayable = (id: TrilogyId) => TRILOGY_AVAILABILITY[id]
