import type { GameState } from '../game/types'
import type { TrilogyChapter, TrilogyId, TrilogyStep, TrilogyTool } from '../game/trilogy-types'
import { completeTrilogyTool, trilogyProgress, updateTrilogyTool } from '../game/trilogy-session'
import { imageAsset } from '../lib/image-assets'
import { useRef } from 'react'
import { acceptInput } from '../game/input-gate'
import { toolReady, trilogyToolDefaults } from '../game/trilogy-tool-defaults'
import { trilogyToolActionCopy } from '../game/trilogy-tool-copy'
import { UltrasoundPhantom, ultrasoundParameters } from './UltrasoundPhantom'
import { TrilogyUltrasoundLab } from './TrilogyUltrasoundLab'
import { TrilogyMriLab } from './TrilogyMriLab'
import './TrilogyCourseLab.css'

let pet: typeof import('./TrilogyNuclearLab') | undefined

export function NuclearIllustration({ figure }: { figure: NonNullable<TrilogyStep['nuclearFigure']> }) {
  return pet ? <pet.StoryFigure figure={figure} /> : null
}

/** Prepare the chapter-only workbench before the entry screen can admit play. */
export async function prepareTrilogyTools(id: TrilogyId) {
  if (id === 'ch5' && !pet) pet = await import('./TrilogyNuclearLab')
}

export function TrilogyLab({ state, chapter, tool, update }: { state: GameState; chapter: TrilogyChapter;
  tool: TrilogyTool; update: (fn: (s: GameState) => GameState) => void }) {
  const p = trilogyProgress(state, chapter.id)!, node = p.stepId
  const ch3 = chapter.id === 'ch3'

  const doneCopy = trilogyToolActionCopy(chapter.id, tool.task)
  const assistedCopy = trilogyToolActionCopy(chapter.id, tool.task, true)
  const saved = p.tools[node] ?? trilogyToolDefaults(tool)
  const gate = useRef({ until: 0 })
  const set = (patch: Partial<typeof saved>) => update(s => {
    const current = trilogyProgress(s, chapter.id)?.tools[node] ?? trilogyToolDefaults(tool)
    const next = { ...current, ...patch }
    return updateTrilogyTool(s, chapter.id, node, next)
  })
  const finish = (assisted: boolean, now: number) => { if (acceptInput(gate.current, now, 500)) update(s => completeTrilogyTool(s, chapter, node, assisted)) }
  const image = tool.images?.[saved.choice] ?? tool.image
  const choices = tool.kind === 'mri' ? Object.keys(tool.images ?? { T1: '', T2: '', FLAIR: '' })
    : tool.task === 'probe' ? ['凸阵', '线阵', '相控阵'] : []
  const objectImages = ch3 && tool.task === 'probe' ? tool.objectImages : undefined
  const ultrasound = ['echo', 'tgc', 'm_mode', 'doppler', 'resolution', 'spatial_resolution'].includes(tool.task)
  const nuclear = tool.kind === 'pet'
  const magnetic = tool.task.startsWith('mri-')
  const course = ultrasound || nuclear || magnetic
  const courseProps = { task: tool.task, variant: tool.variant, value: saved.value, secondary: saved.secondary, choice: saved.choice, onChange: set }
  const probe = ultrasoundParameters({ position: saved.value, gain: 50, depth: 55, probe: saved.choice }).probe
  return <div data-trilogy-lab={tool.task} data-trilogy-kind={tool.kind} className="trilogy-lab" onClick={e => e.stopPropagation()}>
    <header><span className="text-teal-200 text-xs">{tool.kind === 'ultrasound' ? '探头与显示' : tool.kind === 'mri' ? '工作站 · 序列对照' : '核医学工作站'}</span><h2>{tool.title}</h2>
      {nuclear && pet ? <pet.PetGuide tool={tool} saved={saved} /> : <p>{tool.prompt}</p>}
    </header>
    {nuclear && pet ? <pet.TrilogyNuclearLab {...courseProps} tool={tool} actions={p.tools[node]?.actions} /> : ultrasound ? <TrilogyUltrasoundLab {...courseProps} image={image} /> : magnetic ? <TrilogyMriLab {...courseProps} /> : <div className="trilogy-lab-work">
      <div className="trilogy-lab-image">
        {tool.kind === 'ultrasound' ? <UltrasoundPhantom position={tool.task === 'probe' ? saved.value : 50} gain={tool.task === 'gain' ? saved.value : 50}
          depth={tool.task === 'depth' ? saved.value : 55} probe={tool.task === 'probe' ? saved.choice : '线阵'} /> : image && <img src={imageAsset(image)} className="pixel" alt="当前图像" style={{
          filter: tool.task === 'gain' ? `brightness(${.25 + saved.value / 65}) contrast(${.8 + saved.value / 200})`
            : undefined,
          transform: tool.task === 'depth' ? `scale(${1 + (100 - saved.value) / 120})`
            : undefined,
          clipPath: tool.task === 'probe' && saved.choice === '相控阵' ? 'polygon(50% 0,100% 100%,0 100%)'
            : tool.task === 'probe' && saved.choice === '线阵' ? 'inset(0 18%)' : undefined,
        }} />}
        {image && tool.task === 'artifact' && saved.value < 50 && <img src={imageAsset(image)} className="pixel trilogy-fusion-overlay" alt="运动重影示意"
          style={{ transform: 'translateX(12px)', opacity: .3 }} />}
      </div>
      <aside className="trilogy-lab-controls">
        {choices.length > 0 && <div className={`grid grid-cols-3 gap-2${objectImages ? ' trilogy-probe-choices' : ''}`}>{choices.map(choice => <button key={choice} aria-pressed={saved.choice === choice} onClick={() => set({ choice })}>{objectImages ? <>{objectImages[choice] && <img src={imageAsset(objectImages[choice])} alt="" className="pixel" />}<span>{choice}</span></> : choice}</button>)}</div>}
        {tool.task === 'artifact' ? <div className="grid grid-cols-2 gap-2"><button aria-pressed={saved.value < 50} onClick={() => set({ value: 25 })}>看受运动影响的那段</button><button aria-pressed={saved.value >= 50} onClick={() => set({ value: 75 })}>沟通后必要补采</button></div>
          : tool.task !== 'sequence' && <label>{tool.task === 'probe' ? '探头位置' : tool.task === 'depth' ? '显示深度' : '总增益'}
            <input aria-label="主要调节" type="range" min="0" max="100" value={saved.value} onChange={e => set({ value: Number(e.target.value) })} /></label>}
        <p className="text-sm text-slate-300">{tool.task === 'gain' ? saved.value < 35 ? '暗处还埋着细节。慢慢调亮看看。' : saved.value > 80 ? '亮得发白，层次开始挤在一起。' : ch3 ? '亮暗层次能分辨了。' : '能分开亮暗了。先留这一版。'
          : tool.task === 'probe' ? `这支${probe.label}探头：${probe.frequency.toFixed(1)} MHz。${probe.kind === 'linear' ? '矩形视野，浅处细节更清楚，深处衰减也更明显。' : probe.kind === 'convex' ? '弧顶展开的视野，频率较低，兼顾深处与范围。' : '从小接触面展开扇形视野，方便从肋间观察。'}`
              : tool.task === 'sequence' ? `当前查看 ${saved.choice}。同一处结构，换一种对比。`
                : tool.task === 'artifact' ? saved.value < 50 ? '重影让轮廓不稳。试着改善运动条件。' : '轮廓稳定了，再交老师核对。' : ch3 ? '调整显示深度，看看目标是否完整、大小是否合适。' : '调整后与对照比较，不必一次做到完美。'}</p>
        {!ch3 && <details><summary>请同事带我看看</summary><p>{tool.help}</p><button onClick={() => finish(true, performance.now())}>一起看过了，回到故事</button></details>}
      </aside>
    </div>}
    {!nuclear && (course || ch3) && <details className="trilogy-course-help"><summary>{ch3 ? '请梅姐讲讲' : '请同事带我看看'}</summary><p>{tool.help}</p><button onClick={() => finish(true, performance.now())}>{assistedCopy}</button></details>}
    <footer>
      {nuclear && pet && <pet.PetDemo tool={tool} onChange={set} />}
      <button data-trilogy-tool-done className="trilogy-primary" disabled={!toolReady(tool, saved)}
        onClick={() => finish(nuclear && !!p.tools[node]?.actions?.includes('demo'), performance.now())}>{doneCopy}</button>
    </footer>
  </div>
}
