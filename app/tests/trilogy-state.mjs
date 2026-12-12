// Run with: node --import tsx tests/trilogy-state.mjs
// Pure state coverage is not a browser playthrough. No real player storage is read.
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { TRILOGY } from '../src/game/trilogy-registry.ts'
import { ownedTrilogyHistory } from '../src/game/trilogy-collections.ts'
import { petActions, trilogyToolDefaults } from '../src/game/trilogy-tool-defaults.ts'
import { condOk } from '../src/game/store.ts'
import { initializeTrilogy, resetTrilogy, restartTrilogy, enterTrilogyNode, trilogyProgress, trilogyStep,
  trilogyCheckin, trilogyAdvance, trilogyChoose, nextTrilogyShift, updateTrilogyTool,
  completeTrilogyTool, trilogyGive, trilogyReadBook, trilogyBuy, startTrilogyQuiz,
  answerTrilogyQuiz, nextTrilogyQuiz, finishTrilogyQuiz, issueTrilogyCertificate,
  trilogyCredential, beginTrilogyScan, completeTrilogyScan, trilogyBookPageRead, trilogyBookUnlocked } from '../src/game/trilogy-session.ts'

const clone = value => JSON.parse(JSON.stringify(value))
const output = resolve(process.env.TRILOGY_OUTPUT || '../../trilogy-review-20261010')
const report = { kind: 'pure-state-tests-not-browser', started: new Date().toISOString(), routes: [] }
const stats = s => ({ gold: s.gold, skill: s.skill, heart: s.heart, wealth: s.wealth })
const equalState = (a, b, why) => assert.deepEqual(clone(a), clone(b), why)
function base(history = false) {
  return { gender: 'f', night: history ? 5 : 1, gold: 3000, skill: 3, heart: 4, wealth: 2,
    durability: 81, badges: ['old_badge'], stamps: history ? [1, 2, 3, 4, 5] : [],
    flags: history ? { n4_kind: true, n4_wrong: true, mystery_told: true, data_audit: true } : {},
    lastCheckin: '2026-01-01', streak: 2, finished: history, seed: 19861103,
    items: ['milktea', 'snack'], ap: 0, buyCount: 0, cards: ['old_card'], events: ['old_event'],
    playerName: '旧姓名', playerId: 'OLD-01',
    dlc: { ch2: { done: history, certificate: { marker: 'preserve-old-certificate' } },
      dr: { done: history, served: history ? ['p_qian'] : [] }, dsa: { done: history }, ldct: { done: true, marker: 'do-not-clear' } } }
}

function selectChoice(step, s, route) {
  const choices = step.choices.filter(c => !c.next.startsWith('@') && condOk(s, c.cond))
  assert(choices.length, 'At least one real route must remain available')
  if (/hub$/.test(trilogyProgress(s, route.chapter.id).stepId)) {
    return route.all ? choices.find(c => c.cond?.ap || c.cond?.notFlag || c.cond?.notFlag2) ?? choices.at(-1) : choices.at(-1)
  }
  return route.all ? choices.find(c => c.tag === 'good') ?? choices[0] : choices.at(-1)
}

function walk(chapter, all) {
  let s = base(all)
  const other = Object.values(TRILOGY).find(c => c.id !== chapter.id)
  s = initializeTrilogy(s, other, `preserved-${other.id}`)
  const untouchedDlc = clone(s.dlc), route = { chapter, all }
  s = initializeTrilogy(s, chapter, `${chapter.id}-${all ? 'explore-history' : 'direct-neutral'}`)
  assert.deepEqual(trilogyProgress(s, chapter.id).snapshots['0'], stats(s))
  const visited = [], settlements = [], gifts = [], tools = [], scans = [], choices = [], checkins = new Set()
  let iterations = 0, quizBefore, expectedScore = 0
  while (iterations++ < 1000) {
    const p = trilogyProgress(s, chapter.id)
    assert(p)
    if (p.done) break
    if (p.phase === 'story' && !checkins.has(p.shift)) {
      const before = s
      s = trilogyCheckin(s, chapter)
      assert.equal(s.gold, before.gold + 50, 'Check-in stipend exactly once')
      assert.equal(s.ap, before.ap)
      equalState(trilogyCheckin(clone(s), chapter), s, 'Refreshing/repeating check-in does not pay again')
      checkins.add(p.shift)
    }
    if (p.phase === 'settle') {
      settlements.push(p.shift)
      const before = s
      equalState(enterTrilogyNode(clone(s), chapter, p.stepId), s, 'Settlement entry cannot repay salary')
      const latestPage = trilogyBookUnlocked(chapter, p.shift) - 1
      const alreadyRead = chapter.id === 'ch4' && trilogyBookPageRead(s, chapter, latestPage)
      s = trilogyReadBook(s, chapter, chapter.id === 'ch4' ? latestPage : undefined)
      assert.equal(s.skill, before.skill + (chapter.id === 'ch4' || alreadyRead ? 0 : 1),
        chapter.id === 'ch4' ? 'CH4 reading records progress without a direct attribute reward' : 'Book reward once per shift')
      equalState(trilogyReadBook(clone(s), chapter, chapter.id === 'ch4' ? latestPage : undefined), s,
        chapter.id === 'ch4' ? 'Repeated CH4 page cannot repay' : 'Book reward once per shift')
      if (p.shift === 0 && all) {
        const beforeCoffee = s
        s = trilogyBuy(s, chapter, 'coffee')
        assert.equal(s.ap, beforeCoffee.ap, 'Settlement coffee waits for the next exploration')
        assert.equal(trilogyProgress(s, chapter.id).pendingCoffee, true)
        equalState(trilogyBuy(clone(s), chapter, 'coffee'), s, 'Cannot stack another pending coffee')
      }
      const beforeNext = s
      s = nextTrilogyShift(s, chapter)
      if (p.shift < chapter.shifts.length - 1) {
        assert.equal(trilogyProgress(s, chapter.id).shift, p.shift + 1)
        assert.equal(s.ap, 3)
        assert.deepEqual(trilogyProgress(s, chapter.id).snapshots[String(p.shift + 1)], stats(beforeNext))
      } else assert.equal(trilogyProgress(s, chapter.id).phase, 'quiz')
      continue
    }
    if (p.phase === 'quiz') {
      const q = p.quiz
      assert.equal(q.questions.length, 5)
      assert.equal(new Set(q.questions.map(row => row.question)).size, 5)
      for (const row of q.questions) assert.deepEqual([...row.order].sort(), chapter.quiz[row.question].options.map((_, i) => i))
      equalState(startTrilogyQuiz(clone(s), chapter), s, 'Refresh does not resample quiz or option order')
      if (q.completed) {
        assert.equal(s.gold, quizBefore.gold + expectedScore * 20)
        assert.equal(s.skill, quizBefore.skill + (chapter.id === 'ch4' ? expectedScore : 1),
          chapter.id === 'ch4' ? 'CH4 quiz grants one skill point per correct answer, with no participation point' : 'Legacy quiz reward remains unchanged')
        equalState(nextTrilogyQuiz(clone(s), chapter), s, 'Repeated final submit cannot repay quiz')
        s = finishTrilogyQuiz(s, chapter)
        assert.equal(trilogyProgress(s, chapter.id).phase, 'epilogue')
        assert.equal(trilogyProgress(s, chapter.id).stepId, chapter.afterQuiz)
        continue
      }
      quizBefore ??= stats(s)
      const row = q.questions[q.index], question = chapter.quiz[row.question]
      const answer = all || q.index % 2 ? question.answer : (question.answer + 1) % question.options.length
      if (answer === question.answer) expectedScore++
      s = answerTrilogyQuiz(s, chapter, answer)
      equalState(answerTrilogyQuiz(clone(s), chapter, (answer + 1) % question.options.length), s, 'Selected answer cannot be rewritten')
      s = nextTrilogyQuiz(s, chapter)
      continue
    }
    const step = trilogyStep(s, chapter), id = p.stepId
    assert(step, id)
    visited.push(id)
    if (p.giftReply) {
      const before = s
      s = trilogyAdvance(s, chapter, id)
      assert.equal(trilogyProgress(s, chapter.id).stepId, id, 'Gift reply returns to its exact conversation')
      assert.deepEqual(stats(s), stats(before))
      continue
    }
    equalState(enterTrilogyNode(clone(s), chapter, id), s, `${id}: saved entry rewards do not repeat`)
    equalState(issueTrilogyCertificate(s, chapter, '过早', 'NO'), s, 'No certificate before actual ending')
    if (all && step.giftTo && !p.gifts.includes(`${p.shift}:${step.giftTo}`)) {
      if (!s.items.includes('snack')) s = trilogyBuy(s, chapter, 'snack')
      assert(s.items.includes('snack'), `${id}: available snack can be acquired`)
      const before = s
      s = trilogyGive(s, chapter, id, 'snack')
      assert.equal(s.items.includes('snack'), false)
      assert.equal(s.heart, before.heart + (chapter.id === 'ch4' ? 0 : 1),
        chapter.id === 'ch4' ? 'CH4 gift shares the item without a direct attribute reward' : 'Legacy gift reward remains unchanged')
      assert.equal(trilogyProgress(s, chapter.id).stepId, id)
      assert.equal(trilogyProgress(s, chapter.id).giftReply.person, step.giftTo)
      equalState(trilogyGive(clone(s), chapter, id, 'milktea'), s, 'One person cannot receive two gifts in one shift')
      gifts.push(`${p.shift}:${step.giftTo}`)
      continue
    }
    if (step.scan) {
      // Pure persisted-clock simulation, not a browser/real-time acquisition.
      equalState(trilogyAdvance(clone(s), chapter, id), s, 'Ordinary advance cannot bypass an unfinished scan')
      const at = p.scans?.[id]?.startedAt ?? 1000000 + iterations * 4000
      s = beginTrilogyScan(s, chapter, id, at)
      const duration = step.scan.distress
        ? step.scan.distress.atMs + step.scan.distress.stopAfterMs
        : step.scan.durationMs ?? 3000
      equalState(completeTrilogyScan(clone(s), chapter, id, at + duration - 1), s, 'Scan cannot finish before its duration')
      s = completeTrilogyScan(clone(s), chapter, id, at + duration)
      assert.equal(trilogyProgress(s, chapter.id).stepId, step.next)
      const receipt = trilogyProgress(s, chapter.id).scans[id]
      assert.equal(receipt.ended, true)
      assert.equal(receipt.completed, !step.scan.distress)
      assert.equal(receipt.interrupted, step.scan.distress ? true : undefined)
      equalState(completeTrilogyScan(clone(s), chapter, id, at + duration + 1), s, 'Stale scan callback cannot reward twice')
      scans.push(id)
    } else if (step.tool) {
      equalState(trilogyAdvance(clone(s), chapter, id), s, 'Ordinary advance cannot bypass the tool')
      const untouched = completeTrilogyTool(clone(s), chapter, id)
      const displayedDefaults = trilogyToolDefaults(step.tool)
      const pet = step.tool.kind === 'pet'
      if (pet) {
        equalState(untouched, s, 'PET needs an actual observation before completion')
        const helped = completeTrilogyTool(clone(s), chapter, id, true)
        equalState(helped, s, 'Opening help cannot bypass a PET comparison')
        const actions = petActions[step.tool.task]
        const [insufficient, ...examples] = {
          decay: [[], ['half'], ['quarter'], ['elapsed']],
          coincidence: [['pair', 'reject'], ['pair', 'true'], ['pair', 'scatter'], ['pair', 'random']],
          fusion: [['overlay', 'ct'], ['shift'], ['ct', 'pet']],
          collimator: [['pulse'], ['length']],
          spect: [['four'], ['sixteen'], ['sixtyFour']],
          counting: [['single', 'pin'], ['batch'], ['several'], ['full']],
        }[step.tool.task]
        for (const recorded of [['demo'], insufficient]) {
          const partial = updateTrilogyTool(s, chapter.id, id, { ...displayedDefaults, observed: true, actions: recorded })
          for (const assisted of [false, true]) equalState(completeTrilogyTool(clone(partial), chapter, id, assisted), partial, `${id}: no comparison yet`)
        }
        for (const recorded of examples) {
          const observed = updateTrilogyTool(s, chapter.id, id, { ...displayedDefaults, actions: recorded })
          const finished = completeTrilogyTool(clone(observed), chapter, id)
          assert.equal(trilogyProgress(finished, chapter.id).stepId, step.tool.next, `${id}: ${recorded} is enough`)
          equalState(completeTrilogyTool(clone(finished), chapter, id), finished, 'Short route pays once')
        }
        for (const action of actions) {
          // Each control sends only the new observation. Repeated inputs and reloads preserve the rest.
          for (let i = 0; i < 2; i++) s = clone(updateTrilogyTool(s, chapter.id, id, { ...displayedDefaults, actions: [action] }))
        }
      } else assert.deepEqual(trilogyProgress(untouched, chapter.id).tools[id], { ...displayedDefaults, completed: true },
        'Untouched completion stores the exact defaults displayed by the lab')
      const values = pet ? { ...displayedDefaults, actions: petActions[step.tool.task] } : { value: all ? 55 : 75, secondary: 50,
        choice: step.tool.kind === 'mri' ? Object.keys(step.tool.images ?? { T1: 0, T2: 0, FLAIR: 0 }).at(-1) : '线阵' }
      s = updateTrilogyTool(s, chapter.id, id, pet ? displayedDefaults : values)
      assert.deepEqual(trilogyProgress(clone(s), chapter.id).tools[id], values)
      s = completeTrilogyTool(s, chapter, id, !all)
      assert.equal(trilogyProgress(s, chapter.id).stepId, step.tool.next)
      assert.deepEqual(trilogyProgress(s, chapter.id).tools[id], { ...values, choice: `${all ? '' : 'assisted:'}${values.choice}`, completed: true })
      equalState(completeTrilogyTool(clone(s), chapter, id), s, 'Stale tool submit does not repeat rewards')
      tools.push(id)
    } else if (step.choices?.length) {
      const choice = selectChoice(step, s, route), before = s
      s = trilogyChoose(s, chapter, id, choice)
      assert.notEqual(trilogyProgress(s, chapter.id).stepId, id, `${id}: selected enabled route is actionable: ${choice.text}`)
      const target = trilogyProgress(s, chapter.id).stepId
      const riskTaken = !!choice.risk && target === choice.risk.next
      assert([choice.next, choice.risk?.next].filter(Boolean).includes(target), 'Choice effect and deterministic target are one saved result')
      const riskEffect = riskTaken ? choice.risk.effect ?? {} : {}
      const entry = p.applied.includes(target) ? {} : trilogyStep(s, chapter).effect ?? {}
      assert.equal(s.gold, Math.max(0, Math.max(0, Math.max(0, before.gold + (choice.effect?.gold ?? 0)) + (riskEffect.gold ?? 0)) + (entry.gold ?? 0)))
      assert.equal(s.ap, Math.max(0, Math.max(0, Math.max(0, before.ap + (choice.effect?.ap ?? 0)) + (riskEffect.ap ?? 0)) + (entry.ap ?? 0)))
      if (choice.effect?.flag) assert.equal(s.flags[choice.effect.flag], true)
      equalState(trilogyChoose(clone(s), chapter, id, choice), s, 'Stale double click cannot reapply choice')
      if (/hub$/.test(id)) {
        for (const c of step.choices) if (c.cond?.notFlag && before.flags[c.cond.notFlag]) assert.equal(condOk(before, c.cond), false, 'Completed exploration hides')
        const noAp = { ...before, ap: 0 }
        assert(step.choices.some(c => !c.next.startsWith('@') && !c.cond?.ap && !c.cond?.notFlag && condOk(noAp, c.cond)), 'Clinical route remains available at zero AP')
      }
      choices.push({ from: id, to: target, text: choice.text })
    } else {
      const before = s
      s = trilogyAdvance(s, chapter, id)
      assert.notDeepEqual(clone(s), clone(before), `${id}: story must have a continuation or settlement`)
      if (step.end) assert(['settle', 'done'].includes(trilogyProgress(s, chapter.id).phase))
    }
    s = clone(s) // Every transition survives the exact persisted JSON representation.
  }
  assert(iterations < 1000, `${chapter.id}: finite story progression`)
  const p = trilogyProgress(s, chapter.id)
  assert.equal(p.done, true); assert.equal(p.phase, 'done'); assert.equal(p.quiz.completed, true)
  assert.deepEqual(settlements, chapter.shifts.map((_, index) => index)); assert.equal(checkins.size, chapter.shifts.length)
  assert(p.visited.includes(chapter.afterQuiz), 'Actual after-quiz ending was played')
  if (chapter.id === 'ch5') {
    assert.deepEqual(scans, ['c5_s2_acquire', 'c5_heel_6', 'c5_s4_acquire'])
    const rounds = ['c5_noodle_0', 'c5_r17_note_1', 'c5_lin_q', 'c5_s2_acquire', 'c5_qian_home',
      'c5_qian_pickup_1', 'c5_heel_6', 'c5_recon_10', 'c5_rib_read_0', 'c5_r17_q', 'c5_r17_hangup',
      'c5_xu_again', 'c5_jun_q', 'c5_jun_seat_1', 'c5_s4_acquire', 'c5_s4_read_q', 'c5_suv_chat_1',
      'c5_heart_q', 'c5_heart_5', 'c5_heart_10', 'c5_coach_q', 'c5_r17_update',
      all ? 'c5_r17_reply_0' : 'c5_r17_list_0']
    assert.deepEqual(visited.filter(node => rounds.includes(node)), rounds, 'New cases and functional imaging in order')
    for (const [before, rest, after] of [
      ['c5_lin_q', 'c5_s2_hub', 'c5_s2_acquire'], ['c5_recon_10', 'c5_s3_between_hub', 'c5_rib_0'],
      ['c5_jun_seat_3', 'c5_s4_between_hub', 'c5_s4_acquire'], ['c5_qin_leave', 'c5_s5_hub', 'c5_coach_0'],
    ]) {
      assert(visited.includes(before) && visited.indexOf(before) < visited.indexOf(rest) && visited.indexOf(rest) < visited.indexOf(after), rest)
    }
    assert.equal(visited.includes(all ? 'c5_r17_list_0' : 'c5_r17_reply_0'), false)
    assert.equal(visited.includes('c5_epi_after_2'), false, 'Do not repeat the old audit epilogue')
    assert.equal(!!s.flags.c5_source_checked, all, 'The conference alone does not read the attachments')
    assert.equal(s.badges.includes('c5_old_message'), all, 'Anonymous message reward stays optional')
    const storyBadges = ['c5_handover', 'c5_followup', 'c5_two_pockets', 'c5_next_shift']
    const earned = s.badges.filter(id => id.startsWith('c5_'))
    assert.deepEqual(earned.filter(id => storyBadges.includes(id)), storyBadges)
    if (!all) assert.deepEqual(earned, storyBadges, 'Just four milestones on the direct route')
    assert(!earned.some(id => chapter.legacyBadges[id]), 'No completion awards from compulsory labs')
    assert.deepEqual(tools.map(node => chapter.steps[node].tool.task), ['decay', 'coincidence', 'fusion', 'collimator', 'spect', 'counting'])
    const lesson = all ? 'c5_county_counts' : 'c5_county_angles'
    const start = visited.indexOf(lesson)
    assert(start > visited.indexOf(chapter.afterQuiz), 'Selected teaching story is in the epilogue')
    assert.deepEqual(visited.slice(start, start + 3), [lesson, lesson + '_done', 'c5_county_sow'])
    assert.equal(p.tools[lesson], undefined, 'The new trainee tries the exercise without another player submission')
  }
  equalState(issueTrilogyCertificate(s, chapter, ' ', 'ID'), s, 'Blank identity cannot issue certificate')
  s = issueTrilogyCertificate(s, chapter, ' 测试同学 ', ' TEST-20261010 ')
  const certificate = trilogyProgress(s, chapter.id).certificate
  if (chapter.id === 'ch5') assert.equal(certificate.badgeCount, s.badges.filter(id => id.startsWith('c5_')).length)
  assert.equal(certificate.name, '测试同学'); assert.equal(certificate.studentId, 'TEST-20261010')
  assert.equal(certificate.code, trilogyCredential(chapter.id, certificate))
  equalState(issueTrilogyCertificate(clone(s), chapter, '别的名字', 'OTHER'), s, 'Issued snapshot cannot be overwritten')
  const spent = trilogyBuy(s, chapter, 'lottery')
  assert.deepEqual(trilogyProgress(spent, chapter.id).certificate, certificate, 'Later spending preserves certificate')
  for (const [id, value] of Object.entries(untouchedDlc)) assert.deepEqual(s.dlc[id], value, `Other progress preserved: ${id}`)
  const reset = resetTrilogy(clone(s), chapter.id)
  assert.equal(reset.dlc[chapter.id], undefined, 'Hall reset must not initialize chapter progress')
  for (const key of Object.keys(s)) if (!['dlc', 'flags'].includes(key)) assert.deepEqual(reset[key], s[key], `Hall reset preserves ${key}, including AP`)
  for (const [id, value] of Object.entries(s.dlc)) if (id !== chapter.id) assert.deepEqual(reset.dlc[id], value)
  assert.deepEqual(reset.flags, Object.fromEntries(Object.entries(s.flags).filter(([key]) => !key.startsWith(chapter.id.replace('ch', 'c') + '_'))))
  equalState(resetTrilogy(clone(reset), chapter.id), reset, 'Repeat hall reset has no extra effects')
  const restarted = restartTrilogy(clone(s), chapter, `${chapter.id}-new-run`)
  for (const [id, value] of Object.entries(s.dlc)) if (id !== chapter.id) assert.deepEqual(restarted.dlc[id], value)
  assert.deepEqual(stats(restarted), stats(s)); assert.deepEqual(restarted.badges, s.badges); assert.deepEqual(restarted.stamps, s.stamps)
  assert.equal(trilogyProgress(restarted, chapter.id).quiz, undefined)
  assert.equal(trilogyProgress(restarted, chapter.id).certificate, undefined)
  assert.equal(trilogyProgress(restarted, chapter.id).shift, 0)
  const prefix = chapter.id.replace('ch', 'c') + '_'
  for (const [key, value] of Object.entries(s.flags)) if (!key.startsWith(prefix)) assert.equal(restarted.flags[key], value)
  report.routes.push({ chapter: chapter.id, route: all ? 'all-exploration/history/first' : 'direct/no-history/alternate',
    iterations, nodes: [...new Set(visited)].length, settlements, tools, scans, gifts, choices, grade: p.quiz.grade, certificate })
  console.log(`PASS pure state ${chapter.id}: ${all ? 'full-history' : 'direct-neutral'}, ${visited.length} story visits, ${settlements.length} settlements, full quiz/ending/certificate`)
}

function petCallbacks() {
  const ch = TRILOGY.ch5
  const start = initializeTrilogy(base(), ch, 'callbacks')
  const at = (state, node) => trilogyStep(enterTrilogyNode(clone(state), ch, node), ch)
  const retired = Object.keys(ch.legacyBadges)
  assert.equal(retired.length, 5)
  assert.equal(ownedTrilogyHistory(ch, start).badges.length, 0)
  const veteran = { ...start, badges: [...start.badges, ...retired] }
  assert.deepEqual(ownedTrilogyHistory(ch, veteran).badges.map(([id]) => id), retired)
  for (const id of retired) assert(!ch.badges[id])
  assert.equal(ch.steps.c5_done.effect.badge, undefined)
  const chair = enterTrilogyNode(start, ch, 'c5_epi_after_12')
  assert(chair.badges.includes('c5_next_shift'))
  const oldChair = { ...chair, flags: { c5_seed_sown: true }, badges: start.badges }
  assert(enterTrilogyNode(oldChair, ch, 'c5_done').badges.includes('c5_next_shift'))
  for (const [node, badge, flags] of [
    ['c5_s2_food_1', 'c5_cabinet', ['c5_s1_ning_done']],
    ['c5_s2_index_2', 'c5_ticket', ['c5_qian_sorted']],
    ['c5_s3_number_2', 'c5_refill', ['c5_schedule_seen']],
    ['c5_s4_map_2', 'c5_blue_chairs', ['c5_s1_hall_done', 'c5_chairs_moved']],
  ]) {
    assert(ch.badges[badge].hint)
    const unlocked = Object.fromEntries(flags.map(flag => [flag, true]))
    for (const skip of flags) {
      const missing = { ...veteran, flags: { ...unlocked, [skip]: false } }
      assert(!enterTrilogyNode(missing, ch, node).badges.includes(badge), badge + ' needs ' + skip)
    }
    const earned = enterTrilogyNode({ ...start, flags: unlocked }, ch, node)
    assert.deepEqual(earned.badges, [...start.badges, badge])
    equalState(enterTrilogyNode(clone(earned), ch, node), earned, 'No duplicate hidden badge')
  }
  assert.equal(at(start, 'c5_qian_home').speaker, 'qian')
  const promised = enterTrilogyNode(clone(start), ch, 'c5_qian_promise_1')
  assert.equal(at(promised, 'c5_qian_home').speaker, 'me')
  assert.equal(at(start, 'c5_s5_review_5').next, 'c5_s5_end', 'An old save without the call does not invent a choice')
  assert.equal(at(start, 'c5_r17_update').next, 'c5_s5_end')
  assert.match(at(start, 'c5_qian_pickup_1').text, /孕妇/)
  assert.match(at(start, 'c5_qian_pickup_3').text, /人多/)
  assert.match(at(start, 'c5_heart_5').text, /SPECT.*便宜/)
  const readings = [
    ['c5_lin_q', 'c5_lin_bladder'], ['c5_heel_q', 'c5_heel_located'],
    ['c5_jun_q', 'c5_jun_diff'], ['c5_s4_read_q', 'c5_xu_left'],
    ['c5_heart_q', 'c5_heart_reversible'], ['c5_coach_q', 'c5_coach_found'],
  ]
  const patterns = new Set()
  for (let i = 0; i < 64; i++) {
    const run = restartTrilogy(start, ch, 'case-run-' + i)
    const positions = readings.map(([id, target]) => {
      const saved = enterTrilogyNode(run, ch, id)
      const options = trilogyStep(saved, ch).choices
      const resumed = initializeTrilogy(clone(saved), ch, 'ignored-on-resume')
      assert.deepEqual(trilogyStep(resumed, ch).choices, options, 'Same readings after restoring ' + id)
      return options.findIndex(c => c.next === target)
    })
    assert.equal(positions.filter(n => n === 0).length, 3)
    assert.equal(positions.filter(n => n === 1).length, 3)
    assert.doesNotMatch(positions.join(''), /000|111|010101|101010/)
    patterns.add(positions.join(''))
  }
  assert(patterns.size >= 6, 'Story replays vary the order of correct choices')
  for (const i of readings.keys()) assert.equal(new Set([...patterns].map(p => p[i])).size, 2)
  for (const [question, target] of readings) {
    const entry = enterTrilogyNode(clone(start), ch, question)
    const step = trilogyStep(entry, ch)
    assert(step.image && step.choices.some(c => c.next === target))
    assert.equal(step.choices.length, 2, question + ': choose between two readings')
    for (const option of step.choices) {
      assert.doesNotMatch(option.next, /_(guide|help)$/)
      assert.doesNotMatch(option.text, /帮我认|带我认|请顾老师|您带我/)
      const next = trilogyChoose(clone(entry), ch, question, option)
      assert.equal(trilogyStep(next, ch).image, step.image, question + ': feedback keeps the patient image')
      assert.equal(next.skill, entry.skill + Number(option.next === target))
      equalState(enterTrilogyNode(clone(next), ch, option.next), next, 'Reload never grants a second point')
    }
  }
  for (const old of ['c5_heel_help', 'c5_lin_guide', 'c5_xu_guide', 'c5_jun_guide', 'c5_heart_guide']) {
    const saved = enterTrilogyNode(clone(start), ch, old)
    const step = trilogyStep(saved, ch)
    assert(step.image && ch.steps[step.next], old + ': pre-change feedback still has an exit')
    assert.equal(saved.skill, start.skill)
  }
  assert.equal(ch.steps.c5_s4_attenuation_1.next, 'c5_s4_read_ac')
  assert.equal(ch.steps.c5_xu_reverse.next, 'c5_s4_read_ac')
  assert.doesNotMatch(at(start, 'c5_s2_1').text, /是你啊/)
  assert.match(at({ ...start, dlc: { ...start.dlc, dr: { served: ['p_qian'] } } }, 'c5_s2_1').text, /是你啊/)
  assert.equal(at(start, 'c5_heel_0').sprite, ch.characters.daughter.sprite)
  assert.equal(at(start, 'c5_heel_0').sprite2, ch.characters.mother.sprite)
  assert.doesNotMatch(at(start, 'c5_heel_1').text, /带的路/)
  assert.match(at({ ...start, flags: { c5_s1_hall_done: true } }, 'c5_heel_1').text, /带的路/)
  const contact = enterTrilogyNode(start, ch, 'c5_s2_contact')
  for (const [i, word] of [/折角/, /复查/].entries()) {
    const option = trilogyStep(contact, ch).choices[i]
    const s = trilogyChoose(clone(contact), ch, 'c5_s2_contact', option)
    assert.equal(s.heart, start.heart + 1)
    assert.equal(s.flags.c5_qian_gift, true)
    assert.match(at(s, 'c5_s5_qian_3').text, word)
    equalState(trilogyChoose(clone(s), ch, 'c5_s2_contact', option), s, 'Contact reward once')
    equalState(enterTrilogyNode(clone(s), ch, 'c5_s2_result_4'), s, 'Seeds once')
  }
  const withFlags = flags => ({ ...start, flags })
  assert.equal(at(start, 'c5_epi_pause').next, 'c5_epi_after_0')
  const mapOnly = withFlags({ c5_s4_map_done: true })
  assert.match(at(mapOnly, 'c5_epi_2').text, /路线图/)
  assert.doesNotMatch(at(mapOnly, 'c5_epi_3').text, /我爸/)
  assert.equal(at(mapOnly, 'c5_epi_pause').choices, undefined)
  for (const history of ['c3_xu_query_started', 'c4_father_transfer', 'c5_father_applied']) {
    assert.match(at(withFlags({ [history]: true }), 'c5_epi_3').text, /我爸/)
    const options = at(withFlags({ [history]: true }), 'c5_epi_pause').choices
    assert.deepEqual(options.map(c => c.next), ['c5_epi_4', 'c5_epi_after_0'])
  }
  for (const pot of [false, true]) {
    const s = withFlags({ c5_seed_pot_ready: pot, c5_qian_gift: true, c5_seed_sown: true })
    for (const node of ['c5_county_sprout', 'c5_county_look_again', 'c5_done']) {
      assert.equal(at(s, node).image, 'cg_c5_seed_sprout_' + (pot ? 'pot' : 'plain'))
    }
  }
  const pair = enterTrilogyNode(start, ch, 'c5_s2_coincidence')
  const single = updateTrilogyTool(pair, 'ch5', 'c5_s2_coincidence', { value: 25, secondary: 1, choice: '真符合' })
  equalState(completeTrilogyTool(clone(single), ch, 'c5_s2_coincidence'), single, 'One detector is insufficient')
  const compared = updateTrilogyTool(pair, 'ch5', 'c5_s2_coincidence', { value: 25, secondary: 0, choice: '真符合', observed: true })
  equalState(completeTrilogyTool(clone(compared), ch, 'c5_s2_coincidence'), compared, 'An old single-control observed bit is not a complete comparison')
}

function archiveReturn(order) {
  const chapter = TRILOGY.ch5
  let s = initializeTrilogy(base(), chapter, `archive-${order.join('-')}`)
  s = enterTrilogyNode(s, chapter, 'c5_s1_hub')
  const hub = trilogyStep(s, chapter)
  const enter = hub.choices.find(c => c.next === 'c5_s1_archive' && c.cond?.ap)
  assert(enter)
  s = trilogyChoose(s, chapter, 'c5_s1_hub', enter)
  assert.equal(trilogyProgress(s, chapter.id).stepId, 'c5_s1_archive')
  assert.equal(s.ap, 2)
  for (let index = 0; index < order.length; index++) {
    const choice = trilogyStep(s, chapter).choices.find(c => c.next === order[index])
    assert(choice && condOk(s, choice.cond))
    s = trilogyChoose(s, chapter, 'c5_s1_archive', choice)
    s = trilogyAdvance(s, chapter, order[index])
    assert.equal(s.ap, 2, 'Independent document reads do not charge entry again')
    assert.equal(trilogyStep(s, chapter).choices.filter(c => condOk(s, c.cond)).some(c => c.next === order[index]), false)
    if (index === 0) {
      const leave = trilogyStep(s, chapter).choices.find(c => c.next === 'c5_s1_hub')
      s = trilogyChoose(s, chapter, 'c5_s1_archive', leave)
      const back = trilogyStep(s, chapter).choices.find(c => c.next === 'c5_s1_archive' && condOk(s, c.cond))
      assert(back, 'Unfinished second document keeps a return entry')
      s = trilogyChoose(s, chapter, 'c5_s1_hub', back)
      assert.equal(s.ap, 2, 'Returning after one document is free')
    }
  }
  s = trilogyChoose(s, chapter, 'c5_s1_archive', trilogyStep(s, chapter).choices.find(c => c.next === 'c5_s1_hub'))
  assert.equal(trilogyStep(s, chapter).choices.filter(c => condOk(s, c.cond)).some(c => c.next === 'c5_s1_archive'), false)
  console.log(`PASS CH5 independent archive order ${order.join(' -> ')} and free return`)
}

try {
  for (const chapter of Object.values(TRILOGY)) for (const all of [true, false]) walk(chapter, all)
  archiveReturn(['c5_s1_schedule', 'c5_s1_safety'])
  archiveReturn(['c5_s1_safety', 'c5_s1_schedule'])
  petCallbacks()
  report.status = 'passed'
} catch (error) {
  report.status = 'failed'; report.error = error.stack ?? String(error)
  throw error
} finally {
  report.finished = new Date().toISOString()
  mkdirSync(output, { recursive: true })
  writeFileSync(resolve(output, 'trilogy-state.json'), JSON.stringify(report, null, 2))
}
