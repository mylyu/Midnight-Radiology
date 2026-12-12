// node --import tsx tests/ch5-shop.mjs
import assert from 'node:assert/strict'
import { CH5 } from '../src/game/ch5.ts'
import { freshState, condOk } from '../src/game/store.ts'
import {
  initializeTrilogy, patchTrilogy, enterTrilogyNode, trilogyAdvance, trilogyChoose, trilogyStep,
  trilogyProgress, trilogyBuy, trilogyShopItems, resetTrilogy,
} from '../src/game/trilogy-session.ts'

const start = initializeTrilogy(freshState('m'), CH5)
const save = state => JSON.parse(JSON.stringify(state))
const park = (state, shift, id) => enterTrilogyNode(patchTrilogy(state, 'ch5', { shift, phase: 'story' }), CH5, id)
const shop = state => trilogyShopItems(CH5, state).map(item => item.id)
const read = (state, id) => trilogyStep(park(state, 4, id), CH5).text
for (const [shift, hub] of [
  [0, 'c5_s1_hub'], [1, 'c5_s2_hub'], [2, 'c5_s3_hub'], [2, 'c5_s3_between_hub'],
  [2, 'c5_s3_after_hub'], [3, 'c5_s4_hub'], [3, 'c5_s4_between_hub'], [4, 'c5_s5_hub'],
]) {
  const state = park({ ...start, ap: 0 }, shift, hub)
  const options = trilogyStep(state, CH5).choices
  assert.equal(options.filter(c => c.next === '@shop').length, 1)
  assert.equal(options[0].next, '@shop')
  assert.match(options[0].text, /小卖部/)
  assert(condOk(state, options[0].cond) && !options[0].effect)
  assert(!options.at(-1).next.startsWith('@') && condOk(state, options.at(-1).cond))
  const coffee = save(trilogyBuy(state, CH5, 'coffee'))
  assert.equal(trilogyProgress(coffee, 'ch5').stepId, hub)
  assert.equal(coffee.ap, 1)
}

// A detour can be taken in either break. Save/reload each line, including the return.
function take(state, target, destination) {
  const at = () => trilogyProgress(state, 'ch5').stepId
  const option = trilogyStep(state, CH5).choices.find(c => c.next === target)
  assert(condOk(state, option.cond))
  state = save(trilogyChoose(state, CH5, at(), option))
  for (let i = 0; i < 7 && at() !== destination; i++) state = save(trilogyAdvance(state, CH5, at()))
  assert.equal(at(), destination)
  return state
}
for (const [shift, target] of [[2, 'c5_s3_number_0'], [3, 'c5_s4_map_0'], [3, 'c5_s4_ai_0']]) {
  const early = `c5_s${shift + 1}_hub`, late = `c5_s${shift + 1}_between_hub`
  for (const hub of [early, late]) {
    const state = take(park(start, shift, hub), target, hub)
    assert.equal(state.ap, start.ap - 1)
    const later = park(state, shift, late)
    assert(!trilogyStep(later, CH5).choices.some(c => c.next === target && condOk(later, c.cond)))
  }
}
const third = park(start, 2, 'c5_s3_between_hub')
const moved = take(third, 'c5_chairs_0', 'c5_s3_between_hub')
assert.equal(moved.ap, third.ap)
assert.match(read(moved, 'c5_s5_0'), /你和宁宁搬来/)
assert.doesNotMatch(read(third, 'c5_s5_0'), /你和宁宁搬来/)
const lateFruit = take(trilogyBuy(park(start, 3, 'c5_s4_between_hub'), CH5, 'c5_fruit'), 'c5_fruit_0', 'c5_s4_acquire')
assert(lateFruit.badges.includes('c5_grapes') && !lateFruit.items.includes('c5_fruit'))
assert(!trilogyProgress(lateFruit, 'ch5').visited.includes('c5_s4_hub'))

for (const [id, badge, window, echo, hint] of [
  ['c5_beef', 'c5_just_one', 2, 'c5_epi_after_0', /五片/],
  ['c5_fruit', 'c5_grapes', 4, 'c5_epi_2', /葡萄/],
]) {
  const hub = `c5_s${window}_hub`
  const item = CH5.shopItems.find(entry => entry.id === id)
  const option = CH5.steps[hub].choices.find(c => c.cond?.item === id)
  const state = park({ ...start, ap: 0 }, window - 1, hub)
  assert(!condOk(state, option.cond))
  assert.equal(shop(state)[0], 'coffee')
  assert.equal(shop(state)[1], id)
  const bought = save(trilogyBuy(state, CH5, id))
  assert.equal(bought.gold, state.gold - item.price)
  assert(condOk(bought, option.cond))
  assert.deepEqual(trilogyBuy(bought, CH5, id), bought)
  assert.doesNotMatch(read(bought, echo), hint, 'Possession alone never creates a memory')
  let used = save(trilogyChoose(bought, CH5, hub, option))
  assert(!used.items.includes(id))
  assert(used.flags[item.use])
  assert(!used.badges.includes(badge))
  assert(!shop(used).includes(id))
  for (let i = 0; i < 10 && trilogyProgress(used, 'ch5').stepId !== hub; i++) {
    const node = trilogyProgress(used, 'ch5').stepId
    assert(!trilogyStep(used, CH5).image, node + ': keep shop thumbnails out of dialogue')
    used = save(trilogyAdvance(used, CH5, node))
  }
  assert.equal(trilogyProgress(used, 'ch5').stepId, hub)
  assert(used.badges.includes(badge))
  assert.equal(used.ap, 0)
  assert.deepEqual(trilogyChoose(used, CH5, hub, option), used)
  assert.deepEqual(trilogyBuy(used, CH5, id), used)
  assert.match(read(used, echo), hint)
  assert(!trilogyStep(park(used, 4, echo), CH5).image, echo + ': recall the gift through dialogue')
  if (id === 'c5_fruit') {
    const both = { ...used, flags: { ...used.flags, c5_s4_map_done: true } }
    assert.match(read(both, echo), /路线图.*葡萄/)
    assert(!trilogyStep(park(both, 4, 'c5_epi_pause'), CH5).choices, 'Neither map nor sticker implies archive access')
  }
  const expired = patchTrilogy(state, 'ch5', { phase: 'settle' })
  assert(!shop(expired).includes(id))
  assert.deepEqual(trilogyBuy(expired, CH5, id), expired)
  const reset = resetTrilogy(used, 'ch5')
  assert(!reset.flags[item.use] && reset.badges.includes(badge))
}

const final = park(start, 4, 'c5_s5_hub')
assert(shop(final).includes('snack'))
assert(shop(final).includes('c5_seed_pot'))
assert(shop(final).includes('c5_postcard'))
const departed = { ...final, flags: { ...final.flags, c5_contacts_done: true } }
for (const id of ['snack', 'milktea']) assert.deepEqual(trilogyBuy(departed, CH5, id), departed)
console.log('PASS CH5 shop windows, hidden scenes, persistence, echoes and reset')
