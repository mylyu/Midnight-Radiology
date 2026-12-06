/** Small authored activity distribution. Geometry and display scale stay fixed
 * across projection, reconstruction and seeded counting comparisons. */
export const NUCLEAR_SIZE = 64
export const COUNT_SEGMENTS = 20
const COUNT_VIEWS = 64
const COUNTS_PER_ACTIVITY = 1.25

export function fluorine18Remaining(minutes: number) {
  return 2 ** (-minutes / 110)
}

export function nuclearObject(size = NUCLEAR_SIZE) {
  return Float64Array.from({ length: size * size }, (_, i) => {
    const x = (i % size - size / 2) / size, y = (Math.floor(i / size) - size / 2) / size
    if ((x / .36) ** 2 + (y / .44) ** 2 > 1) return 0
    // Both targets have the same detector coordinate at 0°, but separate as
    // the camera turns. Keep a faint body background in every reconstruction.
    let a = .06
    if (((x + .05) / .07) ** 2 + ((y + .13) / .08) ** 2 < 1) a += .74
    if (((x + .05) / .075) ** 2 + ((y - .13) / .08) ** 2 < 1) a += .63
    return a
  })
}

function deposit(data: Float64Array, offset: number, size: number, u: number, strength: number) {
  const left = Math.floor(u), fraction = u - left
  if (left >= 0 && left < size) data[offset + left] += strength * (1 - fraction)
  if (left + 1 >= 0 && left + 1 < size) data[offset + left + 1] += strength * fraction
}

export function emissionProjections(object: Float64Array, angles: number, size = NUCLEAR_SIZE) {
  const data = new Float64Array(angles * size)
  for (let a = 0; a < angles; a++) {
    const theta = a / angles * Math.PI, c = Math.cos(theta), s = Math.sin(theta)
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const u = (x - size / 2) * c + (y - size / 2) * s + size / 2
      deposit(data, a * size, size, u, object[y * size + x])
    }
  }
  return data
}
export function emissionFbp(projections: Float64Array, angles: number, size = NUCLEAR_SIZE) {
  const filtered = new Float64Array(projections.length), out = new Float64Array(size * size)
  // Discrete ramp impulse response; same detector spacing for every view.
  for (let a = 0; a < angles; a++) for (let u = 0; u < size; u++) {
    let sum = projections[a * size + u] * .25
    for (let v = 0; v < size; v++) if (Math.abs(u - v) % 2) sum -= projections[a * size + v] / (Math.PI ** 2 * (u - v) ** 2)
    filtered[a * size + u] = sum
  }
  for (let a = 0; a < angles; a++) {
    const theta = a / angles * Math.PI, c = Math.cos(theta), s = Math.sin(theta)
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const u = (x - size / 2) * c + (y - size / 2) * s + size / 2, lo = Math.floor(u), f = u - lo
      if (lo >= 0 && lo < size - 1) out[y * size + x] += (filtered[a * size + lo] * (1 - f) + filtered[a * size + lo + 1] * f) * Math.PI / angles
    }
  }
  return out
}
export function seededRandom(seed: number) {
  let v = seed >>> 0
  return () => { v ^= v << 13; v ^= v >>> 17; v ^= v << 5; return (v >>> 0) / 4294967296 }
}
function poisson(lambda: number, random: () => number) {
  const threshold = Math.exp(-lambda); let product = 1, count = 0
  do { count++; product *= Math.max(1e-12, random()) } while (product > threshold)
  return count - 1
}

/** Preserve old percentage-based saves while advancing an exact whole segment. */
export function countingSegment(value: number) {
  return 1 + Math.round(Math.max(0, Math.min(100, value)) * (COUNT_SEGMENTS - 1) / 100)
}

export function countingControlValue(segment: number) {
  return Math.round((Math.max(1, Math.min(COUNT_SEGMENTS, segment)) - 1) * 100 / (COUNT_SEGMENTS - 1))
}

const countProjections: Float64Array[] = []
const countImages = new Map<number, Float64Array>()
export function accumulatedCounts(step: number) {
  const target = Math.max(1, Math.min(COUNT_SEGMENTS, Math.round(step)))
  if (countProjections.length === 0) {
    const expected = emissionProjections(nuclearObject(), COUNT_VIEWS), random = seededRandom(0x771102)
    let cumulative = new Float64Array(expected.length)
    for (let k = 1; k <= COUNT_SEGMENTS; k++) {
      cumulative = Float64Array.from(cumulative, (v, i) => v + poisson(expected[i] * COUNTS_PER_ACTIVITY, random))
      countProjections.push(cumulative)
    }
  }
  const counts = countProjections[target - 1]
  let image = countImages.get(target)
  if (!image) {
    // Compare reconstructed activity on the same scale, dividing only by
    // exposure. Both exercises use the same object, rays and ramp filter.
    const normalized = Float64Array.from(counts, count => count / (target * COUNTS_PER_ACTIVITY))
    image = emissionFbp(normalized, COUNT_VIEWS)
    countImages.set(target, image)
  }
  return { counts, image, step: target }
}

export function collimatorAcceptance(angleDegrees: number, length: number, hole = 5) {
  return Math.max(0, 1 - Math.abs(Math.tan(angleDegrees * Math.PI / 180) * length) / hole)
}

/** Expected counts in a qualitative parallel-hole model. At 90° both sources
 * have different detector coordinates, so loss of directional information shows up
 * directly as overlap. The same incident rays are considered at every setting. */
export function collimatedProfile(object: Float64Array, length: number, size = NUCLEAR_SIZE) {
  const profile = new Float64Array(size)
  for (let angle = -30; angle <= 30; angle += 3) {
    const fraction = collimatorAcceptance(angle, length) / 21
    if (fraction === 0) continue
    const tangent = Math.tan(angle * Math.PI / 180)
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const detector = y + (x + size * .22) * tangent
      deposit(profile, 0, size, detector, object[y * size + x] * fraction)
    }
  }
  return profile
}

export const PET_MODEL_EVENTS = [
  { name: '真符合', delayNs: 1.3 },
  { name: '散射符合', delayNs: 2.7 },
  { name: '随机符合', delayNs: 4.9 },
] as const

export function fitsCoincidenceWindow(delayNs: number, fullWidthNs: number) {
  return Math.abs(delayNs) <= fullWidthNs / 2
}
