import { useEffect, useMemo, useRef } from 'react'
import type { TrilogyTool } from '../game/trilogy-types'
import { imageAsset } from '../lib/image-assets'
import {
  accumulatedCounts, collimatedProfile, collimatorAcceptance, countingControlValue, countingSegment,
  COUNT_SEGMENTS, emissionFbp, emissionProjections, fitsCoincidenceWindow, fluorine18Remaining,
  nuclearObject, NUCLEAR_SIZE, PET_MODEL_EVENTS,
} from '../game/trilogy-nuclear-numerics'
import './TrilogyNuclearLab.css'

type Values = { value: number; secondary: number; choice: string }
type PanelProps = Values & { onChange: (patch: Partial<Values>) => void }
type Props = PanelProps & { tool: TrilogyTool }
const object = nuclearObject()
const size = NUCLEAR_SIZE
const sum = (rows: Float64Array) => rows.reduce((total, value) => total + value, 0)
const displayViews = [{ value: 0, views: 1 }, { value: 25, views: 4 }, { value: 50, views: 16 }, { value: 100, views: 64 }]

function Heatmap({ values, width = size, height = size, maximum = .84, label }: {
  values: Float64Array; width?: number; height?: number; maximum?: number; label: string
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
  return <figure><canvas ref={ref} width={width} height={height} role="img" aria-label={label} /><figcaption>{label}</figcaption></figure>
}

function Decay({ value, onChange }: PanelProps) {
  const remaining = fluorine18Remaining(value)
  return <>
    <div className="trilogy-course-view">
      <svg viewBox="0 0 390 202" role="img" aria-label={`氟-18相对活度 ${Math.round(remaining * 100)}%`}>
        <text x="195" y="32" textAnchor="middle">同一份氟-18</text>
        <text x="195" y="87" textAnchor="middle" className="pet-activity-number">{Math.round(remaining * 100)}%</text>
        <rect x="44" y="111" width="302" height="24" rx="7" fill="#334155" />
        <rect x="44" y="111" width={302 * remaining} height="24" rx="7" fill="#5eead4" />
        <text x="44" y="157">0%</text><text x="346" y="157" textAnchor="end">校准时的活度</text>
      </svg>
    </div>
    <div className="trilogy-lab-controls">
      <label>校准后 · {value} 分钟<input aria-label="等待时间" type="range" min="0" max="220" value={value} onChange={e => onChange({ value: +e.target.value })} /></label>
      <div className="trilogy-course-buttons">{[0, 110, 220].map(minutes => <button type="button" key={minutes}
        aria-pressed={minutes === value} onClick={() => onChange({ value: minutes })}>{minutes} 分钟</button>)}</div>
    </div>
  </>
}

const detectorNodes = [{ x: 54, letter: 'A', bit: 1 }, { x: 306, letter: 'B', bit: 2 }] as const
const paths = [
  { left: 'M54 140L162 140', right: 'M162 140L306 140', points: [[162, 140]] },
  { left: 'M54 140L158 101', right: 'M158 101L214 80L306 140', points: [[158, 101], [214, 80]] },
  { left: 'M54 140L126 99', right: 'M224 179L306 140', points: [[126, 99], [224, 179]] },
]
function Coincidence({ value, secondary, choice, onChange }: PanelProps) {
  const index = Math.max(0, PET_MODEL_EVENTS.findIndex(event => event.name === choice))
  const event = PET_MODEL_EVENTS[index], path = paths[index]
  const width = 2 + value / 10
  const selected = Number.isInteger(secondary) && secondary >= 1 && secondary <= 3 ? secondary : 0
  const paired = selected === 3
  const fits = fitsCoincidenceWindow(event.delayNs, width)
  const capture = (bit: number) => onChange({ secondary: selected | bit })
  return <>
    <div className="trilogy-course-view">
      <svg viewBox="0 0 360 280" role="group" aria-label="PET探测环">
        <circle cx="180" cy="140" r="108" stroke="#476274" strokeWidth="20" fill="none" />
        {Array.from({ length: 16 }, (_, i) => <rect key={i} x="169" y="22" width="22" height="16" rx="2" fill="#294250"
          transform={`rotate(${22.5 * i} 180 140)`} />)}
        <ellipse cx="180" cy="140" rx="84" ry="64" fill="#26394c" />
        {selected & 1 ? <path d={path.left} stroke="#fbbf24" strokeWidth="3" fill="none" /> : null}
        {selected & 2 ? <path d={path.right} stroke="#fbbf24" strokeWidth="3" fill="none" /> : null}
        {selected ? path.points.map(([x, y], i) => <circle cx={x} cy={y} r="5" fill={i === 0 ? '#fb923c' : '#5eead4'} key={i} />) : null}
        {paired && fits && <line data-pet-lor x1="54" y1="140" x2="306" y2="140" stroke={index === 0 ? '#67e8f9' : '#fda4af'} strokeWidth="2.5" strokeDasharray="6 5" />}
        {detectorNodes.map(({ x, letter, bit }) => <g key={letter} className="pet-detector" role="button" tabIndex={0}
          aria-label={`记录探测器 ${letter}`} aria-pressed={Boolean(selected & bit)}
          onClick={() => capture(bit)} onKeyDown={event => {
            if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); capture(bit) }
          }}>
          <circle cx={x} cy="140" r="23" fill={selected & bit ? '#155e75' : '#0f172a'} stroke={selected & bit ? '#67e8f9' : '#64748b'} strokeWidth="2" />
          <text x={x} y="146" textAnchor="middle">{letter}</text>
        </g>)}
      </svg>
    </div>
    <div className="trilogy-lab-controls">
      <div className="trilogy-course-buttons">{PET_MODEL_EVENTS.map(({ name }) => <button type="button" key={name}
        onClick={() => onChange({ choice: name, secondary: 0 })} aria-pressed={event.name === name}>{name}</button>)}</div>
      <label>时间窗 · {width.toFixed(1)} ns<input aria-label="符合时间窗" type="range" min="0" max="100" value={value} onChange={e => onChange({ value: +e.target.value })} /></label>
      <p aria-live="polite" data-pet-pair-status={paired ? fits ? 'accepted' : 'rejected' : 'waiting'}>
        {!paired ? '点环上的 A、B，看看系统会不会记下这对。'
          : fits ? `两端相差 ${event.delayNs} ns，窗内接收。${index === 0 ? '一对只能提供一条线。' : index === 1 ? '连线偏离了湮灭点。' : '来自两次湮灭，也凑上了。'}`
            : `两端相差 ${event.delayNs} ns，超出半窗。这对未记录。`}
      </p>
    </div>
  </>
}

function Collimation({ value, secondary, onChange }: PanelProps) {
  const length = value * .55
  const profile = useMemo(() => collimatedProfile(object, length), [length])
  const unfiltered = useMemo(() => collimatedProfile(object, 0), [])
  const percentage = Math.round(sum(profile) * 100 / sum(unfiltered))
  const width = length * 1.45
  const peak = Math.max(...profile)
  const path = Array.from(profile, (sample, i) => `${i === 0 ? 'M' : 'L'}${26 + i * 4.85},${204 - 55 * sample / peak}`).join(' ')
  const rays = [-24, -12, 0, 12, 24]
  return <>
    <div className="trilogy-course-view">
      <svg viewBox="0 0 359 234" role="img" aria-label="准直孔、射线和两处目标的探测器剖面">
        <circle cx="76" cy="70" r="9" fill="#fb923c" />
        {rays.map(angle => {
          const pass = collimatorAcceptance(angle, length) > 0
          const y = 70 + 161 * Math.tan(angle * Math.PI / 180)
          return <path key={angle} d={`M76 70L${pass ? 250 : 234 - width / 2} ${y}`} stroke={pass ? '#fcd34d' : '#fda4af'}
            strokeWidth="2" opacity={pass ? .95 : .32} strokeDasharray={pass ? undefined : '4 4'} />
        })}
        <g fill="#8194a2">{Array.from({ length: 7 }, (_, i) => <rect key={i} x={238 - width} y={10 + i * 18} width={width} height="7" />)}</g>
        <rect className={secondary === 1 ? 'pet-chain-spark' : ''} x="246" y="12" width="12" height="112" rx="2" fill="#5eead4" />
        <rect className={secondary === 1 ? 'pet-chain-pulse' : ''} x="270" y="12" width="19" height="112" rx="3" fill="#527b8e" />
        {secondary === 1 && <path className="pet-chain-signal" d="M292 70H305L314 48L320 88L326 70H344" stroke="#5eead4" strokeWidth="2" fill="none" />}
        <path d="M26 149V204H333" stroke="#64748b" strokeWidth="1" fill="none" />
        <path d={path} stroke="#5eead4" strokeWidth="2.5" fill="none" />
        <text x="180" y="222" textAnchor="middle">探测器轮廓（峰高对齐）</text>
      </svg>
    </div>
    <div className="trilogy-lab-controls">
      <label>{length === 0 ? '取下准直器' : `孔长 · ${Math.round(length)} mm`}<input aria-label="准直孔长度" type="range" min="0" max="100"
        value={value} onChange={e => onChange({ value: +e.target.value })} /></label>
      <p aria-live="polite">相对接收计数 {percentage}%。加长孔，挡掉更多斜入射光子，两个峰也更容易分开。</p>
      <button type="button" onClick={() => onChange({ secondary: secondary === 1 ? 0 : 1 })} aria-pressed={secondary === 1}>看光子怎样变成电脉冲</button>
      {secondary === 1 && <p>闪烁晶体发光，光电倍增管把光转为电信号并放大。</p>}
    </div>
  </>
}

function Spect({ value, onChange }: PanelProps) {
  const view = value < 13 ? 1 : value < 38 ? 4 : value < 75 ? 16 : 64
  const projections = useMemo(() => emissionProjections(object, view), [view])
  const reconstruction = useMemo(() => emissionFbp(projections, view), [projections, view])
  return <>
    <div className="trilogy-course-view">
      <div className="trilogy-nuclear-panels">
        <Heatmap values={object} label="模体里的两个目标" />
        <Heatmap values={reconstruction} label={view === 1 ? '一个方向留下的条带' : `${view}个方向重建`} />
        <Heatmap values={projections} width={size} height={view} maximum={13} label={view === 1 ? '一个方向的投影' : '各方向的投影（正弦图）'} />
      </div>
    </div>
    <div className="trilogy-lab-controls">
      <svg className="pet-spect-arc" viewBox="0 0 208 55" role="img" aria-label={`相机围绕同一模体转动，采集 ${view} 个方向`}>
        <path d="M19 48A85 39 0 0 1 189 48" fill="none" stroke="#475569" strokeWidth="2" />
        {Array.from({ length: Math.min(view, 16) }, (_, i) => {
          const angle = i * Math.PI / Math.min(view, 16)
          return <circle key={i} cx={104 - 85 * Math.cos(angle)} cy={48 - 39 * Math.sin(angle)} r={view > 16 ? 2 : 3} fill="#5eead4" />
        })}
        <circle cx="104" cy="41" r="9" fill="#304759" />
      </svg>
      <div className="trilogy-course-buttons">{displayViews.map(option => <button type="button" key={option.views} aria-pressed={option.views === view}
        onClick={() => onChange({ value: option.value })}>{option.views} 个方向</button>)}</div>
      <p aria-live="polite">{view === 1 ? '两个目标落在同一条投影上。再转几个方向试试。' : '对象没换。角度越多，断层越容易把两处分开。'}</p>
    </div>
  </>
}

function Counting({ value, onChange }: PanelProps) {
  const segment = countingSegment(value)
  const count = useMemo(() => accumulatedCounts(segment), [segment])
  return <>
    <div className="trilogy-course-view"><div className="trilogy-nuclear-panels">
      <Heatmap values={object} label="原来的两个目标" />
      <Heatmap values={count.image} label={`累计 ${segment} 段重建`} />
    </div></div>
    <div className="trilogy-lab-controls">
      <button type="button" disabled={segment >= COUNT_SEGMENTS} onClick={() => onChange({ value: countingControlValue(segment + 1) })}>再收一段计数</button>
      <p aria-live="polite">第 {segment} / {COUNT_SEGMENTS} 段 · {sum(count.counts).toLocaleString('zh-CN')} 个事件</p>
      <button type="button" onClick={() => onChange({ value: 0 })}>回看第一段</button>
    </div>
  </>
}

const modalities = ['CT', 'PET', '融合'] as const
function Fusion({ tool, value, secondary, choice, onChange }: Props) {
  const mode = choice === 'CT' || choice === 'PET' ? choice : '融合'
  // These are aligned display illustrations from the same slice. Offset only
  // the PET display layer so the workbench never changes underlying scan data.
  const ct = tool.reference, pet = tool.image, fused = tool.images?.['融合']
  const aligned = value === 50 && secondary === 50
  const picture = mode === 'CT' ? ct : mode === 'PET' ? pet : aligned && fused ? fused : ct
  return <>
    <div className="trilogy-course-view">
      <div className="pet-fusion-plane">
        {picture && <img src={imageAsset(picture)} alt={mode === '融合' ? '同一层PET/CT' : `同一层${mode}`} />}
        {mode === '融合' && (!aligned || !fused) && pet && <img src={imageAsset(pet)} alt="PET摄取层" className="pet-fusion-uptake"
          style={{ transform: `translate(${(value - 50) * .4}%, ${(secondary - 50) * .4}%)` }} />}
      </div>
    </div>
    <div className="trilogy-lab-controls">
      <div className="trilogy-course-buttons">{modalities.map(modality => <button key={modality} type="button" aria-pressed={mode === modality}
        onClick={() => onChange({ choice: modality })}>{modality}</button>)}</div>
      <label>移动摄取叠层<input aria-label="移动摄取叠层" type="range" min="0" max="100" value={value}
        onChange={e => onChange({ value: +e.target.value, choice: '融合' })} /></label>
      <button type="button" onClick={() => onChange({ value: 50, secondary: 50, choice: '融合' })}>恢复原位</button>
      <p>盯住肺底和肝顶的交界，看看亮点跟着哪一层走。</p>
    </div>
  </>
}

export function TrilogyNuclearLab(props: Props) {
  const { tool } = props
  return <div className="trilogy-course-work pet-workbench" data-pet-tool={tool.task}>
    {tool.task === 'decay' ? <Decay {...props} />
      : tool.task === 'coincidence' ? <Coincidence {...props} />
        : tool.task === 'collimator' ? <Collimation {...props} />
          : tool.task === 'spect' ? <Spect {...props} />
            : tool.task === 'counting' ? <Counting {...props} />
              : <Fusion {...props} />}
  </div>
}
