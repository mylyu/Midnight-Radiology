// Current graph contract: live files only, no Git history or fixed content totals.
// node --import tsx tests/trilogy-graph-current.mjs
import assert from 'node:assert/strict'
import { TRILOGY } from '../src/game/trilogy-registry.ts'
import { TRILOGY_COMMUNICATION_CUES, TRILOGY_NARRATED_COMMUNICATION_CUES } from '../src/game/trilogy-communications.ts'

// These are semantic capabilities, not a freeze on the number of labs or cases.
const coreTasks = {
  ch3: ['probe', 'tgc', 'm_mode', 'doppler'],
  // CH4's current mainline is exploration-led; advanced MRI tasks are DLC-only.
  ch4: [],
  ch5: ['decay', 'coincidence', 'fusion', 'collimator', 'spect', 'counting'],
}
const scanKinds = { ch3: 'ultrasound', ch4: 'mri' }
const nuclearScans = { c5_s2_acquire: 'pet', c5_heel_6: 'spect', c5_s4_acquire: 'pet' }
const totals = {}

for (const [id, chapter] of Object.entries(TRILOGY)) {
  const steps = chapter.steps
  assert(chapter.steps[chapter.afterQuiz], `${id}: after-quiz ending exists`)
  for (const shift of chapter.shifts) {
    assert(steps[shift.start], `${id}: shift start exists: ${shift.start}`)
    if (shift.checkinAt) assert(steps[shift.checkinAt], `${id}: check-in cursor exists: ${shift.checkinAt}`)
  }
  for (const [node, step] of Object.entries(steps)) {
    const edges = [step.next, step.tool?.next,
      ...(step.choices ?? []).flatMap(choice => [choice.next, choice.risk?.next])].filter(Boolean)
    for (const target of edges) {
      if (!target.startsWith('@')) assert(steps[target], `${id}/${node}: dangling successor ${target}`)
    }
    if (step.tool) assert(steps[step.tool.next], `${id}/${node}: lab has a real completion target`)
    if (step.scan) {
      assert.equal(step.scan.kind, id === 'ch5' ? nuclearScans[node] : scanKinds[id], `${id}/${node}: acquisition matches the modality`)
      assert.equal(step.scan.durationMs ?? 3000, 3000, `${id}/${node}: acquisition performance stays three seconds`)
      assert.equal(step.image ?? '', '', `${id}/${node}: result is not exposed before acquisition`)
      assert.equal(step.effect, undefined, `${id}/${node}: no result reward before acquisition`)
      assert(steps[step.next], `${id}/${node}: acquisition has a real result target`)
    }
  }
  const tasks = new Set(Object.values(steps).filter(step => step.tool).map(step => step.tool.task))
  for (const task of coreTasks[id]) assert(tasks.has(task), `${id}: current core lab remains available: ${task}`)
  if (id === 'ch5') {
    for (const [node, step] of Object.entries(steps)) {
      if (step.propIndex !== undefined) {
        assert.equal(step.image, 'item_c5_props', node)
        assert(Number.isInteger(step.propIndex) && step.propIndex >= 0 && step.propIndex < 25)
      }
      if (!['sys', 'me'].includes(step.speaker) && !step.closeup) {
        assert(step.sprite || step.phone, node + ': in person or remote')
      }
    }
    for (const node of ['c5_pro_0', 'c5_pro_1', 'c5_pro_2', 'c5_s1_hall_0', 'c5_decor_4', 'c5_s2_food_0',
      'c5_heel_2', 'c5_s5_0', 'c5_epi_after_0', 'c5_epi_after_12', 'c5_county_seed_time']) {
      assert(!steps[node].image, node + ': everyday objects stay in the scene')
    }
    for (const [node, index] of Object.entries({
      c5_s1_order_1: 6, c5_s1_safety: 8, c5_s2_contact: 12,
      c5_s3_4: 16, c5_s3_number_2: 17, c5_s3_detector_0: 18,
    })) assert.equal(steps[node].propIndex, index, node)
    assert.equal(steps.c5_heart_10.nuclearFigure, 'heart')
    assert.equal(steps.c5_heart_2.image, 'c5_heart_ab')
    assert.deepEqual([...new Set(Object.values(steps).map(step => step.voice).filter(Boolean))].sort(),
      ['vox_trilogy_director_v2', 'vox_trilogy_tang_v2', 'vox_trilogy_wen_v2', 'vox_trilogy_zhou_v2'])
    for (const [node, modality] of Object.entries(nuclearScans)) {
      assert.equal(steps[node].scan.kind, modality)
      assert.equal(steps[node].scan.sound, undefined, `${node}: no synthetic scanner loop`)
    }
    assert.equal(steps.c5_heel_6.scan.positioningImage, 'cg_c5_spect_scan')
    for (const id of ['c5_s2_food_0', 'c5_s2_postcard_0', 'c5_s3_ning_0', 'c5_s4_map_0', 'c5_county_seed_time']) {
      assert.equal(steps[id].bg, 'ch2_bg_breakroom_day', id)
    }
    for (const id of ['c5_s3_postcard_0', 'c5_county_sow']) assert.equal(steps[id].bg, 'bg_breakroom', id)
    assert.equal(steps.c5_epi_after_5.bg, 'bg_pet_center_day_v2')
    assert.equal(steps.c5_epi_after_6.bg, 'bg_ctcontrol_ready')
    for (const id of ['c5_pro_3', 'c5_s2_postcard_0', 'c5_epi_after_6']) assert.match(steps[id].text, /田头技术大学/)
    assert.equal(Object.values(steps).filter(step => step.tool).length, coreTasks.ch5.length, 'One exercise per task')
    for (const node of ['c5_county_counts', 'c5_county_angles']) {
      assert.equal(steps[node].tool, undefined, `${node}: county follow-up stays in the scene`)
      assert.equal(steps[node].next, `${node}_done`)
    }
  }
  const values = Object.values(steps)
  totals[id] = {
    nodes: values.length,
    tools: values.filter(step => step.tool).length,
    scans: values.filter(step => step.scan).length,
    tasks: [...tasks].sort(),
  }
}

// Communication cues are conversation arrivals, not per-line sounds. Keep this
// explicit so a rewritten node cannot leave a stale cue or silence a new call.
const expectedCommunicationCues = {
  ch3: ['c3_intro_call_0', 'c3_s2_start_1', 'c3_s4_wen_0', 'c3_s4_zhou_0'],
  ch4: [
    'c4_1_family_1', 'c4_2_close_2', 'c4_2_xu_0', 'c4_3_bai_0', 'c4_3_delay_call_0', 'c4_3_delay_people_0', 'c4_3_install_4',
    'c4_4_remote_1', 'c4_4_sequence_0', 'c4_4_wen_0',
    'c4_6_shen_0', 'c4_cousin_report_2', 'c4_departure_0', 'c4_epilogue_baby_1',
    'c4_wrap_1', 'c4_wrap_research_0',
  ],
  ch5: [
    'c5_apply_0', 'c5_county_seed_text', 'c5_epi_after_6', 'c5_noodle_0',
    'c5_r17_call_0', 'c5_r17_list_1', 'c5_r17_note_1', 'c5_r17_reply_0',
    'c5_s2_postcard_2', 'c5_s3_meeting_0', 'c5_s3_postcard_2', 'c5_s3_sms_0',
    'c5_s4_0', 'c5_s5_postcard_2', 'c5_s5_qian_0', 'c5_seed_pot_1', 'c5_training_depart_2',
  ],
}
assert.deepEqual([...TRILOGY_NARRATED_COMMUNICATION_CUES], [])
for (const [node, type, person] of [
  ['c5_apply_0', 'call', 'chen'], ['c5_training_depart_2', 'sms', 'wu'],
  ['c5_noodle_0', 'call', 'chen'], ['c5_s3_meeting_0', 'call', 'lei'],
  ['c5_r17_note_1', 'sms', 'lei'], ['c5_r17_call_0', 'call', 'han'],
  ['c5_r17_reply_0', 'sms', 'lei'], ['c5_r17_list_1', 'sms', 'han'],
]) {
  const contact = TRILOGY.ch5.characters[person].sprite
  assert(contact)
  assert.equal(TRILOGY_COMMUNICATION_CUES[node], type)
  assert.equal(TRILOGY.ch5.steps[node].phone, contact, `${node}: display the caller's own portrait`)
}
for (const [id, chapter] of Object.entries(TRILOGY)) {
  const owned = Object.entries(TRILOGY_COMMUNICATION_CUES).filter(([node]) => node.startsWith(`${id.replace('ch', 'c')}_`))
  assert.deepEqual(owned.map(([node]) => node).sort(), expectedCommunicationCues[id], `${id}: exact communication arrivals`)
  for (const [node, cue] of owned) {
    const step = chapter.steps[node]
    assert(step, `${id}/${node}: cue target exists`)
    if (TRILOGY_NARRATED_COMMUNICATION_CUES.has(node)) assert.equal(step.communication, undefined,
      `${id}/${node}: narrated call needs no remote-person card`)
    else assert.equal(step.communication, cue, `${id}/${node}: cue matches the visible communication`)
    assert.equal(step.sfx, undefined, `${id}/${node}: no second authored sound overlaps the arrival cue`)
  }
}
for (const retired of ['c4_5_family_0', 'c5_s3_lei_0', 'c5_s3_reveal_5']) {
  assert(!TRILOGY_COMMUNICATION_CUES[retired], `${retired}: no stale or mid-conversation cue`)
}
totals.communicationCues = Object.fromEntries(Object.entries(expectedCommunicationCues).map(([id, nodes]) => [id, nodes.length]))

console.log(JSON.stringify({ status: 'passed', contract: 'current-live-graph', totals }, null, 2))
