import assert from 'node:assert/strict'
import {translateSignSpeak} from '../server/translate.mjs'

async function translate(final) {
  const calls=[]
  const result=await translateSignSpeak({bytes:Buffer.from('fixture'),mimeType:'video/mp4',
    key:'mock',clientSignal:new AbortController().signal,pollMs:1,
    fetcher:async(url,options)=>{
      calls.push(options.method||'GET')
      const status=['queued','in_progress'][calls.length-1]
      return Response.json({id:'slrtx_test',...(status?{status}:final)})
    }})
  assert.deepEqual(calls,['POST','GET','GET'])
  return result.text
}
assert.equal(await translate({status:'completed',text:' Hello '}),'Hello')
assert.equal(await translate({status:'completed',text:'  '}),'')
await assert.rejects(translate({status:'completed'}),/no text field/)
await assert.rejects(translate({status:'failed'}),/translation failed/)
await assert.rejects(translate({status:'failed',error:{code:'quota_exceeded'}}),e=>e.status===429)
console.log('Batch polling, valid, blank, malformed, failed and quota responses OK')

const abort = new AbortController()
const methods = []
await assert.rejects(translateSignSpeak({
  bytes:Buffer.from('fixture'),mimeType:'video/mp4',key:'mock',clientSignal:abort.signal,pollMs:5,
  fetcher:async(url,options)=>{
    methods.push(url.endsWith('/cancel')?'cancel':options.method||'GET')
    if(methods.length===1)setTimeout(()=>abort.abort(),0)
    return Response.json({id:'slrtx_pending',status:'queued'})
  }
}),{name:'AbortError'})
assert.deepEqual(methods,['POST','cancel'])
console.log('Pending provider job cancelled once without resubmission')
