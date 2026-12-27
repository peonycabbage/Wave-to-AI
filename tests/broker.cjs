const {spawn}=require('node:child_process')
const assert=require('node:assert/strict')
const {once}=require('node:events')
const {chromium}=require('playwright')
async function run(){
 const ctx=await chromium.launchPersistentContext('',{channel:'chrome',headless:true,ignoreDefaultArgs:['--disable-extensions'],args:['--enable-unsafe-extension-debugging']})
 let proc
 try{
  const cdp=await ctx.browser().newBrowserCDPSession()
  const {id}=await cdp.send('Extensions.loadUnpacked',{path:require('node:path').resolve('extension')})
  proc=spawn(process.execPath,['server/start.mjs'],{env:{...process.env,EXTENSION_ID:id,SIGN_SPEAK_API_KEY:'',FREE_LIVE_CONFIRMED:'no'},stdio:['ignore','pipe','inherit']})
  await Promise.race([once(proc.stdout,'data'),once(proc,'exit').then(()=>{throw Error('Broker port occupied')})])
  const url='http://127.0.0.1:8791/session'
  const response=await fetch(url,{method:'POST',headers:{Origin:'https://muse.ai'}})
  assert.equal(response.status,403)
  const p=await ctx.newPage()
  await p.goto('chrome-extension://'+id+'/call.html?tab=999999')
  await p.getByText('Unavailable',{exact:true}).waitFor({timeout:4000})
  const result=await p.evaluate(async url=>{const r=await fetch(url,{method:'POST'});return [r.status,(await r.json()).error]},url)
  assert.equal(result[0],403)
  assert.match(result[1],/Live is off/)
  console.log('Unsupported tab, origin restriction and zero-cost default OK')
 }finally{proc?.kill();await ctx.close()}
}
run().catch(e=>{console.error(e.message);process.exitCode=1})
