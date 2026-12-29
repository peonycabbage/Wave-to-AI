import assert from 'node:assert/strict'
import {createSignDetector} from '../extension/detect.js'

const detector = createSignDetector()
const pose = (finger=0, wrist=0) => [Array.from({length:21},(_,i)=>({
  x:.4+wrist+(i===8?finger:0), y:.5+(i===9?.1:0)
}))]
const events=[]
function sample(hands,time) {
  const event=detector.update(hands,time)
  if(event) events.push(event)
}
for(let t=0;t<2000;t+=70) sample([],t)
sample(pose(),2000)
sample([],2070)
assert.deepEqual(events,[],'one-frame false detection')
sample(pose(),2200)
sample(pose(),2270)
for(let t=2340;t<5000;t+=70) sample(pose(.001),t)
assert.deepEqual(events,['start','end'],'held shape transmits once without idle repeats')
sample(pose(.012),5000)
sample(pose(.012),5070)
sample([],6420)
assert.deepEqual(events,['start','end','start','end'],'subtle finger-only answer')
sample([],6500)
sample(pose(),6600)
sample(pose(),6670)
for(let t=6740;t<37000;t+=70) {
  if(t>12000 && t<13000) sample([],t)
  else sample(pose(.02*Math.sin(t/200)),t)
}
sample([],38500)
assert.deepEqual(events,['start','end','start','end','start','end'],'continuous fingerspelling with natural pause')
console.log('Idle, brief, held, subtle, consecutive and long turns OK')

for (const stable of [true,false]) {
  const d=createSignDetector()
  d.update(pose(),0)
  assert.equal(d.update(pose(),70),'start')
  for(let t=140;t<=1120;t+=70) assert.equal(d.update([],t,stable),undefined)
  assert.equal(d.update([],1190,stable),stable?'end':undefined)
  if(!stable) assert.equal(d.update([],1420,false),'end')
}
const held=createSignDetector()
held.update(pose(),0)
held.update(pose(),70)
assert.equal(held.update(pose(),1200,true),undefined)
assert.equal(held.update(pose(),1420,true),'end')
console.log('Early boundary requires stable text and sustained absence; visible holds keep full pause')
