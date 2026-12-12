import { useEffect, useMemo, useRef } from 'react'
import type { TrilogyStep, TrilogyTool } from '../game/trilogy-types'
import { toolReady, type petActions, type PetAction } from '../game/trilogy-tool-defaults'
import { imageAsset } from '../lib/image-assets'
import { StoryFigurePanel } from './StoryFigurePanel'
import {
  accumulatedCounts, collimatedProfile, countingControlValue, countingSegment,
  COUNT_SEGMENTS, emissionFbp, emissionProjections, fitsCoincidenceWindow, fluorine18Remaining,
  nuclearObject, NUCLEAR_SIZE, PET_MODEL_EVENTS,
} from '../game/trilogy-nuclear-numerics'
import './TrilogyNuclearLab.css'

type Values = { value: number; secondary: number; choice: string }
type PanelProps = Values & { actions?: string[]; onChange: (patch: Partial<Values> & { actions?: PetAction[] }) => void }
type Props = PanelProps & { tool: TrilogyTool }
const object = nuclearObject()
const size = NUCLEAR_SIZE
const sum = (rows: Float64Array) => rows.reduce((total, value) => total + value, 0)
const displayViews = [{ value: 0, views: 1 }, { value: 25, views: 4, action: 'four' },
  { value: 50, views: 16, action: 'sixteen' }, { value: 100, views: 64, action: 'sixtyFour' }] as const

/** The prompt, pointer and footer read the same persisted observations. */
type Saved = Values & { actions?: string[] }
function nextTarget(tool: TrilogyTool, saved: Saved) {
  if (toolReady(tool, saved)) return 'done'
  switch (tool.task) {
    case 'decay': return 'half'
    case 'coincidence': return saved.secondary === 3 && saved.value < 100 ? 'gate' : saved.secondary === 1 ? 'B' : 'A'
    case 'fusion': return 'shift'
    case 'collimator': return 'length'
    case 'spect': return 'sixteen'
    default: return countingSegment(saved.value) === COUNT_SEGMENTS ? 'reset' : 'batch'
  }
}

const tips = {
  half: '点「110 分钟」，或把时间滑块往右拖到一半。',
  A: '点探测环左边的 A，记录这端的闪光。',
  B: '点探测环右边的 B，试着连成一条线。',
  gate: '把时间窗往右拖宽，直到出现虚线。',
  shift: '左右拖动图像或滑块，让亮点挪开一点。',
  length: '往右拖到约 20 mm，看曲线分出两个峰。',
  sixteen: '点「16 个方向」，看看断层里出现了几个点。',
  batch: '点「连收到第 20 段」，比较青框里的亮点。',
  reset: '点「回看第一段」，从第一幅图重新比较。',
}
export function PetGuide({ tool, saved }: { tool: TrilogyTool; saved: Saved }) {
  const next = nextTarget(tool, saved)
  return <p aria-live="polite" data-pet-next={next}>{next === 'done'
    ? <><strong className="text-teal-200">✓ 可以继续了 </strong>{saved.actions?.includes('demo') ? tool.help : '也可以再试试其他设置。'}</>
    : tips[next]}</p>
}

// Use the same rendered controls, numerical results and completion rules as free play.
const examples: Record<keyof typeof petActions, Values & { actions: PetAction[] }> = {
  decay: { value: 110, secondary: 0, choice: '', actions: ['half'] },
  coincidence: { value: 25, secondary: 3, choice: '真符合', actions: ['pair', 'true'] },
  fusion: { value: 100, secondary: 50, choice: '融合', actions: ['shift'] },
  collimator: { value: 40, secondary: 1, choice: '', actions: ['length', 'pulse'] },
  spect: { value: 50, secondary: 0, choice: '', actions: ['sixteen'] },
  counting: { value: 100, secondary: 0, choice: '', actions: ['batch', 'full'] },
}
export function PetDemo({ tool, onChange }: Pick<Props, 'tool' | 'onChange'>) {
  const example = examples[tool.task as keyof typeof examples]
  return <button type="button" className="pet-demo" onClick={() => onChange({ ...example, actions: [...example.actions, 'demo'] })}>
    请顾老师演示
  </button>
}

function Arrow({ drag = false }: { drag?: boolean }) {
  return <span aria-hidden="true" className="pet-pointer">{drag ? '↔' : '➜'}</span>
}

function Heatmap({ values, width = size, height = size, maximum = .84, label, trackSpot }: {
  values: Float64Array; width?: number; height?: number; maximum?: number; label: string; trackSpot?: boolean
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const context = ref.current?.getContext('2d')
    if (!context) return
    const pixels = new Uint8ClampedArray(width * height * 4)
    for (let i = 0; i < width * height; i++) {
      const t = Math.max(0, Math.min(1, values[i] / maximum))
      const red = Math.round(t * 255)
      pixels[i * 4] = red
      pixels[i * 4 + 1] = Math.round(red * Math.min(1, t * 2))
      pixels[i * 4 + 2] = Math.round(red * Math.max(0, t * 4 - 3))
      pixels[i * 4 + 3] = 255
    }
    context.putImageData(new ImageData(pixels, width, height), 0, 0)
  }, [values, width, height, maximum])
  const plot = <canvas ref={ref} width={width} height={height} role="img" aria-label={label} />
  return <figure>{trackSpot ? <div className="pet-count-frame">{plot}
    {/* Fixed on the same fluctuation in the first seeded reconstruction, outside both sources. */}
    <svg aria-hidden="true" viewBox="0 0 64 64">
      <path d="M38 32v-2h2m5 0h2v2m0 5v2h-2m-5 0h-2v-2" fill="none" stroke="#5eead4" vectorEffect="non-scaling-stroke" strokeWidth="1.5" />
    </svg>
  </div> : plot}<figcaption>{label}</figcaption></figure>
}

// A story still shares the lab's object, seed and display window. No second
// exercise or saved attempt when the new trainee takes the mouse.
export function StoryFigure({ figure }: { figure: NonNullable<TrilogyStep['nuclearFigure']> }) {
  if (figure === 'front' || figure === 'side') {
    const offset = figure === 'side' ? size : 0
    const profile = emissionProjections(object, 2).subarray(offset, offset + size)
    return <StoryFigurePanel inspect label={`${figure === 'front' ? '正面' : '侧面'}投影 · 探头收到的信号`}>
      <svg viewBox="0 0 320 122" role="img" aria-label="探头各位置收到的计数" className="w-full h-full min-h-0 max-h-60">
        <rect width="320" height="122" rx="8" fill="#071222" />
        {Array.from(profile, (v, i) => <rect key={i} x={16 + i * 4.5} y={104 - v * 5} width="4" height={v * 5} fill="#fbbf24" />)}
        <path d="M16 104h288" stroke="#94a3b8" />
      </svg>
    </StoryFigurePanel>
  }
  if (figure === 'few' || figure === 'many') {
    const n = figure === 'few' ? 1 : COUNT_SEGMENTS
    return <StoryFigurePanel inspect label="累计计数">
      <div className="trilogy-nuclear-panels pet-count-panels min-h-0">
        <Heatmap trackSpot values={accumulatedCounts(n).image} label={`同一模体 · 累计 ${n} 段`} />
      </div>
    </StoryFigurePanel>
  }
  return <StoryFigurePanel inspect label="左心室短轴 · 心电门控">
    <svg viewBox="0 0 380 178" role="img" aria-label="心电门控下左心室从舒张到收缩的变化" className="h-full w-full min-h-0 max-h-80">
      <rect width="380" height="178" rx="12" fill="#071222" />
      <g fill="#fbbf24" stroke="#fb7185" strokeWidth="3">
        <circle cx="68" cy="68" r="45" /><circle cx="312" cy="68" r="36" />
        <circle cx="190" cy="68" r="45"><animate attributeName="r" values="45;36;45;45" dur="1s" repeatCount="indefinite" /></circle>
      </g>
      <g fill="#301f50">
        <circle cx="68" cy="68" r="34" /><circle cx="312" cy="68" r="19" />
        <circle cx="190" cy="68" r="34"><animate attributeName="r" values="34;19;34;34" dur="1s" repeatCount="indefinite" /></circle>
      </g>
      <g fill="#f8fafc" fontSize="15" textAnchor="middle">
        <text x="68" y="150">舒张末</text><text x="190" y="150" fill="#5eead4">一个心动周期</text><text x="312" y="150">收缩末</text>
      </g>
    </svg>
  </StoryFigurePanel>
}

type Guided = PanelProps & { target: ReturnType<typeof nextTarget> }
function Decay({ value, onChange, target }: Guided) {
  const remaining = fluorine18Remaining(value)
  const trace = Array.from({ length: value + 1 }, (_, t) =>
    `${t === 0 ? 'M' : 'L'}${52 + t * 1.3} ${201 - 101 * fluorine18Remaining(t)}`).join(' ')
  return <>
    <div className="trilogy-course-view">
      <svg viewBox="0 0 390 242" role="img" aria-label={`氟-18相对活度 ${Math.round(remaining * 100)}%`}>
        <text x="195" y="24" textAnchor="middle">氟-18 · 剩余活度</text>
        <text x="195" y="72" textAnchor="middle" className="pet-activity-number">{Math.round(remaining * 100)}%</text>
        {[0, 50, 100].map(percent => <g key={percent} transform={`translate(52 ${201 - 1.01 * percent})`}>
          <path d="M0 0H286" stroke="#334155" strokeDasharray={percent ? '4 4' : undefined} />
          <text x="-7" y="4" textAnchor="end">{percent}%</text>
        </g>)}
        {[0, 110, 220].map(t => <text key={t} x={52 + t * 1.3} y="222" textAnchor="middle">{t} 分钟</text>)}
        <path d={trace} fill="none" stroke="#5eead4" strokeWidth="3" />
        <circle cx={52 + value * 1.3} cy={201 - 101 * remaining} r="5" fill="#fcd34d" />
      </svg>
    </div>
    <div className="trilogy-lab-controls">
      <label>校准后 · {value} 分钟<input aria-label="等待时间" type="range" min="0" max="220" value={value}
        onChange={e => {
          const t = +e.target.value
          onChange({ value: t, actions: t === 220 ? ['quarter'] : t === 110 ? ['half'] : t >= 55 ? ['elapsed'] : [] })
        }} /></label>
      <button type="button" aria-pressed={value === 110} onClick={() => onChange({ value: 110, actions: ['half'] })}>{target === 'half' && <Arrow />}110 分钟</button>
    </div>
  </>
}

const detectorNodes = [{ x: 54, letter: 'A', bit: 1 }, { x: 306, letter: 'B', bit: 2 }] as const
const paths = [
  { left: 'M54 140L162 140', right: 'M162 140L306 140', points: [[162, 140]] },
  { left: 'M54 140L158 101', right: 'M158 101L214 80L306 140', points: [[158, 101], [214, 80]] },
  { left: 'M54 140L126 99', right: 'M224 179L306 140', points: [[126, 99], [224, 179]] },
]
function Coincidence({ value, secondary, choice, onChange, target }: Guided) {
  const index = Math.max(0, PET_MODEL_EVENTS.findIndex(event => event.name === choice))
  const event = PET_MODEL_EVENTS[index], path = paths[index]
  const width = 2 + value / 10
  const selected = Number.isInteger(secondary) && secondary >= 1 && secondary <= 3 ? secondary : 0
  const paired = selected === 3
  const fits = fitsCoincidenceWindow(event.delayNs, width)
  function compare({ value: setting = value, secondary: endpoints = selected, choice: name = event.name }: Partial<Values>) {
    const actions: PetAction[] = []
    if (endpoints === 3) {
      actions.push('pair')
      const entry = PET_MODEL_EVENTS.find(row => row.name === name)!
      if (fitsCoincidenceWindow(entry.delayNs, 2 + setting / 10)) {
        actions.push(name === '真符合' ? 'true' : name === '散射符合' ? 'scatter' : 'random')
      } else if (name === '随机符合') actions.push('reject')
    }
    onChange({ value: setting, secondary: endpoints, choice: name, actions })
  }
  const capture = (bit: number) => compare({ secondary: selected | bit })
  const status = !selected ? '两端的闪光会差几纳秒？' : !paired ? `已记录 ${selected === 1 ? 'A' : 'B'} 端的闪光。`
    : !fits ? '两次信号隔得太久，没配上。'
    : index === 0 ? '配上了。虚线正好穿过湮灭点。'
    : index === 1 ? '配上了，可虚线偏离了湮灭点。'
    : '两处各亮了一次，系统却把它们凑成了一对。'
  return <>
    <div className="trilogy-course-view">
      <svg viewBox="0 0 360 280" role="group" aria-label="PET探测环">
        <circle cx="180" cy="140" r="108" stroke="#476274" strokeWidth="20" fill="none" />
        {Array.from({ length: 16 }, (_, i) => <rect key={i} x="169" y="22" width="22" height="16" rx="2" fill="#294250"
          transform={`rotate(${22.5 * i} 180 140)`} />)}
        <ellipse cx="180" cy="140" rx="84" ry="64" fill="#26394c" />
        {selected & 1 ? <path d={path.left} stroke="#fbbf24" strokeWidth="3" fill="none" /> : null}
        {selected & 2 ? <path d={path.right} stroke="#fbbf24" strokeWidth="3" fill="none" /> : null}
        {paired && path.points.map(([x, y], i) => <circle cx={x} cy={y} r="6" fill={i === 0 ? '#fb923c' : '#5eead4'} key={i} />)}
        {paired && fits && <line data-pet-lor x1="54" y1="140" x2="306" y2="140" stroke={index === 0 ? '#67e8f9' : '#fda4af'} strokeWidth="2.5" strokeDasharray="6 5" />}
        {detectorNodes.map(({ x, letter, bit }) => <g key={letter} className="pet-detector" role="button" tabIndex={0}
          aria-label={`记录探测器 ${letter}`} aria-pressed={Boolean(selected & bit)}
          onClick={() => capture(bit)} onKeyDown={event => {
            if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); capture(bit) }
          }}>
          <circle cx={x} cy="140" r="37" fill="transparent" />
          {target === letter && <path data-pet-pointer="" aria-hidden="true" fill="#fbbf24"
            d={`M${x-5} 69h10v19h9l-14 18-14-18h9Z`} />}
          <circle cx={x} cy="140" r="25" fill={selected & bit ? '#155e75' : '#0f172a'} stroke={selected & bit ? '#67e8f9' : '#5eead4'} strokeWidth="2" />
          <text x={x} y="146" textAnchor="middle">{letter}</text>
        </g>)}
        {paired && <g transform="translate(180 18)">
          <rect x="-82" y="-12" width="164" height="24" rx="12" fill={fits ? '#134e4a' : '#782d3e'} />
          <text y="5" textAnchor="middle">{fits ? '已记录' : '窗外'} · 相差 {event.delayNs} ns</text>
        </g>}
        {paired && <g transform="translate(180 263)">
          <path d="M-135 0H135" stroke="#476274" strokeWidth="2" />
          <rect x={-width * 11} y="-5" width={width * 22} height="10" fill="#0f766e" rx="3" />
          <path d="M0 -8V8" stroke="white" strokeWidth="2" />
          <circle cx={event.delayNs * 22} cy="0" r="6" fill={fits ? '#99f6e4' : '#fb7185'} />
        </g>}
      </svg>
    </div>
    <div className="trilogy-lab-controls">
      <div className="trilogy-course-buttons">{PET_MODEL_EVENTS.map(({ name }) => <button type="button" key={name}
        onClick={() => compare({ choice: name })} aria-pressed={event.name === name}>{name}</button>)}</div>
      <label><span>{target === 'gate' && <Arrow drag />}时间窗 · {width.toFixed(1)} ns</span><input aria-label="符合时间窗" type="range" min="0" max="100" value={value} onChange={e => compare({ value: +e.target.value })} /></label>
      <p aria-live="polite" data-pet-pair-status={paired ? fits ? 'accepted' : 'rejected' : 'waiting'}>
        {status}
      </p>
    </div>
  </>
}

function Collimation({ value, secondary, onChange, target }: Guided) {
  const length = value * .55
  const profile = useMemo(() => collimatedProfile(object, length), [length])
  const unfiltered = useMemo(() => collimatedProfile(object, 0), [])
  const percentage = Math.round(sum(profile) * 100 / sum(unfiltered))
  const width = length * 2
  const peak = Math.max(...profile)
  const path = Array.from(profile, (sample, i) => `${i === 0 ? 'M' : 'L'}${26 + i * 4.85},${204 - 55 * sample / peak}`).join(' ')
  // Five fixed incident rays aim at the centres of five channels. Stop each
  // one at the first septum it meets, including a hit on the front face.
  const walls = [21, 39, 57, 75, 93, 111]
  const rays = [-2, -1, 0, 1, 2].map(channel => {
    const slope = channel * 18 / 170
    let end = 246
    if (slope && width) {
      for (const y of walls) {
        const near = 76 + (y + (slope < 0 ? 8 : 0) - 70) / slope
        const far = near + 8 / Math.abs(slope)
        if (far >= 246 - width) end = Math.min(end, Math.max(246 - width, near))
      }
    }
    return { channel, x: end, y: 70 + (end - 76) * slope }
  })
  return <>
    <div className="trilogy-course-view">
      <svg viewBox="0 0 359 234" role="img" aria-label="准直孔、射线路径和侧面接收分布">
        <g fill="#8194a2">{walls.map(y => <rect key={y} x={246 - width} y={y} width={width} height="8" />)}</g>
        {rays.map(({ channel, x, y }) => <g key={channel}>
          <path d={`M76 70L${x} ${y}`} stroke={x === 246 ? '#fcd34d' : '#fb7185'}
            strokeWidth="2" strokeDasharray={x === 246 ? undefined : '4 4'} />
          {x < 246 && <circle cx={x} cy={y} r="3" fill="#fb7185" />}
        </g>)}
        <circle cx="76" cy="70" r="9" fill="#fb923c" />
        <rect className={secondary === 1 ? 'pet-chain-spark' : ''} x="246" y="12" width="12" height="112" rx="2" fill="#5eead4" />
        <rect className={secondary === 1 ? 'pet-chain-pulse' : ''} x="270" y="12" width="19" height="112" rx="3" fill="#527b8e" />
        {secondary === 1 && <path className="pet-chain-signal" d="M292 70H305L314 48L320 88L326 70H344" stroke="#5eead4" strokeWidth="2" fill="none" />}
        <path d="M26 149V204H333" stroke="#64748b" strokeWidth="1" fill="none" />
        <path d={path} stroke="#5eead4" strokeWidth="2.5" fill="none" />
        <text x="180" y="224" textAnchor="middle">侧面接收分布 · 峰高对齐</text>
      </svg>
    </div>
    <div className="trilogy-lab-controls">
      <label><span>{target === 'length' && <Arrow drag />}孔长 · {Math.round(length)} mm</span><input aria-label="准直孔长度" type="range" min="0" max="100"
        value={value} onChange={e => onChange({ value: +e.target.value, actions: +e.target.value >= 35 ? ['length'] : [] })} /></label>
      <p aria-live="polite">相对接收计数 {percentage}% · {value === 0 ? '斜着来的光子也能通过。' : value < 35 ? '再拉长些，看曲线中间。' : '峰分开了，接到的光子却少了。'}</p>
      <button type="button" onClick={() => onChange({ secondary: secondary === 1 ? 0 : 1, actions: secondary === 1 ? [] : ['pulse'] })} aria-pressed={secondary === 1}>看光子怎样变成电脉冲</button>
      {secondary === 1 && <p>闪烁晶体发光，光电倍增管把光转为电信号并放大。</p>}
    </div>
  </>
}

function Spect({ value, onChange, target }: Guided) {
  const view = value < 13 ? 1 : value < 38 ? 4 : value < 75 ? 16 : 64
  const projections = useMemo(() => emissionProjections(object, view), [view])
  const reconstruction = useMemo(() => emissionFbp(projections, view), [projections, view])
  // Highlight the projection nearest a quarter turn so the two peaks become
  // visible on the detector as soon as there is a side view.
  const side = Math.floor(view / 2)
  const angle = side * 180 / view
  const profile = projections.subarray(side * size, (side + 1) * size)
  return <>
    <div className="trilogy-course-view">
      <div className="trilogy-nuclear-panels pet-spect-panels">
        <figure>
          <svg viewBox="0 0 160 160" role="img" aria-label={`γ相机转到${angle}°，已采${view}个方向`}>
            <circle cx="80" cy="80" r="63" fill="none" stroke="#334155" />
            <ellipse cx="80" cy="80" rx="37" ry="45" fill="#23364a" stroke="#56718f" />
            {Array.from({ length: view }, (_, i) => <circle key={i} cx="80" cy="17" r={view > 16 ? 1.2 : 2.5}
              fill="#5eead4" transform={`rotate(${i * 180 / view} 80 80)`} />)}
            <g className="pet-camera" style={{ transform: `rotate(${angle}deg)` }}>
              <rect x="29" y="18" width="102" height="15" rx="3" fill="#0f172a" stroke="#5eead4" />
              {Array.from(profile, (intensity, i) => <rect key={i} x={32 + i * 1.5} y="21" width="1.5" height="9"
                fill="#fde68a" opacity={Math.min(1, intensity / 12)} />)}
            </g>
          </svg>
          <figcaption>γ 相机 · {angle}°</figcaption>
        </figure>
        <Heatmap values={reconstruction} label={view === 1 ? '一个方向留下的条带' : `${view}个方向重建`} />
        <Heatmap values={projections} width={size} height={view} maximum={13} label={view === 1 ? '一个方向的投影' : '各方向的投影（正弦图）'} />
      </div>
    </div>
    <div className="trilogy-lab-controls">
      <div className="trilogy-course-buttons">{displayViews.map(option => <button type="button" key={option.views} aria-pressed={option.views === view}
        onClick={() => onChange({ value: option.value, actions: 'action' in option ? [option.action] : [] })}>{target === 'sixteen' && option.views === 16 && <Arrow />}{option.views} 个方向</button>)}</div>
      <p aria-live="polite">{view === 1 ? '正面看只亮了一处，转过去呢？' : view === 4 ? '侧面能看到两处亮光，断层还带着好几道条纹。'
        : view === 16 ? '两个亮点分开了。留意它们周围的条纹。' : '亮点还在原地，周围的条纹淡了。'}</p>
    </div>
  </>
}

function Counting({ value, secondary, onChange, target }: Guided) {
  const segment = countingSegment(value)
  const count = useMemo(() => accumulatedCounts(segment), [segment])
  const pinned = Math.max(1, Math.min(segment, secondary || 1))
  const reference = useMemo(() => accumulatedCounts(pinned), [pinned])
  const advance = (batch: boolean) => {
    const target = batch ? COUNT_SEGMENTS : segment + 1
    const actions: PetAction[] = [batch ? 'batch' : 'single']
    if (target >= COUNT_SEGMENTS) actions.push('full')
    else if (target >= 4) actions.push('several')
    onChange({ value: countingControlValue(target), actions })
  }
  return <>
    <div className="trilogy-course-view"><div className="trilogy-nuclear-panels pet-count-panels">
      {segment > 1 && <Heatmap trackSpot values={reference.image} label={`对照 · 第 ${pinned} 段`} />}
      <Heatmap trackSpot values={count.image} label={`累计 ${segment} 段重建`} />
    </div></div>
    <div className="trilogy-lab-controls">
      <div className="pet-count-actions">
        <button type="button" disabled={segment >= COUNT_SEGMENTS} onClick={() => advance(false)}>再收一段计数</button>
        <button type="button" disabled={segment >= COUNT_SEGMENTS} onClick={() => advance(true)}>{target === 'batch' && <Arrow />}{segment >= COUNT_SEGMENTS ? '已收满' : `连收到第 ${COUNT_SEGMENTS} 段`}</button>
      </div>
      <progress aria-label="累计计数进度" max={COUNT_SEGMENTS} value={segment} />
      <p aria-live="polite">第 {segment} / {COUNT_SEGMENTS} 段 · {sum(count.counts).toLocaleString('zh-CN')} 个事件</p>
      <div className="pet-count-actions">
        <button type="button" onClick={() => onChange({ value: 0, secondary: 0 })}>{target === 'reset' && <Arrow />}回看第一段</button>
        <button type="button" disabled={segment === pinned || segment === COUNT_SEGMENTS} onClick={() => onChange({ secondary: segment, actions: ['pin'] })}>固定这段作对照</button>
      </div>
    </div>
  </>
}

const modalities = ['CT', 'PET', '融合'] as const
const fusionSpanPercent = 12

function Fusion({ tool, value, secondary, choice, actions, onChange, target }: Props & Guided) {
  const mode = choice === 'CT' || choice === 'PET' ? choice : '融合'
  // These are aligned display illustrations from the same slice. Offset only
  // the PET display layer so the workbench never changes underlying scan data.
  const ct = tool.reference, pet = tool.image, fused = tool.images?.['融合']
  const drag = useRef({ x: 0, start: 0 })
  const aligned = value === 50 && secondary === 50
  const picture = mode === 'CT' ? ct : mode === 'PET' ? pet : aligned && fused ? fused : ct
  const moveLayer = (position: number) => {
    const next = Math.max(0, Math.min(100, Math.round(position)))
    if (next !== value || mode !== '融合') onChange({ value: next, secondary: 50, choice: '融合', actions: Math.abs(next - 50) >= 15 ? ['shift'] : [] })
  }
  return <>
    {/* Keep the warm range of the standalone PET palette over the CT. */}
    <svg width="0" height="0" aria-hidden="true" className="absolute">
      <defs><filter id="pet-uptake" colorInterpolationFilters="sRGB">
        <feColorMatrix values="0 0 0 0 1
                               0 .55 0 0 .18
                               0 0 .2 0 .13
                               .55 .16 0 0 -.02" />
      </filter></defs>
    </svg>
    <div className="trilogy-course-view">
      <div className="pet-fusion-plane" onPointerDown={e => {
        if (!e.isPrimary || e.button !== 0) return
        drag.current = { x: e.clientX, start: value }
        e.currentTarget.setPointerCapture(e.pointerId)
      }} onPointerMove={e => {
        if (!e.currentTarget.hasPointerCapture(e.pointerId)) return
        moveLayer(drag.current.start + (e.clientX - drag.current.x) * 10000 / (fusionSpanPercent * e.currentTarget.clientWidth))
      }}>
        {picture && <img draggable={false} src={imageAsset(picture)} alt={mode === '融合' ? '同一层PET/CT' : `同一层${mode}`} />}
        {mode === '融合' && (!aligned || !fused) && pet && <img draggable={false} src={imageAsset(pet)} alt="PET摄取层"
          className="pet-fusion-uptake"
          style={{ transform: `translate(${(value - 50) * fusionSpanPercent / 100}%, ${(secondary - 50) * fusionSpanPercent / 100}%)` }} />}
      </div>
    </div>
    <div className="trilogy-lab-controls">
      <div className="trilogy-course-buttons">{modalities.map(modality => <button key={modality} type="button" aria-pressed={mode === modality}
        onClick={() => onChange({ choice: modality, actions: [modality === 'CT' ? 'ct' : modality === 'PET' ? 'pet' : 'overlay'] })}>{modality}</button>)}</div>
      <div className="pet-fusion-adjust">
        <label><span>{target === 'shift' && <Arrow drag />}左右拖动摄取层</span><input aria-label="移动摄取叠层" type="range" min="0" max="100" value={value}
          onChange={e => moveLayer(+e.target.value)} /></label>
        <button type="button" onClick={() => onChange({ value: 50, secondary: 50, choice: '融合', actions: actions?.includes('shift') ? ['restore'] : [] })}>恢复原位</button>
      </div>
      <p aria-live="polite">{mode === 'CT' ? '先认清肺底和肝顶的轮廓。' : mode === 'PET' ? '找到边上那个小亮点了吗？' : aligned ? '现在两层对齐，亮点紧挨着膈肌。' : '现在亮点落在哪儿？'}</p>
    </div>
  </>
}

export function TrilogyNuclearLab(input: Props) {
  const { tool } = input
  const props: Props & Guided = { ...input, target: nextTarget(tool, input) }
  return <div className="trilogy-course-work pet-workbench" data-pet-tool={tool.task}>
    {tool.task === 'decay' ? <Decay {...props} />
      : tool.task === 'coincidence' ? <Coincidence {...props} />
        : tool.task === 'collimator' ? <Collimation {...props} />
          : tool.task === 'spect' ? <Spect {...props} />
            : tool.task === 'counting' ? <Counting {...props} />
              : <Fusion {...props} />}
  </div>
}
