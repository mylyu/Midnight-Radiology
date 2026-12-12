// The bed, detector events and handoff all use the saved acquisition clock.
// This is an instrument view. Patient images appear only after acquisition.
const segments = 32
const radius = 85
const pairs = [[3, 19], [11, 24], [7, 21], [1, 14], [5, 23], [10, 28], [15, 29], [6, 25], [12, 26]]
const detectors = Array.from({ length: segments }, (_, i) => {
  const angle = i * 2 * Math.PI / segments
  return { x: radius * Math.sin(angle), y: -radius * Math.cos(angle) }
})

function PetRing({ fraction }: { fraction: number }) {
  const count = Math.ceil(fraction * pairs.length)
  const active = count - 1
  const phase = fraction * pairs.length - active
  return <>
    <circle r="86" stroke="#254054" strokeWidth="22" fill="none" />
    {pairs.slice(0, count).map(([a, b], i) => {
      const p = detectors[a], q = detectors[b]
      const live = active === i
      const t = live ? Math.min(1, phase * 2) : 1
      // Two simultaneous traces propagate outwards to the two detector blocks.
      const dx = (q.x - p.x) * (1 - t) / 2, dy = (q.y - p.y) * (1 - t) / 2
      return <line key={i} x1={p.x + dx} y1={p.y + dy} x2={q.x - dx} y2={q.y - dy}
        stroke={live ? '#ffcf70' : '#5eead4'} strokeWidth={live ? 2.6 : 1.6}
        opacity={live ? 1 : Math.max(.26, .78 - (active - i) * .12)} />
    })}
    {detectors.map((_, i) => {
      const hit = phase >= .5 && pairs[active]?.includes(i)
      return <rect key={i} data-hit={hit || undefined} transform={`rotate(${i * 360 / segments})`}
        x="-6.6" y="-94" width="13.2" height="16" rx="2" fill={hit ? '#ffca57' : '#356275'}
        stroke={hit ? '#fff4bf' : '#5795a6'} strokeWidth={hit ? 2 : 1} />
    })}
  </>
}

function SpectHeads({ fraction }: { fraction: number }) {
  const pulse = Math.floor(fraction * 12)
  const offset = [-18, 6, 30, -6, 18, -30][pulse % 6]
  return <g transform={`rotate(${180 * fraction})`}>
    <circle r="81" stroke="#315063" strokeDasharray="3 5" fill="none" />
    {[0, 180].map((angle, i) => <g key={angle} transform={`rotate(${angle})`}>
      <rect x="-57" y="-88" width="114" height="29" rx="5" fill="#255268" stroke="#76b9c1" strokeWidth="2" />
      <path d="M-50 -64H50" stroke="#94c5cc" strokeWidth="9" strokeDasharray="4 2" />
      {fraction > 0 && i === pulse % 2 && <>
        <path d={`M${offset} 0V-74`} stroke="#ffce67" strokeWidth="2.5" />
        <circle cx={offset} cy="-74" r="5" fill="#ffdb84" />
      </>}
    </g>)}
  </g>
}

export function NuclearScanMonitor({ kind, progress }: { kind: 'pet' | 'spect'; progress: number }) {
  const pet = kind === 'pet'
  const end = pet ? .78 : .82
  const fraction = Math.min(1, Math.max(0, (progress - .2) / (end - .2)))
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const label = pet ? 'PET · 符合探测' : 'SPECT · 双探头'
  return <div className="trilogy-scan-monitor nuclear-scan-monitor" data-nuclear-monitor={kind}>
    <svg viewBox="-110 -110 220 220" role="img" aria-label={pet ? '探测环两端成对亮起，形成响应线' : '双探头绕足跟旋转，分别记录单光子'}>
      <ellipse rx={pet ? 56 : 32} ry="39" fill="#172f42" stroke="#396074" strokeWidth="2" />
      {pet ? <PetRing fraction={reduced ? 1 : fraction} /> : <SpectHeads fraction={reduced ? .55 : fraction} />}
    </svg>
    <small>{label}</small>
  </div>
}
