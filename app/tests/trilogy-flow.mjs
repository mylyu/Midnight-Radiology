// Run only against the main agent's completed build:
// TRILOGY_BUILD_READY=1 node --import tsx tests/trilogy-flow.mjs
// Uses isolated browser contexts and real input. No progression flags, game timers,
// rewards, React state or production guards are patched during a walk.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { TRILOGY } from '../src/game/trilogy-registry.ts'
import { TRILOGY_DOCUMENTS } from '../src/game/trilogy-documents.ts'
import { trilogyStep, trilogyCredential, trilogyBookUnlocked } from '../src/game/trilogy-session.ts'
import { condOk, freshState } from '../src/game/store.ts'
import { awaitChapterEntry } from './chapter-entry-driver.mjs'
import { resolveMediaIdentities, waitForImageAsset } from './media-identity-driver.mjs'

assert.equal(process.env.TRILOGY_BUILD_READY, '1', 'Wait for the main agent to confirm the completed build; this driver never builds it.')
const require = createRequire(import.meta.url)
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright')
const catalog = JSON.parse(readFileSync(new URL('../src/lib/image-assets.catalog.json', import.meta.url), 'utf8'))
const output = resolve(process.env.TRILOGY_OUTPUT || '../../trilogy-review-20261010')
const url = process.env.GAME_URL || 'http://127.0.0.1:8798/'
const storageKey = 'midnight-radiology-save-v1'
const chapters = (process.env.TRILOGY_CHAPTERS || 'ch3,ch4,ch5').split(',').map(id => TRILOGY[id])
assert(chapters.every(Boolean), 'Unknown chapter filter')
const variants = (process.env.TRILOGY_ROUTES || 'desktop,mobile').split(',')
assert(variants.every(name => ['desktop', 'mobile'].includes(name)), 'Unknown route filter')
const maxParallel = Math.min(3, Math.max(1, Number(process.env.TRILOGY_PARALLEL || 2)))
const browser = await chromium.launch({ headless: true,
  ...(process.env.EDGE_TEST === '1' ? { channel: 'msedge' } : process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}) })
mkdirSync(output, { recursive: true })
const results = [], jobs = chapters.flatMap(chapter => variants.map(variant => ({ chapter, variant })))

function fixture(history) {
  return { gender: history ? 'f' : 'm', night: history ? 5 : 1, gold: 3000, skill: 4, heart: 3, wealth: 2,
    durability: 81, badges: [], stamps: history ? [1, 2, 3, 4, 5] : [],
    flags: history ? { n4_kind: true, n4_wrong: true, mystery_told: true, data_audit: true,
      c3_xu_identity: true, c3_missing_notice: true, c3_cousin_followup_stable: true,
      c4_father_transfer: true, c4_receipt_conflict: true } : {},
    lastCheckin: '', streak: 0, finished: history, seed: history ? 20261010 : 19981103,
    items: ['snack', 'milktea'], ap: 3, buyCount: 0, cards: [], events: [],
    playerName: history ? '既有姓名' : undefined, playerId: history ? 'OLD-ID' : undefined,
    dlc: { ch2: { done: history }, dr: { done: history }, dsa: { done: history }, ldct: { done: true, marker: 'preserve-other-save' } } }
}

async function walk({ chapter, variant }) {
  const mobile = variant === 'mobile', all = !mobile, label = `${chapter.id}-${variant}`
  const hasTools = Object.values(chapter.steps).some(step => step.tool)
  const resumePath = process.env.TRILOGY_RESUME_DIR && resolve(process.env.TRILOGY_RESUME_DIR, `${label}-flow.json`)
  const prior = resumePath ? JSON.parse(readFileSync(resumePath, 'utf8')) : undefined
  if (prior) assert(prior.status === 'failed' && prior.chapter === chapter.id && prior.variant === variant && prior.lastState?.dlc?.[chapter.id]?.chapter,
    'Resume only an actual failed isolated-browser log; never invent prior walk evidence')
  const log = { kind: 'real-browser-full-walk', chapter: chapter.id, variant, viewport: mobile ? '390x844-touch' : '1280x900',
    started: new Date().toISOString(), nodes: [], screenshots: [], errors: [], settlements: [], tools: [], scans: [], gifts: [], quizzes: [] }
  if (prior) {
    for (const field of ['nodes', 'screenshots', 'settlements', 'tools', 'scans', 'gifts', 'quizzes']) log[field] = [...prior[field]]
    if (prior.lastState.dlc[chapter.id].chapter.phase === 'settle') {
      const activeShift = prior.lastState.dlc[chapter.id].chapter.shift
      log.settlements = log.settlements.filter(shift => shift !== activeShift) // Incomplete settlement is rechecked, not counted twice.
    }
    log.resumedFrom = { path: resumePath, node: prior.lastState.dlc[chapter.id].chapter.stepId, originalFailure: prior.error }
  }
  const context = await browser.newContext({ viewport: mobile ? { width: 390, height: 844 } : { width: 1280, height: 900 },
    isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1 })
  const initial = prior?.lastState ?? (chapter.id === 'ch5' ? freshState('m') : fixture(all))
  const untouched = JSON.parse(JSON.stringify(initial.dlc ?? {}))
  delete untouched[chapter.id]
  await context.addInitScript(({ initial, key, chapterId }) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(initial))
    // The separate admission test covers the real access-code form. A full
    // chapter walk starts after that local gate, without bypassing game state.
    if (chapterId === 'ch4' || chapterId === 'ch5') localStorage.setItem(`mr-${chapterId}-unlock`, '1')
  }, { initial, key: storageKey, chapterId: chapter.id })
  const page = await context.newPage()
  page.setDefaultTimeout(12000)
  page.on('pageerror', error => log.errors.push({ kind: 'pageerror', message: error.message }))
  page.on('response', response => { if (response.status() >= 400) log.errors.push({ kind: 'http', status: response.status(), url: response.url() }) })
  page.on('requestfailed', request => { if (!request.failure()?.errorText?.includes('ERR_ABORTED')) log.errors.push({ kind: 'requestfailed', url: request.url(), failure: request.failure() }) })
  const cdp = mobile ? await context.newCDPSession(page) : undefined
  let lastInput = 0, checkedGuard = log.nodes.some(n => n.kind === 'choice-guard-rejected-three-real-taps'),
    refreshedTool = log.nodes.some(n => n.kind === 'reload' && n.phase === 'story' && prior?.lastState.dlc[chapter.id].chapter.tools[n.at]), count = 0
  const captured = new Set(), seenImages = new Set(), seenPortraits = new Set()
  const read = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)), storageKey)
  const progress = s => s.dlc[chapter.id].chapter
  const quiet = async (ms = 335) => { const remaining = ms - (Date.now() - lastInput); if (remaining > 0) await page.waitForTimeout(remaining) }
  async function click(locator, { wait = true } = {}) {
    if (wait) await quiet()
    if (mobile) await locator.tap(); else await locator.click()
    lastInput = Date.now()
  }
  async function screen(name) {
    const path = resolve(output, `${label}-${name}.png`)
    await page.screenshot({ path, fullPage: false })
    log.screenshots.push(path)
  }
  async function entry() {
    await page.locator('[data-chapter-loader], [data-trilogy]').first().waitFor({ timeout: 120000 })
    if (await page.locator('[data-chapter-loader]').count()) await awaitChapterEntry(page)
    await page.locator(`[data-trilogy="${chapter.id}"]`).waitFor({ timeout: 20000 })
    if (mobile && !await page.evaluate(() => sessionStorage.getItem('mr-rotate-dismissed'))) {
      const portraitChoice = page.getByRole('button', { name: '不了，竖屏也能玩', exact: true })
      await portraitChoice.waitFor({ timeout: 4000 })
      await click(portraitChoice)
      await portraitChoice.waitFor({ state: 'detached' })
    }
    lastInput = Date.now()
  }
  async function refreshUnchanged(kind) {
    const before = await read()
    await page.reload(); await entry()
    const after = await read()
    assert.deepEqual(after, before, `${label} ${kind}: refresh must preserve cursor, rewards, parameters and order exactly`)
    log.nodes.push({ kind: 'reload', at: progress(after).stepId, phase: progress(after).phase })
  }
  async function transition(before) {
    await page.waitForFunction(({ key, id, before }) => {
      const p = JSON.parse(localStorage.getItem(key)).dlc[id].chapter
      return p.stepId !== before.stepId || p.phase !== before.phase || p.shift !== before.shift
        || JSON.stringify(p.giftReply) !== JSON.stringify(before.giftReply)
    }, { key: storageKey, id: chapter.id, before }, { timeout: 5000 })
  }
  async function fit(locator, description, hitTest = false) {
    const metrics = await locator.evaluate((element, hitTest) => {
      const r = element.getBoundingClientRect(), hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)
      return { x: r.x, y: r.y, width: r.width, height: r.height, viewportWidth: innerWidth, viewportHeight: innerHeight,
        hit: !hitTest || !!hit && (element === hit || element.contains(hit)) }
    }, hitTest)
    assert(metrics.width > 0 && metrics.height > 0, `${description}: positive display area`)
    assert(metrics.x >= -2 && metrics.y >= -2 && metrics.x + metrics.width <= metrics.viewportWidth + 2
      && metrics.y + metrics.height <= metrics.viewportHeight + 2, `${description}: inside viewport ${JSON.stringify(metrics)}`)
    assert(metrics.hit, `${description}: central activation point is not occluded`)
  }
  async function imageVisible(id) {
    assert(catalog[id], `Actual asset is registered: ${id}`)
    await waitForImageAsset(page, `assets/${catalog[id]}`)
  }
  async function sceneVisuals(s, step) {
    const p = progress(s)
    await page.locator(`[data-trilogy-node="${p.stepId}"][data-trilogy-phase="${p.phase}"]`).waitFor()
    const bg = (chapter.id === 'ch5' ? step.bg : undefined) ?? p.viewBg ?? chapter.shifts[p.shift].background
    await page.locator(`[data-scene-background="${bg}"]`).waitFor()
    await imageVisible(bg)
    const person = p.giftReply?.person ?? step.speaker ?? 'sys'
    const sprite = step.closeup ? undefined : p.giftReply ? chapter.characters[person]?.sprite : step.phone || step.radio ? undefined
      : step.sprite ?? (person !== 'me' && person !== 'sys' ? chapter.characters[person]?.sprite : undefined)
    assert.equal(await page.locator('.trilogy-root .sprite-l').count(), sprite ? 1 : 0, `${p.stepId}: current-node portrait, never sticky previous actor`)
    if (sprite) {
      await imageVisible(sprite === 'me' ? `char_${s.gender}` : sprite)
      const patient = /(^pat_|patient|pat_luo|pat_mystery)/.test(sprite)
      if (patient && !seenPortraits.has(sprite)) { seenPortraits.add(sprite); await screen(`patient-${sprite}`) }
    }
    if (chapter.id === 'ch5') {
      const second = !step.closeup && step.sprite2
      assert.equal(await page.locator('.trilogy-root .sprite-r').count(), second ? 1 : 0, `${p.stepId}: second actor`)
      if (second) await imageVisible(second)
      if (step.phone) {
        await page.locator('.trilogy-communication img[alt="来电头像"]').waitFor()
        assert.equal(await page.locator('.trilogy-root .sprite-l').count(), 0, 'Remote speaker has only a contact avatar')
      }
    }
    if (step.image && !step.tool && !step.scan) {
      if (step.closeup) {
        const cinematic = page.locator(`[data-ldct-cinematic="${p.stepId}"]`)
        await cinematic.waitFor()
        assert.equal(await page.locator('.trilogy-root .sprite-l, .trilogy-root .sprite-r').count(), 0, `${p.stepId}: closeup carries the scene without duplicate portraits`)
        await imageVisible(step.image)
        await fit(cinematic.locator('.ldct-cinematic__frame'), `${p.stepId}: closeup frame`)
      } else if (step.propIndex !== undefined) {
        // The item sheet uses an SVG image, so the ordinary HTML img probe cannot see it.
        const tile = page.locator(`[data-story-image-id="${step.image}"] svg[role="img"]`)
        await fit(tile, `${p.stepId}: item closeup`)
        const data = await tile.locator('image').evaluate(async image => {
          const source = image.href.baseVal, decoded = new Image()
          decoded.src = source
          await decoded.decode()
          return { source, index: 0 - image.x.baseVal.value - image.width.baseVal.value * image.y.baseVal.value }
        })
        const [asset] = await resolveMediaIdentities(page, [data.source])
        assert(asset.paths.includes(`assets/${catalog[step.image]}`), 'Displayed sheet matches its preloaded bytes')
        assert.equal(data.index, step.propIndex, 'Correct row and column for this item')
      } else if (TRILOGY_DOCUMENTS[step.image]) await page.locator(`[data-story-image-id="${step.image}"] .trilogy-document`).waitFor()
      else {
        await imageVisible(step.image)
        await fit(page.locator(`[data-story-image-id="${step.image}"] img`), `${p.stepId}: story image`)
      }
      const imageKey = step.propIndex === undefined ? step.image : `${step.image}-${step.propIndex}`
      if (!seenImages.has(imageKey)) { seenImages.add(imageKey); await screen(`image-${imageKey}`) }
    }
    if (step.phone) await imageVisible(step.phone)
  }
  async function acquisition(s, step) {
    const p = progress(s), scan = page.locator(`[data-trilogy-scan="${p.stepId}"]`), duration = step.scan.durationMs ?? 3000
    await scan.waitFor()
    assert.equal(await scan.getAttribute('data-scan-kind'), step.scan.kind)
    if (chapter.id === 'ch5') {
      assert.equal(await scan.locator('.ch2-scan-controls').count(), 0, 'Nuclear acquisitions have no machine loop')
      await fit(scan.locator(`[data-nuclear-monitor="${step.scan.kind}"] svg`), 'Nuclear detector monitor')
      assert.equal(await scan.locator('.trilogy-scan-data-grid,.trilogy-scan-sweep').count(), 0, 'No MRI grid during nuclear acquisition')
      if (step.scan.kind === 'spect') {
        await imageVisible(step.scan.positioningImage)
        await fit(scan.getByRole('img', { name: '方姨足跟位于双探头之间' }), 'SPECT positioning')
        assert.equal(await scan.locator('[data-scan-bed-travel]').count(), 0, 'No PET couch overlay in the single-photon room')
      } else await scan.locator('[data-scan-bed-travel]').waitFor()
    }
    await fit(scan.locator('.ch2-scan-panel'), `${p.stepId}: acquisition panel`)
    const pending = progress(await read())
    assert.equal(pending.stepId, p.stepId, 'Acquisition remains on its node while running')
    assert(Number.isFinite(pending.scans?.[p.stepId]?.startedAt), 'Acquisition has a real saved wall-clock receipt')
    assert.equal(await page.locator('.trilogy-story-image, .ldct-cinematic, [data-trilogy-lab]').count(), 0, 'Clinical result and tools are hidden during acquisition')
    const progressbar = scan.getByRole('progressbar', { name: '图像采集进度', exact: true })
    await progressbar.waitFor()
    assert(Number(await progressbar.getAttribute('aria-valuenow')) < 100, 'Saw the actual acquisition before completion')
    if (!captured.has(`scan:${step.scan.kind}`)) { await screen(`scan-${step.scan.kind}`); captured.add(`scan:${step.scan.kind}`) }
    // The interrupted scan requires the actual call-response button, never a timer skip.
    if (step.scan.distress) {
      await page.locator('[data-scan-distress-ready="true"]').waitFor({ timeout: duration + 5000 })
      await screen('scan-patient-call')
      await click(scan.getByRole('button', { name: '接出患者，继续', exact: true }))
    }
    // Observe the production timer. Never alter wall clocks, receipts or cursor.
    await scan.waitFor({ state: 'detached', timeout: duration + 5000 })
    await transition(p)
    const after = progress(await read()), receipt = after.scans[p.stepId]
    assert.equal(receipt.completed, !step.scan.distress)
    if (step.scan.distress) assert.equal(receipt.interrupted, true)
    assert(Date.now() - receipt.startedAt >= (step.scan.distress ? step.scan.distress.atMs + step.scan.distress.stopAfterMs : duration), 'Full real acquisition duration elapsed')
    assert.equal(after.stepId, step.next, 'Finished acquisition reveals its configured result')
    log.scans.push({ node: p.stepId, kind: step.scan.kind, duration, next: after.stepId })
  }
  async function reveal(s, step) {
    const text = (progress(s).giftReply?.text ?? step.text ?? '').replaceAll('**', '')
    const para = page.locator('.dialog-box > p')
    await para.waitFor()
    await quiet()
    // Short lines can finish naturally while a locator waits for a stable hit
    // target. Clicking then would correctly advance the story, not reveal it.
    // Only fast-forward when enough characters remain for an unambiguous click.
    if (text.length - (await para.textContent()).length > 15) await click(para, { wait: false })
    await page.waitForFunction(text => document.querySelector('.dialog-box > p')?.textContent === text, text)
    await quiet()
    assert.equal(await para.textContent(), text, `${progress(s).stepId}: revealed text must not shrink on the next typewriter tick`)
    // The panel is intentionally scrollable on portrait screens. Its viewport,
    // not its taller content box, must fit; each activated control is checked below.
    await fit(page.locator('.dialog-wrap'), `${progress(s).stepId}: dialogue viewport`)
    await fit(para, `${progress(s).stepId}: visible dialogue text`)
  }
  async function swipe(s) {
    const p = progress(s), overlay = page.locator('[data-ch2-checkin]')
    await overlay.waitFor()
    if (chapter.id === 'ch5') assert.equal(await overlay.locator('.ch2-checkin-model').textContent(), 'PET · 05')
    const thumb = await overlay.locator('[data-ch2-checkin-thumb]').boundingBox()
    const path = await overlay.locator('.ch2-checkin-path').boundingBox()
    assert(thumb && path)
    await fit(overlay.locator('[data-ch2-checkin-thumb]'), 'Real check-in thumb', true)
    const y = thumb.y + thumb.height / 2, start = thumb.x + thumb.width / 2, end = path.x + path.width - thumb.width / 2
    if (mobile) {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: start, y }] })
      for (let i = 1; i <= 12; i++) {
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: start + (end - start) * i / 12, y }] })
        await page.waitForTimeout(15)
      }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    } else {
      await page.mouse.move(start, y); await page.mouse.down()
      await page.mouse.move(end, y, { steps: 12 }); await page.mouse.up()
    }
    lastInput = Date.now()
    await overlay.waitFor({ state: 'detached' })
    const after = await read()
    assert.equal(after.gold, s.gold + 50)
    assert.equal(progress(after).stepId, p.stepId, 'Swipe only checks in; it must not advance the dialogue')
    assert.equal(progress(after).applied.filter(key => key === `checkin:${p.shift}`).length, 1)
    log.nodes.push({ kind: 'checkin', shift: p.shift, gesture: mobile ? 'touch-swipe' : 'pointer-drag' })
  }
  async function tool(s, step) {
    const p = progress(s), task = step.tool.task, lab = page.locator('[data-trilogy-lab]')
    await lab.waitFor()
    const done = lab.locator('[data-trilogy-tool-done]')
    const pet = chapter.id === 'ch5'
    if (pet) {
      await lab.locator(`[data-pet-tool="${task}"]`).waitFor()
      if (!p.tools[p.stepId]) assert(await done.isDisabled(), `${p.stepId}: compare before continuing`)
      assert(await lab.getByRole('button', { name: '请顾老师演示' }).isVisible())
      if (!p.tools[p.stepId]) assert.equal(await lab.locator('.pet-pointer, [data-pet-pointer]').count(), 1)
      assert.equal(p.phase, 'story', 'The epilogue does not repeat the lab')
    }
    await fit(done, `${p.stepId}: tool continuation`, !pet)
    const diagrams = lab.locator('.trilogy-course-view canvas, .trilogy-course-view svg, .trilogy-mri-visuals canvas, .trilogy-mri-visuals svg, [data-ultrasound-phantom]')
    const beforeImage = async () => await diagrams.count()
      ? diagrams.evaluateAll((elements, includeLabels) => elements.map(element => element.tagName.toLowerCase() === 'canvas' ? element.toDataURL()
        : [...element.querySelectorAll('path,rect,circle,line,g,use')].map(shape => `${shape.tagName}:${[...shape.attributes].map(a => `${a.name}=${a.value}`).join(';')}`).join('|')
          + (includeLabels ? [...element.querySelectorAll('text')].map(t => t.textContent).join('|') : '')).join('\n'), task === 'coincidence')
      : lab.locator('img[alt="当前图像"]').count().then(async count => count ? lab.locator('img[alt="当前图像"]').getAttribute('src') : '')
    if (await diagrams.count()) {
      for (let i = 0; i < await diagrams.count(); i++) await fit(diagrams.nth(i), `${p.stepId}: numerical diagram ${i}`)
    } else if (step.tool.kind === 'ultrasound') assert.fail(`${p.stepId}: ultrasound tool needs a visible numerical canvas or SVG`)
    const firstImage = await beforeImage()
    if (task === 'sequence') {
      assert(step.tool.images && Object.keys(step.tool.images).length >= 2, `${p.stepId}: displayed sequence tabs require distinct image mappings`)
      const pairs = Object.entries(step.tool.images)
      for (const [name, image] of pairs) { await click(lab.getByRole('button', { name, exact: true })); await imageVisible(image) }
      assert.notEqual(await beforeImage(), firstImage, `${p.stepId}: sequence selection changes displayed source`)
      assert.equal(await lab.locator('input[type="range"]').count(), 0, 'No meaningless sequence slider')
    } else if (task === 'artifact') {
      await click(lab.getByRole('button', { name: '看受运动影响的那段', exact: true }))
      await lab.locator('img[alt="运动重影示意"]').waitFor()
      await click(lab.getByRole('button', { name: '沟通后必要补采', exact: true }))
      await lab.locator('img[alt="运动重影示意"]').waitFor({ state: 'detached' })
    } else if (task === 'decay') {
      const time = lab.getByRole('slider', { name: '等待时间' })
      await fit(time, 'Decay slider', true)
      await time.press('Home')
      await lab.getByRole('img', { name: '氟-18相对活度 100%' }).waitFor()
      const fullActivity = await beforeImage()
      await click(lab.getByRole('button', { name: '110 分钟', exact: true }))
      await lab.getByRole('img', { name: '氟-18相对活度 50%' }).waitFor()
      assert(await done.isEnabled(), 'Seeing one half-life is enough')
      await time.press('End')
      await lab.getByRole('img', { name: '氟-18相对活度 25%' }).waitFor()
      assert.notEqual(await beforeImage(), fullActivity, 'The decay curve extends as time passes')
    } else if (task === 'coincidence') {
      await click(lab.getByRole('button', { name: '散射符合', exact: true }))
      const timeWindow = lab.getByRole('slider', { name: '符合时间窗' })
      await timeWindow.press('Home')
      const caseBefore = await beforeImage()
      await click(lab.getByRole('button', { name: '记录探测器 A', exact: true }))
      if (!p.tools[p.stepId]) assert(await done.isDisabled(), 'One detection cannot establish a pair')
      await click(lab.getByRole('button', { name: '记录探测器 B', exact: true }))
      await lab.locator('[data-pet-pair-status="rejected"]').waitFor()
      assert.equal(await lab.locator('[data-pet-lor]').count(), 0, 'Outside the gate there is no recorded response line')
      await timeWindow.press('End')
      await lab.locator('[data-pet-pair-status="accepted"]').waitFor()
      assert.equal(await lab.locator('[data-pet-lor]').count(), 1, 'Widening the window also accepts a scattered event')
      assert.notEqual(await beforeImage(), caseBefore, 'Figure shows recorded ring endpoints and LOR')
      await click(lab.getByRole('button', { name: '真符合', exact: true }))
      await click(lab.getByRole('button', { name: '随机符合', exact: true }))
      assert(await done.isEnabled(), 'An accepted pair is enough')
      await timeWindow.press('Home')
      await lab.locator('[data-pet-pair-status="rejected"]').waitFor()
    } else if (task === 'fusion') {
      await click(lab.getByRole('button', { name: 'CT', exact: true }))
      await lab.locator('img[alt="同一层CT"]').waitFor()
      await imageVisible(step.tool.reference)
      await click(lab.getByRole('button', { name: 'PET', exact: true }))
      await lab.locator('img[alt="同一层PET"]').waitFor()
      await imageVisible(step.tool.image)
      await click(lab.getByRole('button', { name: '融合', exact: true }))
      const move = lab.getByRole('slider', { name: '移动摄取叠层' })
      await fit(move, 'Fusion layer slider', true)
      await move.press('End')
      const layer = lab.locator('img[alt="PET摄取层"]')
      await layer.waitFor()
      assert.match(await layer.getAttribute('style'), /translate\(6%,/)
      assert(await done.isEnabled(), 'Registration can be restored voluntarily')
      await click(lab.getByRole('button', { name: '恢复原位', exact: true }))
      await layer.waitFor({ state: 'detached' })
      await imageVisible(step.tool.images['融合'])
      assert.equal(await move.inputValue(), '50')
    } else if (task === 'collimator') {
      const length = lab.getByRole('slider', { name: '准直孔长度' })
      await fit(length, 'Collimator length', true)
      await length.press('Home')
      const open = await beforeImage()
      const rect = await length.boundingBox()
      const x = rect.x + rect.width * .38, y = rect.y + rect.height / 2
      if (mobile) await page.touchscreen.tap(x, y)
      else await page.mouse.click(x, y)
      await lab.getByText(/峰分开了/).waitFor()
      assert.notEqual(await beforeImage(), open, 'Longer holes change accepted rays and detector profile')
      assert(await done.isEnabled(), 'The detector pulse is optional')
      const pulse = lab.getByRole('button', { name: '看光子怎样变成电脉冲' })
      if (await pulse.getAttribute('aria-pressed') !== 'true') await click(pulse)
      await lab.locator('.pet-chain-signal').waitFor()
    } else if (task === 'spect') {
      const select = views => click(lab.getByRole('button', { name: `${views} 个方向`, exact: true }))
      await select(1)
      const single = await beforeImage()
      await select(4)
      await select(16)
      await lab.getByRole('img', { name: '16个方向重建' }).waitFor()
      await lab.locator('canvas[height="16"]').waitFor()
      assert.notEqual(await beforeImage(), single, 'Side projection and reconstruction replace the single strip')
      assert(await done.isEnabled(), 'The 64-angle view is optional')
      await select(64)
      await lab.getByRole('img', { name: '64个方向重建' }).waitFor()
    } else if (task === 'counting') {
      const frame = index => lab.locator('canvas').nth(index).evaluate(canvas => canvas.toDataURL())
      await click(lab.getByRole('button', { name: '回看第一段', exact: true }))
      await click(lab.getByRole('button', { name: '再收一段计数', exact: true }))
      await click(lab.getByRole('button', { name: '固定这段作对照', exact: true }))
      await lab.getByRole('img', { name: '对照 · 第 2 段' }).waitFor()
      const reference = await frame(0)
      if (!p.tools[p.stepId]) assert(await done.isDisabled(), 'Two identical pinned views are not enough')
      await click(lab.getByRole('button', { name: '连收到第 20 段', exact: true }))
      await lab.getByRole('img', { name: '累计 20 段重建' }).waitFor()
      assert.equal(await frame(0), reference, 'Pinned reconstruction stays fixed')
      assert.notEqual(await frame(1), reference, 'Accumulated events change the live reconstruction')
    } else {
      if (task === 'probe') {
        for (const name of ['线阵', '相控阵', '线阵']) await click(lab.getByRole('button', { name, exact: true }))
      }
      // The second echo control is intentionally optional on the compact tool.
      if (task === 'echo') await click(lab.locator('summary').filter({ hasText: '再看看回波强弱' }))
      const ranges = lab.locator('input[type="range"]')
      for (let i = 0; i < await ranges.count(); i++) {
        const range = ranges.nth(i)
        await fit(range, `${p.stepId}: parameter ${i}`, true)
        await range.focus(); await range.press('End'); lastInput = Date.now()
        const endImage = await beforeImage()
        // Opposite RF offsets have symmetric longitudinal/transverse magnitudes.
        // Compare off-resonance against resonance, not +600 against -600 Hz.
        if (task === 'mri-relax' && step.tool.variant === 'signal' && i === 1) {
          for (let k = 0; k < 50; k++) await range.press('ArrowLeft')
        } else await range.press('Home')
        lastInput = Date.now()
        if (await diagrams.count()) assert.notEqual(await beforeImage(), endImage, `${task}: actual parameter changes rendered pixels or geometry`)
        const box = await range.boundingBox()
        const fraction = .55
        await quiet()
        if (mobile) await page.touchscreen.tap(box.x + box.width * fraction, box.y + box.height / 2)
        else await page.mouse.click(box.x + box.width * fraction, box.y + box.height / 2)
        lastInput = Date.now()
      }
      if (task === 'echo') await click(lab.getByRole('button', { name: '发出脉冲，扫过四条线', exact: true }))
      const courseButtons = lab.locator('.trilogy-course-buttons button, .trilogy-mri-presets button, .trilogy-mri-patterns button')
      if (await courseButtons.count()) {
        const beforeButtons = await beforeImage()
        for (let i = 0; i < await courseButtons.count(); i++) { await fit(courseButtons.nth(i), `${p.stepId}: numerical option ${i}`, true); await click(courseButtons.nth(i)) }
        assert.notEqual(await beforeImage(), beforeButtons, `${task}: actual numerical option changes the diagram`)
      }
    }
    if (!captured.has(`tool:${task}`)) { await screen(`tool-${task}`); captured.add(`tool:${task}`) }
    if (!refreshedTool) { await refreshUnchanged('tool-parameters'); refreshedTool = true }
    const beforeDone = progress(await read())
    if (pet) {
      assert.equal(await lab.locator('[data-pet-next="done"]').count(), 1)
      assert(await done.isEnabled())
      await fit(done, `${p.stepId}: enabled tool continuation`, true)
    }
    // Exercise the visible primary completion control on every viewport.
    await click(done)
    await transition(beforeDone)
    const saved = progress(await read()).tools[p.stepId]
    assert.equal(saved.completed, true)
    log.tools.push({ node: p.stepId, task, saved })
  }
  async function storyChoice(s, step) {
    const p = progress(s), choices = (step.choices ?? []).filter(c => !c.next.startsWith('@') && condOk(s, c.cond))
    if (chapter.id === 'ch5' && p.stepId === 'c5_jun_q') {
      const photo = page.locator('[data-inspectable] > img')
      const picture = await photo.boundingBox(), box = await page.locator('.dialog-box').boundingBox()
      assert(picture.y + picture.height <= box.y, 'The dialogue leaves the full comparison visible')
      const expand = page.locator('.figure-enlarge')
      await fit(expand, 'Enlarge the bone scan and FDG PET pair', true)
      await click(expand)
      const viewer = page.locator('dialog.figure-viewer[open]')
      assert.equal(await viewer.locator('img').getAttribute('src'), await photo.getAttribute('src'))
      await click(viewer.getByRole('button', { name: '放大', exact: true }))
      assert.equal(await viewer.locator('output').textContent(), '2×')
      await click(viewer.getByRole('button', { name: '关闭' }))
      await viewer.waitFor({ state: 'detached' })
      assert.deepEqual(progress(await read()), p, 'Inspecting the image cannot answer or advance')
    }
    const giftButtons = page.locator('.choice-in button').filter({ hasText: /把奶茶递过去|拆开零食一起吃/ })
    if (all && await giftButtons.count()) {
      await page.waitForFunction(() => [...document.querySelectorAll('.choice-in button')].some(b => /把奶茶递过去|拆开零食一起吃/.test(b.textContent) && b.getAttribute('aria-disabled') === 'false'))
      await click(giftButtons.first())
      await transition(p)
      const after = await read(), reply = progress(after).giftReply
      assert(reply, 'Gift produces its saved in-person reply')
      assert.equal(after.items.length, s.items.length - 1)
      log.gifts.push({ node: p.stepId, person: reply.person, shift: p.shift })
      return
    }
    let choice
    if (choices.length) {
      choice = chapter.id === 'ch5' && (/hub$/.test(p.stepId) || p.stepId === 'c5_epi_pause') ? choices.at(-1)
        : /hub$/.test(p.stepId)
        ? all ? choices.find(c => c.cond?.ap || c.cond?.notFlag || c.cond?.notFlag2) ?? choices.at(-1) : choices.at(-1)
        : all ? choices.find(c => c.tag === 'good') ?? choices[0] : choices.at(-1)
    }
    const button = choice ? page.locator('.choice-in').getByRole('button', { name: choice.text.replaceAll('**', ''), exact: true })
      : page.locator('.choice-in').getByRole('button', { name: chapter.id === 'ch5' ? '💬 继续交谈 →' : chapter.id === 'ch3' ? '继续交谈 →' : '接着聊 →', exact: true })
    await button.waitFor()
    await button.scrollIntoViewIfNeeded()
    await fit(button, `${p.stepId}: chosen answer`, true)
    if (!checkedGuard && choice) {
      // Slow media inspection may have let the original presentation finish.
      // Reload that saved node, rather than falsely calling a ready click early.
      if (await button.getAttribute('aria-disabled') === 'false') {
        await refreshUnchanged('fresh-choice-presentation')
        await reveal(await read(), step)
      }
      assert.equal(await button.getAttribute('aria-disabled'), 'true', 'Negative guard probe starts before presentation is ready')
      const box = await button.boundingBox()
      for (let i = 0; i < 3; i++) {
        // Real coordinate input intentionally reaches the not-yet-ready UI.
        // It bypasses Playwright's disabled wait, NOT the game's gesture guard.
        if (mobile) await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2)
        else await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
        lastInput = Date.now(); await page.waitForTimeout(80)
      }
      assert.equal(progress(await read()).stepId, p.stepId, 'Rapid taps before 900ms cannot choose')
      checkedGuard = true
      log.nodes.push({ kind: 'choice-guard-rejected-three-real-taps', at: p.stepId })
    }
    await page.waitForFunction(element => element.getAttribute('aria-disabled') === 'false', await button.elementHandle())
    await click(button)
    await transition(p)
    if (choice) assert.equal(progress(await read()).stepId, choice.next)
  }

  try {
    await page.goto(`${url.replace(/#.*$/, '')}#/${chapter.id}`)
    await entry()
    while (count++ < 1100) {
      const s = await read(), p = progress(s), step = trilogyStep(s, chapter)
      if (log.errors.length) throw new Error(JSON.stringify(log.errors))
      if (p.done) break
      await page.locator(`[data-trilogy-node="${p.stepId}"][data-trilogy-phase="${p.phase}"]`).waitFor()
      // Chapter 5's retirement prologue precedes arrival at the placement.
      // Drag only a check-in widget actually presented by the production UI.
      if (p.phase === 'story' && await page.locator('[data-ch2-checkin]').count()) { await swipe(s); continue }
      if (p.phase === 'settle') {
        await page.locator('.trilogy-settlement').waitFor()
        if (chapter.id === 'ch5') {
          await page.getByLabel('第五章班后经营', { exact: true }).waitFor()
          await fit(page.locator('[data-trilogy-next-shift]'), 'Fixed shift action', true)
        }
        assert(!log.settlements.includes(p.shift), 'Each shift enters settlement once in this walk')
        log.settlements.push(p.shift)
        if (p.shift === 0 || p.shift === 4) {
          await screen(`settlement-${p.shift + 1}`)
          await click(page.locator('.trilogy-bottom-menu').getByRole('button', { name: '📚 旧书', exact: true }))
          const book = page.locator(`[data-paper-book="${chapter.id}"]`)
          await book.waitFor()
          const unlocked = trilogyBookUnlocked(chapter, p.shift)
          const expectedPage = chapter.id === 'ch3' ? Math.max(1, unlocked - 3) : unlocked
          assert.equal(await book.getAttribute('data-paper-unlocked'), String(unlocked))
          assert.equal(await book.getAttribute('data-paper-page'), String(expectedPage))
          assert.equal(await book.locator('h4').textContent(), chapter.book[expectedPage - 1].title)
          assert.equal(await book.locator('details').count(), 0, 'Shared paper book never falls back to the retired accordion')
          assert(!(await book.textContent()).includes('**'), 'Paper book renders rich text without raw markers')
          if (expectedPage > 1) {
            await click(book.getByRole('button', { name: '← 上一页', exact: true }))
            assert.equal(await book.getAttribute('data-paper-page'), String(expectedPage - 1))
            await click(book.getByRole('button', { name: '下一页 →', exact: true }))
            assert.equal(await book.getAttribute('data-paper-page'), String(expectedPage))
          }
          await click(page.locator('[data-trilogy-close-overlay]'))
        }
        if (all && p.shift === 0) {
          await click(page.locator('.trilogy-bottom-menu').getByRole('button', { name: '🛒 小卖部', exact: true }))
          await click(page.locator('[data-trilogy-buy="coffee"]'))
          if (chapter.id === 'ch5') assert(await page.locator('[data-trilogy-buy="coffee"]').isDisabled(), 'One pending coffee')
          await click(page.locator('[data-trilogy-close-overlay]'))
          assert.equal(progress(await read()).pendingCoffee, true)
        }
        await refreshUnchanged(`settlement-${p.shift + 1}`)
        await click(page.locator('[data-trilogy-next-shift]'))
        await transition(p)
        continue
      }
      if (p.phase === 'quiz') {
        await page.locator('.trilogy-quiz').waitFor()
        const q = p.quiz
        assert.equal(q.questions.length, 5)
        if (q.completed) {
          await screen('quiz-grade'); await refreshUnchanged('quiz-reward')
          await click(page.locator('[data-trilogy-quiz-finish]'))
          await transition(p)
        } else {
          const row = q.questions[q.index], question = (chapter.id === 'ch5' ? p.quizContent ?? chapter.quiz : chapter.quiz)[row.question]
          if (row.selected === undefined) {
            const answer = all || q.index % 2 ? question.answer : (question.answer + 1) % question.options.length
            await page.waitForTimeout(950) // The real quiz 900ms presentation guard remains in force.
            await click(page.locator('.trilogy-quiz').getByRole('button', { name: question.options[answer], exact: true }))
            await page.waitForFunction(({ key, id, index }) => JSON.parse(localStorage.getItem(key)).dlc[id].chapter.quiz.questions[index].selected !== undefined,
              { key: storageKey, id: chapter.id, index: q.index })
            if (chapter.id === 'ch5') {
              const view = page.locator('[data-shared-chapter-quiz="ch5"]')
              assert((await view.textContent()).includes(answer === question.answer ? '答对了。' : '答错了。'))
              await view.getByText(`正确答案：${question.options[question.answer]}`, { exact: true }).waitFor()
            }
            log.quizzes.push({ index: q.index, question: question.q, selected: answer, correct: question.answer })
            if (q.index === 0) await refreshUnchanged('quiz-first-answer-and-order')
          }
          await quiet(550)
          await click(page.locator('[data-trilogy-quiz-next]'))
          await page.waitForFunction(({ key, id, index }) => { const q = JSON.parse(localStorage.getItem(key)).dlc[id].chapter.quiz; return q.completed || q.index !== index },
            { key: storageKey, id: chapter.id, index: q.index })
        }
        continue
      }
      if (step.scan) { await acquisition(s, step); continue }
      await sceneVisuals(s, step)
      log.nodes.push({ kind: p.giftReply ? 'gift-reply' : 'story', node: p.stepId, shift: p.shift, phase: p.phase,
        text: p.giftReply?.text ?? step.text, speaker: p.giftReply?.person ?? step.speaker, bg: p.viewBg })
      if (step.tool) { await tool(s, step); continue }
      await reveal(s, step)
      if (!p.giftReply && await page.locator('.choice-in button').count()) await storyChoice(s, step)
      else {
        await page.locator('.dialog-box > span.animate-bounce').waitFor()
        await click(page.locator('.dialog-box > p'))
        await transition(p)
      }
      if (count % 30 === 0) console.log(`${label}: ${count} interactions, ${progress(await read()).stepId}`)
    }
    assert(count < 1100, `${label}: complete story reached without loop`)
    const done = await read(), p = progress(done)
    assert.equal(p.phase, 'done'); assert.equal(p.done, true)
    const expectedShifts = chapter.shifts.map((_, index) => index)
    assert.deepEqual(log.settlements, expectedShifts); assert.equal(log.quizzes.length, 5)
    assert.equal(p.applied.filter(key => key.startsWith('checkin:')).length, chapter.shifts.length, 'Every actual arrival gesture was completed')
    assert.equal(p.quiz.grade, all ? 'S' : 'C')
    assert(p.visited.includes(chapter.afterQuiz), 'Whole post-quiz ending was traversed')
    if (chapter.id === 'ch5') {
      assert.deepEqual(log.scans.map(scan => scan.kind), ['pet', 'spect', 'pet'])
      assert.deepEqual(log.tools.map(tool => tool.task), ['decay', 'coincidence', 'fusion', 'collimator', 'spect', 'counting'])
      const lesson = done.flags.c5_teach_angles ? 'c5_county_angles' : 'c5_county_counts'
      assert(p.visited.includes(lesson) && p.visited.includes(lesson + '_done'), 'County teaching follows the chosen example')
      assert.deepEqual(p.visited.slice(-3), ['c5_county_sprout', 'c5_county_look_again', 'c5_done'], 'A last look at the window before the title')
      assert(done.flags.c5_qian_gift && done.flags.c5_seed_sown)
      assert.equal(done.flags.c5_seed_pot_ready, undefined, 'The ending works with a household container')
      await page.getByLabel('第五章全章汇总', { exact: true }).waitFor()
      assert.equal(await page.locator('.trilogy-award').count(), 0, 'Final medal clears before the certificate')
    }
    assert(checkedGuard)
    if (hasTools) { assert(refreshedTool); assert(log.tools.length > 0) }
    else assert.equal(log.tools.length, 0, `${chapter.id}: no retired lab may re-enter the main chapter`)
    for (const [id, other] of Object.entries(untouched)) assert.deepEqual(done.dlc[id], other, `Other save ${id} untouched`)
    await page.locator('.trilogy-settlement').waitFor()
    await page.getByLabel('姓名', { exact: true }).fill(`试玩${chapter.id}${mobile ? '移动' : '桌面'}`)
    await page.getByLabel('学号', { exact: true }).fill(`TEST-${chapter.id}-${variant}`)
    await click(page.getByRole('button', { name: '盖章发证', exact: true }))
    await page.locator('[data-trilogy-certificate]').waitFor()
    const certificate = progress(await read()).certificate
    assert.equal(certificate.code, trilogyCredential(chapter.id, certificate))
    await page.locator('[data-trilogy-certificate]').scrollIntoViewIfNeeded()
    await screen('certificate')
    await refreshUnchanged('issued-certificate')
    assert.deepEqual(progress(await read()).certificate, certificate)
    log.status = 'passed'; log.certificate = certificate; log.finished = new Date().toISOString()
    console.log(`PASS real browser ${label}: ${chapter.shifts.length} shifts, ${log.tools.length} tools, 5 quiz answers, ending and certificate`)
  } catch (error) {
    log.status = 'failed'; log.error = error.stack ?? String(error)
    log.lastState = await read().catch(() => null)
    await screen('failure').catch(() => {})
    console.error(`FAIL ${label}: ${error.message}`)
    throw error
  } finally {
    writeFileSync(resolve(output, `${label}-flow.json`), JSON.stringify(log, null, 2))
    results.push({ chapter: chapter.id, variant, status: log.status, interactions: count, error: log.error, screenshots: log.screenshots })
    await context.close()
  }
}

let failed
try {
  const workers = Array.from({ length: Math.min(maxParallel, jobs.length) }, async () => {
    while (jobs.length && !failed) {
      const job = jobs.shift()
      try { await walk(job) } catch (error) { failed ??= error }
    }
  })
  await Promise.all(workers)
  if (failed) throw failed
  assert.equal(results.length, chapters.length * variants.length)
} finally {
  writeFileSync(resolve(output, 'trilogy-browser-summary.json'), JSON.stringify({ results, unrun: jobs.map(job => `${job.chapter.id}-${job.variant}`) }, null, 2))
  await browser.close()
}
