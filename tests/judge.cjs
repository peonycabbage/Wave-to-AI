// Offline: intercept the reserved HTTPS host, never call a provider.
const {chromium}=require('playwright')
const {mkdtempSync,rmSync,readdirSync,readFileSync}=require('node:fs')
const {execFileSync}=require('node:child_process')
const assert=require('node:assert/strict')
const {randomBytes}=require('node:crypto')
async function run(){
 const {judgeGate}=await import('../server/judge.mjs')
 const root=mkdtempSync(require('node:path').resolve('test-results/judge-'))
 const env={PUBLIC_HOST:'wave.invalid',JUDGE_TOKEN_SECRET:randomBytes(32).toString('base64url'),
   JUDGE_ACCESS_CODE:'Example-Test-Only',JUDGE_EXPIRES_AT:new Date(Date.now()+3600000).toISOString(),
   EXTENSION_ID:'icohloggoddekmmoblfdncpbgmaflpkc'}
 const origin='chrome-extension://'+env.EXTENSION_ID
 let gate=judgeGate(env)
 function request(url,headers={},method='POST'){
   const response={setHeader(){},writeHead(status){this.status=status},end(body){this.body=body||''}}
   const allowed=gate({method,url,headers:{host:env.PUBLIC_HOST,origin,'x-forwarded-proto':'https',...headers}},response)
   return allowed?{status:204,body:''}:response
 }
 try{
   execFileSync(process.platform==='win32'?'tar.exe':'bsdtar',['-xf','test-results/Wave-at-AI.zip','-C',root])
   const path=root+'/extension'
   const files=readdirSync(root,{recursive:true})
   assert.ok(!files.some(f=>/check\.|\.env|\.log|\.mp4|\.webm|server[\\/]|\.pem|\.key/.test(f)))
   const manifest=JSON.parse(readFileSync(path+'/manifest.json'))
   assert.ok(!JSON.stringify(manifest).includes('127.0.0.1'))
   assert.throws(()=>judgeGate({...env,JUDGE_ACCESS_CODE:''}))
   for(const endpoint of ['/session','/batch','/batch/health','/health','/auth/check']){
     assert.equal(request(endpoint).status,401)
     assert.equal(request(endpoint,{origin:'https://muse.ai'}).status,403)
     assert.equal(request(endpoint,{'x-forwarded-proto':'http'}).status,403)
   }
   for(let i=0;i<12;i++) assert.equal(request('/auth',{'x-wave-code':'wrong'}).status,401)
   assert.equal(request('/auth').status,429)
   gate=judgeGate(env)
   const {token}=JSON.parse(request('/auth',{'x-wave-code':'  example-test-only  '}).body)
   const auth={authorization:'Bearer '+token}
   assert.equal(request('/session',auth).status,204)
   assert.equal(request('/batch',auth).status,204)
   gate=judgeGate(env,()=>Date.parse(env.JUDGE_EXPIRES_AT))
   assert.equal(request('/session',auth).status,401)
   gate=judgeGate({...env,JUDGE_ACCESS_CODE:'rotated-example'})
   assert.equal(request('/batch',auth).status,401)
   console.log('Origin, HTTPS, protected routes, throttling, expiry and rotation passed')
   for(const stage of ['fresh','restart','revoked']){
     gate=judgeGate(stage==='revoked'?{...env,JUDGE_TOKEN_SECRET:randomBytes(32).toString('base64url')}:env)
     const ctx=await chromium.launchPersistentContext(root+'/profile',{channel:'chrome',headless:true,
       ignoreDefaultArgs:['--disable-extensions'],args:['--enable-unsafe-extension-debugging']})
     try{
       const cdp=await ctx.browser().newBrowserCDPSession()
       const {id}=await cdp.send('Extensions.loadUnpacked',{path})
       assert.equal(id,env.EXTENSION_ID)
       const page=await ctx.newPage()
       const net=await ctx.newCDPSession(page)
       await net.send('Fetch.enable',{patterns:[{urlPattern:'https://wave.invalid/*'}]})
       net.on('Fetch.requestPaused',async({requestId,request:req})=>{
         const headers=Object.fromEntries(Object.entries(req.headers).map(([k,v])=>[k.toLowerCase(),v]))
         const result=request(new URL(req.url).pathname,{...headers,origin:headers.origin||''},req.method)
         await net.send('Fetch.fulfillRequest',{requestId,responseCode:result.status,
           responseHeaders:[{name:'Content-Type',value:'application/json'}],body:Buffer.from(result.body).toString('base64')})
       })
       page.setDefaultTimeout(5000)
       await page.goto(origin+'/call.html')
       if(stage==='fresh'){
         await page.fill('#code','wrong')
         await page.press('#code','Enter')
         await page.getByText('Incorrect or expired code.').waitFor()
         assert.equal(await page.locator('main').isVisible(),false)
         await page.fill('#code','  eXample-test-only  ')
         await page.press('#code','Enter')
       }
       if(stage==='revoked'){
         await page.getByText('Please enter your code again.').waitFor()
         assert.equal(await page.locator('main').isVisible(),false)
       }else{
         await page.locator('main').waitFor()
         if(stage==='fresh'){
           await page.click('#settings')
           await page.click('#demo summary')
           const bytes=await page.evaluate(async()=>{
             const canvas=document.createElement('canvas')
             const stream=canvas.captureStream(10)
             const recorder=new MediaRecorder(stream,{mimeType:'video/webm'})
             const data=new Promise(resolve=>recorder.ondataavailable=e=>resolve(e.data))
             recorder.start()
             for(let i=0;i<8;i++){
               canvas.getContext('2d').fillRect(i*10,0,10,100)
               stream.getVideoTracks()[0].requestFrame()
               await new Promise(resolve=>setTimeout(resolve,90))
             }
             recorder.stop()
             stream.getTracks().forEach(track=>track.stop())
             return Array.from(new Uint8Array(await (await data).arrayBuffer()))
           })
           assert.ok(bytes.length>100,'Expected a recorded WebM fixture')
           await page.setInputFiles('#clip',{name:'fixture.webm',mimeType:'video/webm',buffer:Buffer.from(bytes)})
           await page.evaluate(()=>document.querySelector('#playback').play())
           await page.click('#themes button[aria-label="Close settings"]')
           await page.waitForFunction(()=>!document.querySelector('#playback').hasAttribute('src'))
           assert.equal(await page.inputValue('#clip'),'')
           assert.equal(await page.evaluate(()=>document.querySelector('#video').srcObject),null)
         }
         assert.equal(await page.evaluate(async()=> (await (await import('./broker.js')).broker('/health',{})).status),204)
       }
       console.log(stage,'passed')
     }finally{await ctx.close()}
   }
 }finally{rmSync(root,{recursive:true,force:true})}
}
run().catch(e=>{console.error(e.message.slice(0,200));process.exitCode=1})
