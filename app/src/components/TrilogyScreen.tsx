import { useEffect, useEffectEvent, useRef, useState, type ReactNode } from 'react'
import { CHARACTERS, SHOP_ITEMS } from '../game/data'
import { condOk, playSfx } from '../game/store'
import type { GameState } from '../game/types'
import type { TrilogyChapter } from '../game/trilogy-types'
import { ownedTrilogyHistory } from '../game/trilogy-collections'
import { trilogyProgress, trilogyStep, trilogyAdvance, trilogyChoose, trilogyGive, trilogyCheckin,
  nextTrilogyShift, trilogyBuy, trilogyReadBook, answerTrilogyQuiz, nextTrilogyQuiz,
  finishTrilogyQuiz, issueTrilogyCertificate, restartTrilogy, trilogyCredential, trilogyShopItems, trilogyHeardCue,
  beginTrilogyScan, completeTrilogyScan, trilogyQuizContent, trilogyBookUnlocked } from '../game/trilogy-session'
import { trilogyVoice } from '../game/trilogy-audio'
import { imageAsset } from '../lib/image-assets'
import { assetUrl } from '../lib/chapter-assets'
import { useDialogueChoiceGuard } from '../hooks/use-dialogue-choice-guard'
import { DIALOGUE_CHARACTER_MS, waitForDialogueChoices } from '../game/dialogue-timing'
import { acceptInput } from '../game/input-gate'
import { createTrilogyDialogueClick, trilogyDialoguePresentationKey, trilogyTargetHasDialogue } from '../game/trilogy-dialogue-click'
import { DialogueStage, DialogueShade, DialogueHeader, DialoguePortrait, DialoguePanel, DialogueChoices, DialogueChoice } from './DialogueScene'
import { SceneBackground } from './SceneBackground'
import { FullscreenBtn } from './FullscreenButton'
import Ch2Checkin from './Ch2Checkin'
import { NuclearIllustration, TrilogyLab } from './TrilogyLab'
import { EchoDopplerSpectrum } from './EchoDopplerSpectrum'
import { MriPulsationImage } from './MriPulsationImage'
import { TRILOGY_DOCUMENTS } from '../game/trilogy-documents'
import { TrilogyDocument } from './TrilogyDocument'
import { StoryFigurePanel } from './StoryFigurePanel'
import { ch4ContactName, TRILOGY_COMMUNICATION_CUES } from '../game/trilogy-communications'
import { TRILOGY_EVIDENCE, TRILOGY_CASE_NAMES } from '../game/trilogy-evidence'
import { isTrilogyPlayable } from '../game/chapter-availability'
import { TrilogyScan } from './TrilogyScan'
import { LdctCinematic } from './LdctCinematic'
import { ch3ContactName, ch3NeedsSettlementChoice, ch3PurchaseButton } from './ch3-presentation'
import { Ch3Book } from './Ch3Book'
import { PaperBookOverlay } from './PaperBookOverlay'
import { FiveShiftSettlement } from './Ch3Settlement'
import { ChapterQuizView } from './ChapterQuizView'
import './TrilogyScreen.css'

type Overlay = 'shop' | 'book' | 'manual' | 'badges' | 'bag' | 'replay'
type Props = { state: GameState; chapter: TrilogyChapter; update: (fn: (s: GameState) => GameState) => void;
  onExit: () => void; renderText: (text: string, shown?: number) => ReactNode }
const BTN = 'min-h-10 rounded-lg border border-slate-600 bg-slate-800/90 px-3 py-2 text-sm text-slate-100 hover:border-teal-400'
const HEADER_BTN = 'text-xs text-slate-400 hover:text-teal-300 border border-slate-700 rounded px-2 py-0.5'
// Like Chapters 1/2, destination icons live in the choice wording. Unmarked
// replies get a neutral speech icon; icons never reveal rewards or correctness.
const ch3ChoiceLabel = (text: string) => /^\p{Extended_Pictographic}/u.test(text.trimStart()) ? text : `💬 ${text}`
const FIVE_SHIFT_CHOICE_CLASS = 'shrink-0 disabled:opacity-60 disabled:cursor-not-allowed'

/** The same dialogue primitives, timing and pointer guard as Chapters 1 and 2. */
export function TrilogyScreen({ state, chapter, update, onExit, renderText }: Props) {
  const p = trilogyProgress(state, chapter.id)!
  const shift = chapter.shifts[p.shift], node = p.stepId, raw = trilogyStep(state, chapter)
  const [overlay, setOverlay] = useState<Overlay | null>(null)
  const [presentation, setPresentation] = useState(0)
  const [typing, setTyping] = useState({ scope: '', count: 0 })
  const [readyScope, setReadyScope] = useState('')
  const [badge, setBadge] = useState<string | null>(null)
  const [muted, setMuted] = useState(() => { try { return localStorage.getItem('mr-trilogy-muted') === '1' } catch { return false } })
  const pendingVoice = useRef<{ scope: string; play: () => void } | null>(null)
  const dialogueClick = useRef(createTrilogyDialogueClick(() => playSfx('click')))
  const known = useRef(new Set(state.badges)), nav = useRef({ until: 0 }), sounds = useRef(new Set<string>())
  const stage = useRef<HTMLDivElement>(null), dialog = useRef<HTMLDivElement>(null)
  const reply = p.giftReply
  const text = reply?.text ?? raw.text ?? ''
  const scope = trilogyDialoguePresentationKey({ chapter: chapter.id, runId: p.runId, node, phase: p.phase,
    presentation, overlay, speaker: reply?.person ?? raw.speaker ?? 'sys', replyPerson: reply?.person, text })
  const plain = text.replaceAll('**', '')
  const shown = typing.scope === scope ? typing.count : 0
  const done = shown >= plain.length
  const ready = readyScope === scope
  const changeOverlay = (next: Overlay | null) => { setPresentation(value => value + 1); setOverlay(next) }
  const checkin = p.phase === 'story' && node === (shift.checkinAt ?? shift.start) && !p.applied.includes(`checkin:${p.shift}`)
  const blocked = !!overlay || !!raw.tool || !!raw.scan || checkin || !['story', 'epilogue'].includes(p.phase)
  const choices = reply ? [] : (raw.choices ?? []).filter(c => condOk(state, c.cond ? { ...c.cond, ap: undefined } : undefined))
  const canGive = !!raw.giftTo && !reply && !blocked && !p.gifts.includes(`${p.shift}:${raw.giftTo}`)
  const giftItems = canGive ? (['milktea', 'snack'] as const).filter(item => state.items.includes(item)) : []
  const settlementChoice = ch3NeedsSettlementChoice(chapter.id, p.phase, raw.end, !!reply)
  const choiceClass = chapter.id === 'ch4' ? '' : FIVE_SHIFT_CHOICE_CLASS
  const choiceGuard = useDialogueChoiceGuard(scope, ready && !blocked)
  useEffect(() => {
    const click = dialogueClick.current
    if (blocked || !plain.length) { click.cancel(); return }
    click.begin(scope, !muted && !document.hidden)
    const hide = () => { if (document.hidden) click.cancel() }
    document.addEventListener('visibilitychange', hide)
    return () => { document.removeEventListener('visibilitychange', hide); click.cancel() }
  }, [scope, blocked, plain.length, muted])
  useEffect(() => {
    if (blocked || done) return
    const started = performance.now()
    const tick = () => {
      const count = Math.min(plain.length, Math.floor((performance.now() - started) / DIALOGUE_CHARACTER_MS))
      setTyping(current => current.scope === scope && current.count >= count ? current : { scope, count })
    }
    const interval = window.setInterval(tick, DIALOGUE_CHARACTER_MS)
    return () => clearInterval(interval)
  }, [scope, plain.length, blocked, done])
  useEffect(() => {
    if (!done || blocked) return
    return waitForDialogueChoices(() => setReadyScope(scope))
  }, [done, blocked, scope])
  useEffect(() => {
    const target = dialog.current
    if (!target) return
    const measure = () => {
      const height = `${target.getBoundingClientRect().height}px`
      stage.current?.style.setProperty('--trilogy-dialog-height', height)
      stage.current?.style.setProperty('--ldct-dialog-height', height)
    }
    measure(); const observer = new ResizeObserver(measure); observer.observe(target)
    return () => observer.disconnect()
  }, [scope])
  useEffect(() => {
    const target = stage.current?.querySelector<HTMLElement>(':scope > .top-0')
    if (!target) return
    const measure = () => {
      const height = `${target.getBoundingClientRect().height}px`
      stage.current?.style.setProperty('--trilogy-header-height', height)
      stage.current?.style.setProperty('--ldct-header-height', height)
    }
    measure(); const observer = new ResizeObserver(measure); observer.observe(target)
    return () => observer.disconnect()
  }, [])
  useEffect(() => {
    const fresh = state.badges.find(id => chapter.badges[id] && !known.current.has(id))
    state.badges.forEach(id => known.current.add(id))
    if (!fresh) return
    setBadge(fresh); if (!muted) void playSfx('badge')
    const timer = setTimeout(() => setBadge(null), 2800)
    return () => clearTimeout(timer)
  }, [state.badges, chapter, muted])
  useEffect(() => {
    if (raw.scan && !p.scans?.[node]) update(s => beginTrilogyScan(s, chapter, node))
  }, [node, raw.scan, p.scans, chapter, update])
  const playSceneCue = useEffectEvent(() => {
    if (muted || sounds.current.has(node)) return
    sounds.current.add(node)
    const cue = TRILOGY_COMMUNICATION_CUES[node]
    const audio: HTMLAudioElement[] = []
    let canceled = false, voiceTimer: number | undefined
    let ring: HTMLAudioElement | undefined
    if (cue && !p.heardCues?.includes(node)) {
      update(s => trilogyHeardCue(s, chapter.id, node))
      ring = new Audio(assetUrl(cue === 'call' ? 'audio/ch2_mobile_call_v1.mp3' : 'audio/ch2_mobile_message_v1.mp3'))
      audio.push(ring); ring.volume = .25
    }
    const voiceId = trilogyVoice(chapter, raw)
    const voiceKey = `voice:${voiceId}`
    let startVoice: (() => void) | undefined
    if (voiceId && !p.heardCues?.includes(voiceKey) && !p.heardCues?.includes(`voice:${node}`)) {
      const voiceScope = scope
      const voice = new Audio(assetUrl(`audio/${voiceId}.mp3`)); audio.push(voice); voice.volume = .42
      startVoice = () => {
        if (canceled || document.hidden) return
        void voice.play().then(() => {
          if (canceled) return
          pendingVoice.current = null; update(s => trilogyProgress(s, chapter.id)?.stepId === node ? trilogyHeardCue(s, chapter.id, voiceKey) : s)
        }, () => { if (!canceled) pendingVoice.current = { scope: voiceScope, play: startVoice! } })
      }
    } else if (raw.sfx) void playSfx(raw.sfx === 'vox_luzhou' ? `vox_luzhou_${state.gender}` : raw.sfx)
    if (ring) {
      const playback = ring.play()
      if (startVoice && chapter.id === 'ch4') {
        let started = false
        const start = () => {
          if (started) return
          started = true
          if (voiceTimer !== undefined) window.clearTimeout(voiceTimer)
          startVoice!()
        }
        // A voice on the arrival node starts after the cue, not underneath it.
        // Rejected/blocked ring playback releases the voice immediately; the
        // fallback also covers an interrupted or decoder-stalled notification.
        void playback.then(() => { if (!canceled) ring!.addEventListener('ended', start, { once: true }) }, start)
        voiceTimer = window.setTimeout(start, cue === 'call' ? 2300 : 900)
      } else { void playback.catch(() => {}); startVoice?.() }
    } else startVoice?.()
    return () => {
      canceled = true
      if (voiceTimer !== undefined) window.clearTimeout(voiceTimer)
      pendingVoice.current = null
      audio.forEach(sound => { sound.pause(); sound.src = '' })
    }
  })
  useEffect(() => { if (!blocked) return playSceneCue() }, [node, blocked, muted])
  const distressStartedAt = raw.scan?.distress?.voice ? p.scans?.[node]?.startedAt : undefined
  const playDistress = useEffectEvent(() => {
    const distress = raw.scan?.distress
    if (!distress?.voice || muted || distressStartedAt === undefined) return
    const receipt = `voice:${distress.voice}`
    if (p.heardCues?.includes(receipt)) return
    const voice = new Audio(assetUrl(`audio/${distress.voice}.mp3`))
    voice.volume = .42
    let ready = false, pending = false, canceled = false
    const play = () => {
      if (!ready || pending || canceled || document.hidden) return
      pending = true
      void voice.play().then(() => {
        if (canceled) return
        update(s => trilogyProgress(s, chapter.id)?.stepId === node ? trilogyHeardCue(s, chapter.id, receipt) : s)
      }, () => { pending = false })
    }
    const visibility = () => { if (document.hidden) voice.pause(); else play() }
    const timer = window.setTimeout(() => { ready = true; play() }, Math.max(0, distressStartedAt + distress.atMs - Date.now()))
    const events = ['pointerdown', 'keydown', 'visibilitychange']
    events.forEach(event => document.addEventListener(event, visibility))
    return () => {
      canceled = true; window.clearTimeout(timer); voice.pause(); voice.removeAttribute('src'); voice.load()
      events.forEach(event => document.removeEventListener(event, visibility))
    }
  })
  useEffect(() => playDistress(), [node, distressStartedAt, muted])
  const advance = (now: number) => {
    if (blocked || !acceptInput(nav.current, now, 300)) return
    if (!done) {
      dialogueClick.current.gesture(scope, !muted && !document.hidden)
      if (!muted && !document.hidden && pendingVoice.current?.scope === scope) pendingVoice.current.play()
      setTyping({ scope, count: plain.length }); return
    }
    if (!choices.length && !giftItems.length && !settlementChoice) {
      if (!reply && (raw.end || !trilogyTargetHasDialogue(chapter, state, raw.next)) && !muted) void playSfx('click')
      update(s => trilogyAdvance(s, chapter, node))
    }
  }
  const choose = (index: number, now: number) => {
    if (!choiceGuard.accept(index) || !acceptInput(nav.current, now, 300)) return
    if (index < choices.length && ['@shop', '@book'].includes(choices[index].next)) {
      if (!muted) void playSfx('click')
      changeOverlay(choices[index].next === '@shop' ? 'shop' : 'book')
      if (choices[index].next === '@book' && chapter.id !== 'ch4') update(s => trilogyReadBook(s, chapter))
    }
    else if (index < choices.length) {
      const choice = choices[index]
      if (!condOk(state, choice.cond)) return
      const flags = choice.effect?.flag ? { ...state.flags, [choice.effect.flag]: true } : state.flags
      if (!trilogyTargetHasDialogue(chapter, { flags }, choice.next)
          && (!choice.risk || !trilogyTargetHasDialogue(chapter, { flags }, choice.risk.next)) && !muted) void playSfx('click')
      update(s => trilogyChoose(s, chapter, node, choice))
    }
    else if (index < choices.length + giftItems.length) update(s => trilogyGive(s, chapter, node, giftItems[index - choices.length]))
    else {
      if (settlementChoice && !muted) void playSfx('click')
      update(s => trilogyAdvance(s, chapter, node))
    }
  }
  const speakerKey = reply?.person ?? raw.speaker ?? 'sys'
  const character = chapter.characters[speakerKey] ?? CHARACTERS[speakerKey]
  const person = speakerKey === 'me' && character ? { ...character, name: state.gender === 'f' ? '林小满' : '陈一帆' } : character
  const sprite = reply ? chapter.characters[reply.person]?.sprite : raw.phone || raw.radio ? undefined
    : raw.sprite ?? (speakerKey !== 'sys' && speakerKey !== 'me' ? chapter.characters[speakerKey]?.sprite : undefined)
  const phoneSprite = raw.phone
  const contactName = chapter.id === 'ch3' ? ch3ContactName(chapter, raw)
    : chapter.id === 'ch4' ? ch4ContactName(chapter, node, raw)
      : (phoneSprite && Object.values(chapter.characters).find(contact => contact.sprite === phoneSprite)?.name)
        || (raw.communication === 'call' ? '电话' : '手机短信')
  const savedBackground = raw.bg ?? p.viewBg ?? shift.background
  const background = savedBackground === 'bg_mri_room' ? 'bg_mri_room_day_v2'
    : savedBackground === 'bg_mri_corridor' ? 'bg_mri_corridor_day_v2' : savedBackground
  const objectImage = chapter.id !== 'ch4' && raw.imageKind === 'object'
  const echoSpectrum = chapter.id === 'ch3' && raw.echoSpectrum && !objectImage
  const optionsVisible = done && (choices.length + giftItems.length > 0 || settlementChoice)
  return <DialogueStage ref={stage} className="trilogy-root" data-trilogy={chapter.id} data-trilogy-node={node} data-trilogy-phase={p.phase}
    onPointerDownCapture={choiceGuard.pointerDown} onPointerCancelCapture={choiceGuard.cancel}
    onKeyDownCapture={choiceGuard.keyDown} onClickCapture={choiceGuard.click} onClick={event => advance(event.timeStamp)}>
    <SceneBackground name={background} /><DialogueShade />
    <DialogueHeader title={`${chapter.icon} 第${chapter.id.slice(2)}章 · ${chapter.title} · ${p.phase === 'epilogue' ? '尾声' : shift.title}`}>
      <span>💰 {state.gold}</span><span className={state.ap > 0 ? 'text-sky-300' : 'text-slate-600'}>⚡×{state.ap}</span>
      <button className={HEADER_BTN} onClick={e => { e.stopPropagation(); changeOverlay('manual') }}>📖 手册</button>
      <button className={HEADER_BTN} onClick={e => { e.stopPropagation(); changeOverlay('badges') }}>🏅 勋章</button>
      <button className={HEADER_BTN} onClick={e => { e.stopPropagation(); changeOverlay('book'); if (chapter.id !== 'ch4') update(s => trilogyReadBook(s, chapter)) }}>📚 旧书</button>
      <button className={HEADER_BTN} onClick={e => { e.stopPropagation(); const value = !muted; setMuted(value); try { localStorage.setItem('mr-trilogy-muted', value ? '1' : '0') } catch { /* Session-only preference remains usable. */ } }}>{muted ? '🔇 声音关' : '🔊 声音开'}</button>
      <FullscreenBtn /><button className={HEADER_BTN} title="进度已自动保存，可随时离开" onClick={e => { e.stopPropagation(); onExit() }}>💾 回大厅</button>
    </DialogueHeader>
    {['story', 'epilogue'].includes(p.phase) && <>
      {raw.nuclearFigure && <NuclearIllustration figure={raw.nuclearFigure} />}
      {raw.image && !raw.tool && !raw.scan && (raw.closeup
        ? <LdctCinematic key={chapter.id === 'ch5' ? raw.image : node} scene={{ id: node, image: raw.image, alt: raw.imageLabel ?? '剧情特写', motion: raw.cameraMotion ?? 'push' }} />
        : <StoryFigurePanel key={node} image={raw.image} label={raw.imageLabel} object={objectImage}
            twoPortraits={objectImage && !!sprite && !!raw.sprite2} inspect={chapter.id === 'ch5'}>
          {raw.propIndex !== undefined
            ? <svg role="img" aria-label={raw.imageLabel} viewBox="0 0 1 1" className="w-full h-full max-w-64 max-h-64 place-self-center">
                <svg width="1" height="1" overflow="hidden">
                  <image href={imageAsset(raw.image)} x={-(raw.propIndex % 5)} y={-Math.floor(raw.propIndex / 5)} width="5" height="5" />
                </svg>
              </svg>
            : TRILOGY_DOCUMENTS[raw.image] ? <TrilogyDocument id={raw.image} /> : raw.image === 'mri_real_motion_ghost_v1' ? <MriPulsationImage /> : echoSpectrum
            ? <div className="trilogy-echo-pair"><img src={imageAsset(raw.image)} alt={raw.imageLabel ?? '心脏彩色多普勒'} className="pixel" /><EchoDopplerSpectrum /></div>
            : <img src={imageAsset(raw.image)} alt={raw.imageLabel ?? (objectImage ? '物品' : '剧情图像')} className="pixel" />}
        </StoryFigurePanel>)}
      {sprite && !raw.closeup && <DialoguePortrait className="pointer-events-none" src={imageAsset(sprite === 'me' ? `char_${state.gender}` : sprite)} alt={person?.name ?? '人物'} />}
      {raw.sprite2 && !raw.closeup && <DialoguePortrait className="pointer-events-none" side="right" src={imageAsset(raw.sprite2)} alt="同场人物" />}
      {(raw.communication || phoneSprite) && <div className="trilogy-communication absolute top-12 right-4 portrait:top-[4.5rem] portrait:right-2 portrait:px-2 portrait:py-1 portrait:gap-2 z-30 flex items-center gap-3 bg-slate-900/90 border-2 border-emerald-600 rounded-xl px-3 py-2 shadow-2xl">
        <div className="portrait:w-10 portrait:h-10 w-14 h-14 md:w-16 md:h-16 rounded-full overflow-hidden border-2 border-emerald-400 bg-slate-800 shrink-0 flex items-center justify-center">
          {phoneSprite ? <img src={imageAsset(phoneSprite)} className="w-full h-full object-cover object-top pixel" alt="来电头像" /> : <span className="text-2xl">{raw.communication === 'sms' ? '📩' : '☎️'}</span>}
        </div>
        <div className="text-left"><p className="text-emerald-300 text-xs md:text-sm tracking-widest animate-pulse">{raw.communication === 'sms' ? '📩 短信' : '📞 通话中'}</p><p className="text-slate-400 text-xs">{contactName}</p></div>
      </div>}
      {!raw.tool && !raw.scan && !checkin && <DialoguePanel dialogRef={dialog} speaker={person} textKey={scope} text={renderText(text, shown)} arrow={done && !optionsVisible}>
        {optionsVisible && <DialogueChoices>{choices.map((choice, index) => <DialogueChoice key={`${choice.next}:${index}`} data-dialogue-choice={String(index)}
          className={`${choiceClass}${choice.icon ? ' trilogy-choice-with-icon' : ''}`}
          disabled={!condOk(state, choice.cond)} aria-disabled={!ready || !condOk(state, choice.cond)} onClick={event => choose(index, event.timeStamp)}>
            {choice.icon && <span className="trilogy-choice-icon" aria-hidden="true">{choice.icon}</span>}
            {chapter.id === 'ch3' ? renderText(ch3ChoiceLabel(choice.text)) : <span className="trilogy-choice-label">{renderText(choice.text)}</span>}
          </DialogueChoice>)}
          {giftItems.map((item, index) => <DialogueChoice key={item} className={choiceClass} data-dialogue-choice={String(choices.length + index)} aria-disabled={!ready}
            onClick={event => choose(choices.length + index, event.timeStamp)}>{item === 'milktea' ? '🧋 把奶茶递过去' : '🍪 拆开零食一起吃'}</DialogueChoice>)}
          {giftItems.length > 0 && !choices.length && !settlementChoice && <DialogueChoice className={choiceClass} data-dialogue-choice={String(giftItems.length)} aria-disabled={!ready} onClick={event => choose(giftItems.length, event.timeStamp)}>{chapter.id === 'ch4' ? '接着聊 →' : '💬 继续交谈 →'}</DialogueChoice>}
          {settlementChoice && <button data-trilogy-settle data-dialogue-choice={String(choices.length + giftItems.length)} aria-disabled={!ready}
            className="w-full shrink-0 rounded-lg bg-teal-500/90 py-3 font-bold tracking-widest text-slate-950 hover:bg-teal-400 transition-all"
            onClick={event => choose(choices.length + giftItems.length, event.timeStamp)}>🌅 {chapter.id === 'ch4' ? '本段结束' : '本班结束'} · 结算 →</button>}
        </DialogueChoices>}
        {optionsVisible && choices.some(choice => !condOk(state, choice.cond)) && <small className="block mt-2 text-amber-200">行动力不足，可以先去小卖部喝杯咖啡。</small>}
        {chapter.id === 'ch4' && /hub$/.test(node) && done && <button className="mt-2 text-xs text-amber-200" onClick={e => { e.stopPropagation(); changeOverlay('shop') }}>🛒 去小卖部 · 咖啡可补行动力</button>}
      </DialoguePanel>}
      {raw.tool && !checkin && <TrilogyLab state={state} chapter={chapter} tool={raw.tool} update={update} />}
      {raw.scan && p.scans?.[node] && <TrilogyScan key={`${p.runId}:${node}`} scan={raw.scan} node={node} startedAt={p.scans[node].startedAt}
        muted={muted} onDone={() => update(s => completeTrilogyScan(s, chapter, node))} />}
      {checkin && <Ch2Checkin title={`${shift.date} · ${shift.title}`} rewardText="打卡上岗 · 金币＋50"
        model={chapter.id === 'ch4' ? 'MRI · 04' : undefined}
        ariaLabel={chapter.id === 'ch4' ? `${chapter.title}日程打卡` : undefined}
        {...(chapter.id === 'ch5' && { model: 'PET · 05', ariaLabel: '第五章核医学中心跟班打卡' })}
        onComplete={() => { if (!muted) void playSfx('stamp'); update(s => trilogyCheckin(s, chapter)) }} />}
    </>}
    {(p.phase === 'settle' || p.phase === 'done') && <TrilogySettlement state={state} chapter={chapter} update={update}
      onNext={() => update(s => nextTrilogyShift(s, chapter))} onOverlay={changeOverlay} onExit={onExit} />}
    {p.phase === 'quiz' && <TrilogyQuiz state={state} chapter={chapter} update={update} />}
    {badge && !(chapter.id === 'ch5' && p.done) && <div className="trilogy-award pointer-events-none"><span>{chapter.badges[badge].icon}</span><strong>{chapter.badges[badge].name}</strong><small>勋章已收好</small></div>}
    {overlay && <TrilogyOverlay overlay={overlay} state={state} chapter={chapter} update={update} close={() => changeOverlay(null)} renderText={renderText} />}
  </DialogueStage>
}

function TrilogySettlement({ state, chapter, update, onNext, onOverlay, onExit }: Omit<Props, 'renderText'> & {
  onNext: () => void; onOverlay: (overlay: Overlay) => void }) {
  const p = trilogyProgress(state, chapter.id)!, base = p.snapshots[String(p.shift)]
  if (chapter.id !== 'ch4') return <FiveShiftSettlement state={state} chapter={chapter} progress={p} itemName={id => itemName(id, chapter)}
    certificate={<TrilogyCertificate state={state} chapter={chapter} update={update} />} onNext={onNext} onExit={onExit}
    onReplay={chapter.id === 'ch5' ? () => onOverlay('replay') : undefined}
    onOverlay={overlay => { onOverlay(overlay); if (overlay === 'book') update(s => trilogyReadBook(s, chapter)) }} />
  const names = { gold: '💰 科室存款', skill: '🩺 医术', heart: '🧡 人心', wealth: '🏠 家业' }
  return <main className="trilogy-settlement" onClick={e => e.stopPropagation()}>
    <p className="text-teal-200 tracking-widest">第{chapter.id.slice(2)}章 · {chapter.title}</p>
    <h1>{p.done ? '这一章，交给你了' : `${chapter.shifts[p.shift].title} · 日程结算`}</h1>
    <p className="text-slate-300 text-sm">{p.done ? '考核与尾声已完成，领取凭证，或再看看留下的东西。' : '进度已保存。先歇一会儿，下一段等你亲自开始。'}</p>
    <div className="trilogy-stats">{(Object.keys(names) as (keyof typeof names)[]).map(key => <section key={key}><small>{names[key]}</small><strong>{state[key]}{key === 'gold' ? ' 金币' : ' 点'}</strong>
      <span className={state[key] > (base?.[key] ?? state[key]) ? 'text-teal-300' : 'text-slate-400'}>本班 {state[key] - (base?.[key] ?? state[key]) > 0 ? '+' : ''}{state[key] - (base?.[key] ?? state[key])}</span></section>)}
      <section><small>📅 学习日志</small><strong>{p.shift + 1} / {chapter.shifts.length} 段</strong><span>考核与尾声另行记入</span></section><section><small>设备交接</small><strong className="text-teal-200">交班待机</strong><span>{chapter.equipment}</span></section></div>
    <section className="trilogy-panel"><h3 className="text-amber-200">设备间 · {chapter.equipment}</h3><p>本班图像与记录已交接，设备待机，机房暂时安静下来。</p>
      <div className="my-3 border-y border-slate-600 py-3 text-sm">🎒 {state.items.length ? state.items.map(id => itemName(id, chapter)).join('、') : '背包暂时空着'}<button className={`${BTN} ml-2`} onClick={() => onOverlay('bag')}>查看用途</button></div>
      <ul className="space-y-2 text-sm"><li>🔓 老伙计 · 第一章 · CR / X光</li><li>🔓 快与狠 · 第二章 · CT</li><li>🔓 回声 · 第三章 · 超声</li><li>{isTrilogyPlayable('ch4') ? '🔓' : '🔒'} 共振 · 第四章 · MRI · {isTrilogyPlayable('ch4') ? '可从大厅进入' : '尚未开放'}</li><li>{isTrilogyPlayable('ch5') ? '🔓' : '🔒'} 微光 · 第五章 · PET/CT · {isTrilogyPlayable('ch5') ? '可从大厅进入' : '尚未开放'}</li><li>🔓 DR / DSA / 低剂量CT · 番外篇 · 可从大厅进入</li></ul>
    </section>
    {p.done && <TrilogyCertificate state={state} chapter={chapter} update={update} />}
    <div className="trilogy-bottom-menu">{!p.done && <button className="trilogy-primary" data-trilogy-next-shift onClick={onNext}>{p.shift === chapter.shifts.length - 1 ? '前往考核 →' : '进入下一段 →'}</button>}
      <button className={BTN} onClick={() => onOverlay('shop')}>🛒 小卖部</button><button className={BTN} onClick={() => onOverlay('manual')}>📖 手册</button>
      <button className={BTN} onClick={() => onOverlay('badges')}>🏅 勋章墙</button><button className={BTN} onClick={() => onOverlay('book')}>📚 旧书</button>
      {p.done && <button className={BTN} onClick={() => onOverlay('replay')}>重玩本章</button>}<button className={BTN} onClick={onExit}>💾 回大厅</button></div>
  </main>
}

function TrilogyQuiz({ state, chapter, update }: Omit<Props, 'onExit' | 'renderText'>) {
  const p = trilogyProgress(state, chapter.id)!, quiz = p.quiz!, row = quiz.questions[quiz.index]
  const content = trilogyQuizContent(state, chapter), question = content[row.question]
  const gate = useRef({ until: 0 })
  const [readyScope, setReadyScope] = useState('')
  const scope = `${chapter.id}:quiz:${quiz.index}:${row.selected ?? 'open'}`
  const ready = readyScope === scope
  useEffect(() => waitForDialogueChoices(() => setReadyScope(scope)), [scope])
  const guard = useDialogueChoiceGuard(scope, ready)
  const act = (f: (s: GameState) => GameState, now: number) => { if (acceptInput(gate.current, now, 500)) update(f) }
  const score = quiz.questions.filter(r => r.selected === content[r.question].answer).length
  const showAnswer = chapter.id === 'ch3' && row.selected !== undefined
  if (chapter.id === 'ch4' || chapter.id === 'ch5') {
    const pet = chapter.id === 'ch5'
    const questions = quiz.questions.map(item => {
      const source = content[item.question]
      return { q: source.q, explain: source.explain, options: item.order.map(answer => source.options[answer]), answer: item.order.indexOf(source.answer) }
    })
    const gradeInfo = pet ? {
      S: { title: 'S级 · 全对', line: '顾老师把答卷翻过来：「有空给下一批进修生讲讲那两盏灯。」' },
      A: { title: 'A级 · 稳当', line: '顾老师点点那道错题：「回控制台还看得见。记住当时哪一步就行。」' },
      B: { title: 'B级 · 通过', line: '「回去带新人前，再把错的那几道想一遍。」顾老师把卷子还给你。' },
      C: { title: 'C级 · 再看看', line: '宁宁把本子推过来：「看哪道卡住了，我陪你找那天的图。」' },
    } : {
      S: { title: 'S级 · 全对', line: '老周把卷子折好塞回你手里：「行，明天你先看一圈，有拿不准的再喊我。」' },
      A: { title: 'A级 · 稳当', line: '老周指着那道错题：「这个回去再看看。别的先放着，今天没掉链子。」' },
      B: { title: 'B级 · 能用', line: '「及格是及格了。」老周把错题圈出来，「下次碰上，别光靠印象。」' },
      C: { title: 'C级 · 还得补', line: '小唐把错题本推过来：「先吃饭。吃完我陪你把这几道过一遍，明天再问老周。」' },
    }
    return <section className="trilogy-quiz" onClick={e => e.stopPropagation()} onPointerDownCapture={guard.pointerDown} onKeyDownCapture={guard.keyDown} onClickCapture={guard.click}>
      <ChapterQuizView chapter={chapter.id} overlay eyebrow={pet ? '市院核医学中心 · 晨会' : '县医院 · 跟班小考'}
        intro={pet ? '顾老师卷起袖子：「五道题。遇到拿不准的，就想想那天的图。」' : '小唐把门带上，老周抽出五道题。答完收工，饭盒还给你留着。'}
        questions={questions} index={quiz.index} picked={row.selected === undefined ? null : row.order.indexOf(row.selected)}
        score={score} finished={quiz.completed} grade={quiz.grade ?? 'C'} gradeInfo={gradeInfo}
        onPick={() => {}} onChoiceClick={(index, event) => { if (guard.accept(index)) act(s => answerTrilogyQuiz(s, chapter, row.order[index]), event.timeStamp) }}
        onNext={() => act(s => nextTrilogyQuiz(s, chapter), performance.now())} choiceDisabled={!ready || row.selected !== undefined}
        onDone={() => act(s => finishTrilogyQuiz(s, chapter), performance.now())} doneLabel={pet ? '收好答卷，去找宁宁 →' : '收好记录，回去看看 →'}
        reward={<p className="mt-4 text-slate-300">答对 {score} / 5。医术 +{pet ? 1 : score}，金币 +{score * 20}。</p>}
        resultNote={pet ? undefined : <p className="mt-2 text-slate-400 text-sm">成绩已经记下，回去把这三天收个尾。</p>} />
    </section>
  }
  return <section className="trilogy-quiz" onClick={e => e.stopPropagation()} onPointerDownCapture={guard.pointerDown} onKeyDownCapture={guard.keyDown} onClickCapture={guard.click}>
    <div className="trilogy-panel"><h2>{quiz.completed ? `${chapter.id === 'ch3' ? '晨会' : '考核'}结束 · ${quiz.grade}级` : `${chapter.id === 'ch3' ? '晨会' : '考核'} · ${quiz.index + 1} / 5`}</h2>
      {quiz.completed ? <><p>答对 {score} / 5。{chapter.id === 'ch3' ? '本次成绩已保存。' : '奖励与结果已保存，接下来还有尾声。'}</p><button className="trilogy-primary" data-trilogy-quiz-finish onClick={event => act(s => finishTrilogyQuiz(s, chapter), event.timeStamp)}>{chapter.id === 'ch3' ? '结束晨会 →' : '收好记录，回去看看 →'}</button></>
        : <><p className="text-lg my-4">{question.q}</p><div className="flex flex-col gap-2">{row.order.map((answer, i) => {
          // Persisted answer indices stay stable even when the displayed order is shuffled.
          const result = showAnswer ? answer === question.answer ? 'correct' : answer === row.selected ? 'incorrect' : 'other' : undefined
          return <DialogueChoice key={answer} data-dialogue-choice={String(i)} data-quiz-result={result} disabled={row.selected !== undefined}
            aria-label={showAnswer ? `${question.options[answer]}${answer === question.answer ? '，正确答案' : ''}${answer === row.selected ? '，你的选择' : ''}` : undefined}
            onClick={event => { if (guard.accept(i)) act(s => answerTrilogyQuiz(s, chapter, answer), event.timeStamp) }}>
            {result === 'correct' ? '✓ ' : result === 'incorrect' ? '✗ ' : ''}{question.options[answer]}
          </DialogueChoice>
        })}</div>
          {row.selected !== undefined && <div className="mt-4">
            {chapter.id === 'ch3' ? <div className="trilogy-quiz-feedback" role="status" aria-live="polite">
              <p className={row.selected === question.answer ? 'text-emerald-300' : 'text-amber-300'}>{row.selected === question.answer ? '✓ 答对了。' : '✗ 答错了。'}{question.explain}</p>
              <p className="text-emerald-200 mt-2">正确答案：{question.options[question.answer]}</p>
            </div> : <p className={row.selected === question.answer ? 'text-teal-200' : 'text-amber-200'}>{question.explain}</p>}
            <button data-trilogy-quiz-next className={chapter.id === 'ch3' ? 'trilogy-primary mt-3 w-full' : `${BTN} mt-3`} onClick={event => act(s => nextTrilogyQuiz(s, chapter), event.timeStamp)}>{quiz.index === 4 ? chapter.id === 'ch3' ? '查看成绩' : '收好成绩' : '下一题 →'}</button></div>}</>}
    </div>
  </section>
}

const itemName = (id: string, chapter?: TrilogyChapter) => (chapter?.id === 'ch3' ? chapter.shopItems?.find(item => item.id === id)?.name : undefined) ?? SHOP_ITEMS.find(item => item.id === id)?.name ?? ({
  c3_mei_probe_card: '梅姐的探头选择小卡', c3_aunt_cloth: '阿姨送的擦镜布', c3_lei_label_roll: chapter?.id === 'ch3' ? '小雷送的标签纸' : '小雷的线号标签', c3_missing_copy: '寻人启事副本',
  c4_gift_coaster: '许宁的分机杯垫', c5_zhou_note: '老周的交接便笺', c5_qian_seeds: '老钱的菜种', c5_pet_bookmark: '顾老师的进修书签',
  c3_pocket_towel: '随身小方巾', c3_cup_stickers: '水果杯贴', c4_sleep_mask: '午休眼罩', c4_postcard: '欢迎小卡片',
  c5_postcard: '市院银杏明信片', c5_seed_pot: '育苗小盆', c5_beef: '开罐酱牛肉', c5_fruit: '水果贴纸',
}[id] ?? id)
const CH3_ITEM_USES: Record<string, string> = {
  c3_pocket_towel: '开诊前有空时，可以用来收拾窗边的桌面。',
  c3_cup_stickers: '开诊前有空时，可以给休息室的杯子贴上名字。',
  c3_mei_probe_card: '梅姐写的探头选择小卡，留着查阅。',
  c3_aunt_cloth: '阿姨送的擦镜布，用来擦自己的眼镜。',
  c3_lei_label_roll: '小雷送来的标签纸，用来标注物品和开封日期。',
  c3_missing_copy: '许建平托你保管的复印件，用来核对他的查询请求。',
}
const CH5_ITEM_USES: Record<string, string> = {
  c5_zhou_note: '背面写着交班联系人。最后一句是「早餐别总吃泡面」。',
  c5_qian_seeds: '老钱给科里留了一包，另一包是给你的。',
  c5_pet_bookmark: '宁宁画了一圈探测器，正好夹在讲符合的那一页。',
}
const CH3_SHOP_DESCRIPTIONS: Record<string, string> = {
  coffee: '休息时提提神，行动力＋1。',
  milktea: '购买时人心＋2；闲聊时可以送给同事。',
  lottery: '本班最多买五张，输赢看运气。',
}
const CH4_SHOP_DESCRIPTIONS: Record<string, string> = {
  milktea: '请全科夜班同事喝一轮；闲聊时可以送给同事。',
  book: '前任主人的笔记密密麻麻，留作纪念。',
}
function TrilogyOverlay({ overlay, state, chapter, update, close, renderText }: Omit<Props, 'onExit'> & { overlay: Overlay; close: () => void }) {
  const p = trilogyProgress(state, chapter.id)!, gate = useRef({ until: 0 })
  const history = ownedTrilogyHistory(chapter, state)
  if (chapter.id === 'ch3' && overlay === 'book') return <Ch3Book chapter={chapter} shift={p.shift} renderText={renderText} onClose={close} />
  if (overlay === 'book') {
    const pet = chapter.id === 'ch5'
    const unlocked = trilogyBookUnlocked(chapter, p.shift)
    return <PaperBookOverlay
      id={pet ? 'ch5' : 'ch4'}
      title={pet ? '📖 《核医学笔记》' : '📖 《磁共振笔记》'}
      subtitle={`封面夹着市院跟班日程。按日程开放，现已解锁 ${unlocked} 页。`}
      pages={chapter.book}
      unlocked={unlocked}
      initialPage={Math.max(0, unlocked - 1)}
      lockedText={() => pet ? '🔒 后续四页：下一日程解锁' : '🔒 后续两页：下一日程解锁'}
      closeText="合上书，回科室"
      renderText={renderText}
      trilogy
      onPageChange={page => { if (!pet) update(s => trilogyReadBook(s, chapter, page)) }}
      onClose={close}
    />
  }
  const titles: Record<Overlay, string> = { shop: '小卖部', book: '值班室旧书', manual: '夜班手册', badges: '勋章墙', bag: '背包与用途', replay: '重玩本章' }
  return <div className="trilogy-modal" onClick={e => e.stopPropagation()}><section className="trilogy-modal-sheet">
    <header><h2>{titles[overlay]}</h2><button className={BTN} data-trilogy-close-overlay onClick={close}>关闭 ×</button></header>
    {overlay === 'shop' && <><p className="text-sm text-slate-300">金币 {state.gold} · {chapter.id !== 'ch4' ? '奶茶、零食可以送同事。咖啡在探索时补行动力，班后购买留到下一班。' : '消耗品在同事在场时送出。咖啡在探索时补行动力，班后购买留给下一班。'}</p>
      {trilogyShopItems(chapter, state).map(item => {
        const offer = chapter.id !== 'ch4' ? ch3PurchaseButton(state, p, item) : undefined
        const here = chapter.id === 'ch5' && p.phase === 'story' && chapter.steps[p.stepId]?.choices?.some(choice =>
          choice.cond?.item === item.id && condOk(state, { ...choice.cond, item: undefined }))
        return <div key={item.id} className="trilogy-shop-row"><img src={imageAsset(item.image!)} alt="" className="pixel" /><div><strong>{item.name}</strong>{here && <small className="ml-2 text-teal-300">现在可用</small>}<p>{chapter.id !== 'ch4' && CH3_SHOP_DESCRIPTIONS[item.id] ? CH3_SHOP_DESCRIPTIONS[item.id] : chapter.id === 'ch4' && CH4_SHOP_DESCRIPTIONS[item.id] ? CH4_SHOP_DESCRIPTIONS[item.id] : item.id === 'toolbox' ? '可用于固定非医疗设备的松动部件，剧情中有用途。' : item.id === 'dosimeter' ? '个人职业受照监测；并非测量患者检查剂量。' : item.desc}</p>{offer?.reason && <p className="text-amber-200">{offer.reason}</p>}</div>
          <button data-trilogy-buy={item.id} className={BTN} disabled={offer?.disabled ?? (state.gold < item.price || !['coffee', 'lottery'].includes(item.id) && state.items.includes(item.id)
            || item.id === 'lottery' && p.shop.lotteryCount >= 5 || ['quiz', 'epilogue', 'done'].includes(p.phase) && ['coffee', 'milktea', 'snack'].includes(item.id))}
            onClick={() => { if (acceptInput(gate.current, performance.now(), 500)) update(s => trilogyBuy(s, chapter, item.id)) }}>{offer?.label ?? (state.items.includes(item.id) ? '已持有' : `${item.price} 金币`)}</button></div>
      })}
      <small>刮刮乐本班 {p.shop.lotteryCount} / 5 张；刷新不会重置。</small></>}
    {overlay === 'manual' && <><p>已解锁 {Object.keys(chapter.cards).filter(id => state.cards?.includes(id)).length} / {Object.keys(chapter.cards).length} 张</p>
      {Object.entries(chapter.cards).filter(([id]) => state.cards?.includes(id)).map(([id, card]) => <article className="trilogy-book-page" key={id}><h3>{card.title}</h3>{card.image && (TRILOGY_DOCUMENTS[card.image] ? <TrilogyDocument id={card.image} /> : card.image === 'mri_real_motion_ghost_v1' ? <MriPulsationImage compact /> : <img src={imageAsset(card.image)} alt="" className="max-h-40 mx-auto pixel" />)}<p>{renderText(card.body)}</p></article>)}
      {history.cards.length > 0 && <section data-trilogy-legacy-collections="manual"><h3 className="mt-4 text-slate-400">历史收藏 · 已停颁</h3>{history.cards.map(([id, card]) => <article className="trilogy-book-page" key={id} data-collection-card={id}><h3>{card.title}</h3>{card.image && (TRILOGY_DOCUMENTS[card.image] ? <TrilogyDocument id={card.image} /> : card.image === 'mri_real_motion_ghost_v1' ? <MriPulsationImage compact /> : <img src={imageAsset(card.image)} alt="" className="max-h-40 mx-auto pixel" />)}<p>{renderText(card.body)}</p></article>)}</section>}
      <h3 className="mt-4 text-sky-200">证物与线索回看</h3>{TRILOGY_EVIDENCE[chapter.id].filter(row => state.flags[row.flag]).map(row => <details className="trilogy-book-page" key={row.flag}><summary>{row.title}</summary>{row.image && <TrilogyDocument id={row.image} />}<p>{row.body}</p></details>)}
      <details className="trilogy-book-page"><summary>大事记 · 本章已经走过的片段</summary><p>{p.visited.filter(id => chapter.steps[id].caseId).map(id => chapter.steps[id].caseId!).filter((value, i, rows) => rows.indexOf(value) === i).map(id => TRILOGY_CASE_NAMES[id] ?? id).join(' · ') || '病例记录随剧情解锁。'}</p></details></>}
    {overlay === 'badges' && <><div className="trilogy-badge-grid">{Object.entries(chapter.badges).map(([id, badge]) => {
      const earned = state.badges.includes(id)
      const clue = !earned && badge.hint
      return <section key={id} className={`trilogy-panel ${earned ? '' : clue ? 'opacity-80' : 'opacity-40'}`}>
        <span className="text-3xl">{clue ? '🔒' : badge.icon}</span>
        <h3>{clue ? '？？？' : badge.name}</h3><p>{clue || badge.desc}</p>
        <small>{earned ? '已获得' : '尚未获得'}</small>
      </section>
    })}</div>
      {history.badges.length > 0 && <section data-trilogy-legacy-collections="badges"><h3 className="my-3 text-slate-400">历史收藏 · 已停颁</h3><div className="trilogy-badge-grid">{history.badges.map(([id, badge]) => <section key={id} data-collection-badge={id} className="trilogy-panel"><span className="text-3xl">{badge.icon}</span><h3>{badge.name}</h3><p>{badge.desc}</p><small>已获得 · 历史勋章</small></section>)}</div></section>}</>}
    {overlay === 'bag' && <><p>{chapter.id !== 'ch4' ? '遇到同事时，可以在闲聊中递奶茶或分享零食。' : '礼物只在同事在场的闲聊选项中使用，不在班后统一赠送。'}</p>{state.items.map(id => {
      const petItem = chapter.id === 'ch5' ? chapter.shopItems?.find(item => item.id === id) : undefined
      const image = chapter.id !== 'ch4' ? petItem?.image ?? chapter.itemImages?.[id] ?? SHOP_ITEMS.find(item => item.id === id)?.image : undefined
      const expired = petItem?.lastShift !== undefined && (p.shift > petItem.lastShift || p.shift === petItem.lastShift && p.phase !== 'story')
      const note = expired ? '这趟没用上，先收好。' : chapter.id === 'ch5' ? petItem?.desc ?? CH5_ITEM_USES[id] : CH3_ITEM_USES[id]
      const content = <>🎒 {itemName(id, chapter)}<br /><small>{id === 'milktea' ? chapter.id === 'ch4' ? '递给在场同事，一起歇口气。' : '递给在场同事；购买时人心＋2，送出不重复加。' : id === 'snack' ? chapter.id === 'ch4' ? '拆开分享，和同事一起吃点。' : '拆开分享，人心＋1。' : id === 'dosimeter' ? '工作人员个人受照监测，不测患者剂量。' : id === 'toolbox' ? chapter.id === 'ch3' ? '工具箱已收好，这次轮转暂时用不上。' : '保留给非医疗设备小修或教学展示，不拆修扫描仪。' : chapter.id === 'ch4' ? '留存物品可在相应剧情中回响。' : note ?? '已收在背包中。'}</small></>
      return image ? <div className="trilogy-book-page flex items-center gap-3" key={id}><img src={imageAsset(image)} alt="" className="h-16 w-16 shrink-0 object-contain pixel" /><p className="min-w-0 flex-1">{content}</p></div>
        : <p className="trilogy-book-page" key={id}>{content}</p>
    })}</>}
    {overlay === 'replay' && <><p>只重开本章剧情、探索、考核和凭证，第一二章及其他章进度不动，累计属性和既得勋章保留。</p><button className="trilogy-primary" onClick={() => { const runId = `${chapter.id}-${Date.now()}`; update(s => restartTrilogy(s, chapter, runId)); close() }}>确认重玩本章</button></>}
  </section></div>
}

function TrilogyCertificate({ state, chapter, update }: Omit<Props, 'onExit' | 'renderText'>) {
  const certificate = trilogyProgress(state, chapter.id)?.certificate
  const [name, setName] = useState(state.playerName ?? ''), [sid, setSid] = useState(state.playerId ?? '')
  return certificate ? <section data-trilogy-certificate className="trilogy-certificate"><img src={imageAsset('stamp')} alt="通关盖章" className="pixel" /><h3>深夜影像科 · 第{chapter.id.slice(2)}章通关凭证</h3>
    <h2>{chapter.title}</h2><strong>{certificate.name}</strong><p>学号 {certificate.studentId}</p><p>全部日程、考核与尾声已完成 · {certificate.grade}级</p><p>盖章时 {certificate.gold}金币 · {certificate.badgeCount}枚本章勋章</p><code>{certificate.code}</code><small>截图提交；凭证保留盖章时的记录。</small></section>
    : <section className="trilogy-panel"><h3>📜 领取本章通关凭证</h3><form className="grid gap-2" onSubmit={e => { e.preventDefault(); update(s => issueTrilogyCertificate(s, chapter, name, sid)); void playSfx('stamp') }}>
      <label>姓名<input aria-label="姓名" value={name} maxLength={32} required onChange={e => setName(e.target.value)} /></label>
      <label>学号<input aria-label="学号" value={sid} maxLength={64} required onChange={e => setSid(e.target.value)} /></label>
      <button className="trilogy-primary" type="submit" disabled={!name.trim() || !sid.trim()}>盖章发证</button></form></section>
}

export function TrilogyVerify() {
  const [id, setId] = useState<'ch3' | 'ch4' | 'ch5'>('ch3')
  const [fields, setFields] = useState({ name: '', studentId: '', grade: 'S', gold: '', badgeCount: '', code: '' })
  const [result, setResult] = useState<string>('')
  return <section className="trilogy-panel"><h3>第三至五章 · 凭证校验</h3><select aria-label="选择章节" value={id} onChange={e => { setId(e.target.value as typeof id); setResult('') }}><option value="ch3">回声</option><option value="ch4">共振</option><option value="ch5">微光</option></select>
    <form className="grid gap-2 mt-3" onSubmit={e => { e.preventDefault(); const valid = /^\d+$/.test(fields.gold) && /^\d+$/.test(fields.badgeCount)
      && !!fields.name.trim() && !!fields.studentId.trim() && trilogyCredential(id, { ...fields, gold: Number(fields.gold), badgeCount: Number(fields.badgeCount) }) === fields.code.trim().toUpperCase(); setResult(valid ? '校验通过' : '校验失败，请核对凭证字段与章节。') }}>
      {(['name', 'studentId', 'gold', 'badgeCount', 'code'] as const).map(key => <input key={key} aria-label={key} placeholder={({ name: '姓名', studentId: '学号', gold: '金币', badgeCount: '勋章数', code: 'YSK3/4/5 通关码' })[key]} value={fields[key]} onChange={e => setFields({ ...fields, [key]: e.target.value })} />)}
      <select aria-label="评级" value={fields.grade} onChange={e => setFields({ ...fields, grade: e.target.value })}>{['S', 'A', 'B', 'C'].map(g => <option key={g}>{g}</option>)}</select><button className={BTN}>校验</button><p aria-live="polite">{result}</p></form></section>
}
