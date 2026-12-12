/** Same inputs always give the same ordering, including after a reload. */
export function hash(seed: number, text: string): number {
  let value = seed >>> 0
  for (const c of text) value = Math.imul(value ^ c.charCodeAt(0), 16777619) >>> 0
  return value
}
