// Bounded numerical / saved-assessment checks. Not a browser playthrough.
import assert from 'node:assert/strict'
import { nuclearObject, emissionProjections, emissionFbp, accumulatedCounts, collimatorAcceptance, collimatedProfile,
  countingControlValue, countingSegment, fitsCoincidenceWindow, fluorine18Remaining, PET_MODEL_EVENTS } from '../src/game/trilogy-nuclear-numerics.ts'
import { TRILOGY } from '../src/game/trilogy-registry.ts'
import { TRILOGY_LEGACY_QUIZ } from '../src/game/trilogy-quiz-legacy.ts'
import { initializeTrilogy, patchTrilogy, trilogyQuizContent, startTrilogyQuiz, answerTrilogyQuiz, nextTrilogyQuiz, trilogyProgress } from '../src/game/trilogy-session.ts'
import { freshState } from '../src/game/store.ts'
const object = nuclearObject(), total = object.reduce((a,b)=>a+b,0)
const many = emissionProjections(object,64), few=emissionProjections(object,4)
for(let a=0;a<64;a++) assert(Math.abs(many.slice(a*64,(a+1)*64).reduce((x,y)=>x+y,0)-total)<1e-8,'Projection preserves total activity')
const fine=emissionFbp(many,64),coarse=emissionFbp(few,4)
const error=a=>a.reduce((sum,v,i)=>sum+(v-object[i])**2,0)/a.length
assert(error(fine)<error(coarse),'More views resolve the same activity distribution with fewer streaks')
const early=accumulatedCounts(1),late=accumulatedCounts(20)
const spot = image => [-65,-64,-63,-1,0,1,63,64,65].reduce((total,offset) =>
 total + Math.max(0, image[34 * 64 + 42 + offset]), 0) / 9
assert(spot(early.image) > 2 * spot(late.image) && spot(object) < .07,
 'The tracked speck fades with actual counts, outside both sources')
assert(early.counts.every((v,i)=>late.counts[i]>=v),'Later exposure includes the earlier events')
assert(error(late.image)<error(early.image),'Accumulating the same object reduces relative random error')
assert.deepEqual(accumulatedCounts(20).image,late.image,'Fixed random seed survives repeat rendering')
const rawCountReconstruction=emissionFbp(early.counts,64)
const brightest=early.image.indexOf(Math.max(...early.image))
const exposureFactor=rawCountReconstruction[brightest]/early.image[brightest]
assert(early.image.every((value,i)=>Math.abs(value*exposureFactor-rawCountReconstruction[i])<1e-10),
 'Displayed count image is reconstructed from measured projections on a single exposure scale')
for (let segment=1;segment<=20;segment++) {
 assert.equal(countingSegment(countingControlValue(segment)),segment,'Each button step survives saved percentage conversion')
 if (segment>1) assert(accumulatedCounts(segment).counts.every((v,i)=>v>=accumulatedCounts(segment-1).counts[i]),
  'Each segment adds new non-negative Poisson events to the existing projections')
}
assert.deepEqual([0,110,220].map(fluorine18Remaining),[1,.5,.25])
assert.deepEqual(PET_MODEL_EVENTS.map(e=>fitsCoincidenceWindow(e.delayNs,4.5)),[true,false,false])
assert.deepEqual(PET_MODEL_EVENTS.map(e=>fitsCoincidenceWindow(e.delayNs,12)),[true,true,true],
 'A larger time gate also keeps the scattered and accidental examples')
assert.equal(fitsCoincidenceWindow(1,2),true,'Width represents the full centered time window')
assert(collimatorAcceptance(7,50)<collimatorAcceptance(7,10))
assert.equal(collimatorAcceptance(0,50),1)
const open=collimatedProfile(object,0), narrow=collimatedProfile(object,55)
const profileTotal=values=>values.reduce((a,b)=>a+b,0)
const valley=values=>values[32]/Math.max(...values)
assert(profileTotal(narrow)<profileTotal(open),'Directional selection trades away actual modeled counts')
assert(valley(narrow)<valley(open),'A tighter directional selection separates both target peaks on the same object')
for(const chapter of Object.values(TRILOGY)){
 let s=initializeTrilogy(freshState('f'),chapter,'course-quiz')
 s=startTrilogyQuiz(s,chapter)
 assert.deepEqual(trilogyQuizContent(s,chapter),chapter.quiz,'New quizzes freeze current course content')
 const changed={...chapter,quiz:chapter.quiz.map(q=>({...q,answer:(q.answer+1)%q.options.length}))}
 assert.deepEqual(trilogyQuizContent(s,changed),chapter.quiz,'A later content edit cannot regrade an ongoing quiz')
 const legacy={...chapter,quiz:TRILOGY_LEGACY_QUIZ[chapter.id]}
 const oldStarted=startTrilogyQuiz(initializeTrilogy(freshState('f'),legacy,'course-quiz-legacy'),legacy)
 let old=patchTrilogy(oldStarted,chapter.id,{quizContent:undefined})
 assert.deepEqual(trilogyQuizContent(old,chapter),TRILOGY_LEGACY_QUIZ[chapter.id])
 for(let i=0;i<5;i++){
  const p=trilogyProgress(old,chapter.id),row=p.quiz.questions[p.quiz.index]
  old=answerTrilogyQuiz(old,chapter,trilogyQuizContent(old,chapter)[row.question].answer)
  old=nextTrilogyQuiz(old,chapter)
 }
 assert.equal(trilogyProgress(old,chapter.id).quiz.grade,'S','Old saved questions use their old answers')
 const once=structuredClone(old); assert.deepEqual(nextTrilogyQuiz(old,chapter),once,'Assessment reward stays idempotent')
}
console.log('PASS same-object SPECT, accumulated counts, collimation and old/new assessment content')
