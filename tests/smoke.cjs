async function panelClient(cdp,origin){
 const {targetInfos}=await cdp.send('Target.getTargets')
 const {targetId}=targetInfos.find(t=>t.url===origin+'/call.html')
 const {sessionId}=await cdp.send('Target.attachToTarget',{targetId,flatten:false})
 let id=0
 return async (fn)=>{
  const seq=++id
  return new Promise((resolve,reject)=>{
    const handler=e=>{
      if(e.sessionId!==sessionId)return
      const msg=JSON.parse(e.message)
      if(msg.id!==seq)return
      cdp.off('Target.receivedMessageFromTarget',handler)
      if(msg.result?.exceptionDetails||msg.error)reject(Error(JSON.stringify(msg.result?.exceptionDetails||msg.error).slice(0,200)))
      else resolve(msg.result.result.value)
    }
    cdp.on('Target.receivedMessageFromTarget',handler)
    cdp.send('Target.sendMessageToTarget',{sessionId,message:JSON.stringify({id:seq,method:'Runtime.evaluate',params:{expression:'('+fn.toString()+')()',awaitPromise:true,returnByValue:true}})}).catch(reject)
  })
 }
}
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const path=require('node:path').resolve('extension')
const fixtures={
  'muse.ai':'<input placeholder="Search"><textarea placeholder="Message"></textarea>',
  'chatgpt.com':'<input placeholder="Search"><footer><div class="ProseMirror" contenteditable="true" aria-label="Ask ChatGPT"></div></footer>',
  'gemini.google.com':'<rich-textarea><div class="ql-editor" contenteditable="true"></div></rich-textarea>',
  'claude.ai':'<div class="ProseMirror" contenteditable="true"></div>'
}
async function run(){
 const ctx=await chromium.launchPersistentContext('',{channel:'chrome',ignoreDefaultArgs:['--disable-extensions'],headless:true,args:[
   '--enable-unsafe-extension-debugging','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'
 ]})
 try {
  const cdp=await ctx.browser().newBrowserCDPSession()
  const {id}=await cdp.send('Extensions.loadUnpacked',{path})
  const origin='chrome-extension://'+id
  await new Promise(r=>setTimeout(r,500)); const p=await ctx.newPage()
  ctx.on('page',page=>{page.on('pageerror',e=>console.log('page error:', e.message));page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,120))})})
  await ctx.route('http://127.0.0.1:8791/**',r=>r.abort())
  await ctx.route('https://**',route=>{
    const host=new URL(route.request().url()).hostname
    if(!fixtures[host]) return route.abort()
    return route.fulfill({contentType:'text/html',body:'<style>textarea,div[contenteditable]{width:350px;min-height:50px}</style>'+fixtures[host]+'<button aria-label="Send message" type="submit" '+(host==='chatgpt.com'?'':'data-testid="send-button"')+' onclick="window.sent=(window.sent||0)+1;const e=document.querySelector(&quot;textarea,[contenteditable=true]&quot;);(window.messages??=[]).push(e.value??e.innerText);if(e.tagName===&quot;TEXTAREA&quot;)e.value=&quot;&quot;;else e.textContent=&quot;&quot;">Send</button>'})
  })
  await p.goto('https://muse.ai/')
  await p.waitForTimeout(500)
  await p.evaluate(()=>{window.delayed=document.querySelector('textarea');window.delayed.remove()})
  const count=ctx.pages().length
  const {width,height}=p.viewportSize()
  await p.mouse.click(width-48,height-124)
  await p.waitForTimeout(900)
  assert.equal(ctx.pages().length,count)
  assert.equal(await ctx.serviceWorkers()[0].evaluate(async()=> (await chrome.runtime.getContexts({contextTypes:['SIDE_PANEL']})).length),1)
  const evaluate=await panelClient(cdp,origin)
  assert.ok(await evaluate(()=>!document.querySelector('textarea') &&
    document.querySelector('section + #subtitle[aria-live="polite"]') &&
    document.querySelector('main > :last-child').id==='settings' &&
    document.querySelector('#start').nextElementSibling.nextElementSibling.id==='welcome'))
  const welcomeVisible=async()=>{
    const [idle,shortcuts]=await evaluate(()=>['welcome','shortcuts'].map(id=>document.getElementById(id).getClientRects().length>0))
    assert.equal(shortcuts,!idle)
    return idle
  }
  assert.ok(await evaluate(()=>parseFloat(getComputedStyle(document.querySelector('#subtitle')).fontSize)>19 &&
    document.querySelector('#shortcuts .platforms').isEqualNode(document.querySelector('#welcome .platforms'))))
  async function wait(fn){
    for(let i=0;i<150;i++){
      if(await evaluate(fn))return
      await p.waitForTimeout(100)
    }
    throw Error('Panel timeout: '+fn+' '+await evaluate(()=>document.getElementById('info').textContent))
  }
  const cameraLabel=()=>evaluate(()=>document.getElementById('start').textContent)
  await wait(()=>!document.getElementById('start').disabled)
  assert.equal(await cameraLabel(),'Start camera')
  assert.ok(await evaluate(()=>!document.querySelector('video').srcObject))
  await evaluate(()=>document.getElementById('start').click())
  await wait(()=>document.querySelector('video').srcObject?.getVideoTracks()[0]?.readyState==='live')
  assert.equal(await p.locator('textarea').count(),0)
  await evaluate(()=>{
    window.firstTrack=document.querySelector('video').srcObject.getVideoTracks()[0]
    // Chrome side-panel targets may bypass Playwright's page routes.
    const original=window.fetch
    window.fetch=(url,options)=>String(url).startsWith('chrome-extension:') ?
      original(url,options) : Promise.reject(Error('offline'))
  })
  await p.evaluate(()=>document.body.append(window.delayed))
  await wait(()=>document.getElementById('status').textContent==='Preview only')
  assert.equal(await welcomeVisible(),false)
  assert.ok(await evaluate(()=>window.firstTrack===document.querySelector('video').srcObject.getVideoTracks()[0]))
  assert.match(await evaluate(()=>document.getElementById('info').textContent),/8791/)
  assert.ok(await evaluate(()=>document.querySelector('#mode').value==='live' && !document.querySelector('#mode option[value=batch]').disabled && !document.querySelector('#activeMode').textContent))
  assert.equal(await evaluate(()=>document.querySelector('main > label #review').checked),false)
  assert.ok(await evaluate(()=>!document.querySelector('#developer,#demo,#demoNotice') && !!document.querySelector('dialog details summary')))
  assert.equal(await evaluate(()=>document.getElementById('start').textContent),'Reconnect Live')
  assert.ok(await evaluate(()=>!!document.querySelector('video').srcObject && !document.querySelector('#insert,#auto')))
  await evaluate(()=>{window.track=document.querySelector('video').srcObject.getVideoTracks()[0]})
  console.log('Docked panel, explicit camera start, preview-only state and release OK')
  const field=p.locator('textarea,[contenteditable=true]')
  const value=()=>field.evaluate(el=>(el.value??el.innerText).trim())
  await evaluate(async()=>{
        const {HandLandmarker}=await import('./vision/vision_bundle.mjs')
        let frame=0, turn=0
        HandLandmarker.prototype.detectForVideo=()=>{
          if(!window.moving) return {landmarks:[]}
          return {landmarks:[Array(21).fill({x:0.25+0.12*(frame++%2),y:0.4})]}
        }
        const fetchLocal=window.fetch
        window.fetch=(url,options)=>{
          if(String(url)==='http://127.0.0.1:8791/session') return Promise.resolve(Response.json({secret:'fixture',iceServers:[]}))
          if(String(url).includes('api.sign-speak.com')) return Promise.resolve(new Response('answer',{status:201}))
          if(String(url).endsWith('/batch/health'))return Promise.resolve(new Response(null,{status:204}))
          if(String(url).endsWith('/batch') && options.body.size>0) {
            window.uploads=(window.uploads||0)+1
            if(window.uploads===1)return Promise.resolve(Response.json({text:''}))
            if(window.uploads===3)return Promise.resolve(Response.json({error:'Failed job'},{status:502}))
            if(window.uploads===5)return new Promise((_,reject)=>options.signal.addEventListener('abort',()=>{
              window.cancelled=true
              reject(Error('ended'))
            }))
            return Promise.resolve(Response.json({text:'Batch fixture'}))
          }
          return fetchLocal(url,options)
        }
        class Channel extends EventTarget {
          readyState='open'
          emit(event){this.dispatchEvent(new MessageEvent('message',{data:JSON.stringify(event)}))}
          send(raw){
            const event=JSON.parse(raw)
            if(event.type==='slr.start'){
              turn++
              this.emit({type:'slr.started',client_event_id:event.event_id})
              this.emit({type:'slr.transcript.delta',item_id:String(turn),text:'Interim'})
              if(turn===3) setTimeout(()=>{
                const final={type:'slr.transcript.done',item_id:'3',text:'Signed turn 3'}
                this.emit(final);this.emit(final)
              },400)
            }else{
              const done={type:'slr.transcript.done',item_id:String(turn),text:'Signed turn '+turn}
              this.emit(done);this.emit(done)
            }
          }
          close(){}
        }
        window.RTCPeerConnection=class extends EventTarget {
          iceGatheringState='gathering'
          localDescription={sdp:'a=candidate:fixture'}
          createDataChannel(){return this.channel=new Channel()}
          addTransceiver(){return {sender:{replaceTrack:async()=>{}}}}
          async createOffer(){}
          async setLocalDescription(){}
          async setRemoteDescription(){window.admit=()=>this.channel.emit({type:'session.admitted'})}
          close(){window.peerClosed=true}
        }
      })

  await evaluate(()=>document.getElementById('start').click())
  await wait(()=>!!window.admit)
  const openingChat=ctx.waitForEvent('page')
  await evaluate(()=>document.querySelector('#shortcuts a[href="https://chatgpt.com/"]').click())
  const early=await openingChat
  await wait(()=>document.querySelector('#site').textContent==='ChatGPT')
  assert.equal(await evaluate(()=>document.querySelector('#status').textContent),'Connecting')
  await evaluate(()=>window.admit())
  await wait(()=>document.getElementById('status').textContent==='Ready to sign')
  await p.bringToFront()
  await wait(()=>document.querySelector('#site').textContent==='Muse')
  await early.close()
  assert.equal(await welcomeVisible(),false)
  assert.equal(await evaluate(async()=>{
    const track=document.querySelector('video').srcObject.getVideoTracks()[0]
    document.querySelector('#settings').click()
    document.querySelector('input[value=mint]').click()
    document.querySelector('dialog button').click()
    return document.querySelector('#activeMode').textContent.includes('Live') &&
      document.querySelector('#mode').value==='live' && document.documentElement.dataset.theme==='mint' && track.readyState==='live' &&
      track===document.querySelector('video').srcObject.getVideoTracks()[0] && !window.peerClosed
  }),true)
  const switchChat=async()=>{
    const opened=ctx.waitForEvent('page',{timeout:5000})
    await evaluate(()=>document.querySelector('#shortcuts a[href="https://chatgpt.com/"]').click())
    const chat=await opened
    await wait(()=>document.querySelector('#site').textContent==='ChatGPT' && document.querySelector('#status').textContent==='Ready to sign')
    assert.ok(await evaluate(()=>window.firstTrack===document.querySelector('video').srcObject?.getVideoTracks()[0] && window.firstTrack.readyState==='live'))
    await p.bringToFront()
    await wait(()=>document.querySelector('#site').textContent==='Muse' && document.querySelector('#status').textContent==='Ready to sign')
    await chat.close()
  }
  await switchChat()
  assert.ok(await evaluate(()=>!window.peerClosed))
  for(let i=1;i<=3;i++){
    if(i===3)await evaluate(()=>document.querySelector('#review').click())
    await evaluate(()=>window.moving=true)
    await wait(()=>document.querySelector('#subtitle').textContent==='Interim')
    assert.equal(await p.evaluate(()=>window.sent||0),i-1)
    await p.waitForTimeout(i===1?100:1000)
    await evaluate(()=>window.moving=false)
    if(i===3) await wait(()=>document.getElementById('status').textContent==='Ready for review')
    else await wait(()=>document.getElementById('status').textContent==='Ready to sign')
    assert.equal(await value(),i===3?'Signed turn 3':'')
    assert.equal(await p.evaluate(()=>window.sent),Math.min(i,2))
  }
  assert.equal(await p.locator('input').inputValue(),'')
  await evaluate(()=>{
    const mode=document.querySelector('#mode')
    mode.value='batch'
    mode.dispatchEvent(new Event('change'))
  })
  await wait(()=>document.querySelector('#activeMode').textContent.includes('Batch'))
  await switchChat()
  assert.equal(await welcomeVisible(),false)
  await p.waitForTimeout(1200)
  assert.equal(await evaluate(()=>window.uploads||0),0)
  for(let turn=0;turn<5;turn++){
    await field.fill('')
    await evaluate(()=>window.moving=true)
    await wait(()=>document.querySelector('#status').textContent==='Signing')
    assert.ok(await evaluate(()=>document.querySelector('#mode').disabled))
    await evaluate(()=>window.moving=false)
    if(turn===4){
      await wait(()=>window.uploads===5)
      break
    }
    if(turn%2===0){
      await wait(()=>document.querySelector('#info').textContent.startsWith('No translation'))
      assert.equal(await value(),'')
      assert.equal(await evaluate(()=>document.querySelector('#start').hidden),true)
      continue
    }
    await wait(()=>document.querySelector('#status').dataset.state==='Ready for review')
    assert.equal(await value(),'Batch fixture')
    assert.equal(await evaluate(()=>document.querySelector('video').srcObject.getVideoTracks()[0]===window.firstTrack),true)
  }
  console.log('Batch: empty, success, failed job, success on same camera')
  assert.equal(await evaluate(()=>document.querySelector('#mode').value),'batch')
  await evaluate(()=>document.getElementById('end').click())
  assert.equal(await welcomeVisible(),true)
  assert.equal(await evaluate(()=>document.querySelector('#mode').value),'live')
  assert.deepEqual(await evaluate(()=>Array.from(document.querySelectorAll('#welcome a'),a=>[a.textContent,a.href,a.target])),[
    ['Muse','https://muse.ai/','_blank'],['ChatGPT','https://chatgpt.com/','_blank'],
    ['Gemini','https://gemini.google.com/','_blank'],['Claude','https://claude.ai/','_blank']
  ])
  assert.equal(await evaluate(()=>window.peerClosed),true)
  assert.equal(await evaluate(()=>window.cancelled && window.uploads===5),true)
  assert.equal(await evaluate(()=>window.track===window.firstTrack && window.track.readyState==='ended'),true)
  assert.equal(await evaluate(()=>localStorage.getItem('review')),'true')
  assert.deepEqual(await p.evaluate(()=>window.messages),['Signed turn 1','Signed turn 2'])
  console.log('Two auto sends, review turn, duplicate protection and release OK')
  console.log(await evaluate(()=>performance.getEntriesByType('measure').filter(e=>e.name.startsWith('Wave')).map(e=>[e.name,Math.round(e.duration)])))
  await evaluate(()=>{navigator.mediaDevices.getUserMedia=async()=>{throw new DOMException('Denied','NotAllowedError')};document.getElementById('start').click()})
  await wait(()=>document.getElementById('info').textContent.includes('Camera blocked'))
  assert.equal(await evaluate(()=>document.getElementById('start').textContent),'Allow camera in Chrome')
  const setup=ctx.waitForEvent('page',{timeout:5000})
  await evaluate(()=>{delete navigator.mediaDevices.getUserMedia; document.getElementById('start').click()})
  const grant=await setup
  assert.ok(grant.url().endsWith('/permission.html'))
  await wait(()=>document.querySelector('video').srcObject?.getVideoTracks()[0]?.readyState==='live')
  assert.equal(grant.isClosed(),true)
  assert.ok(await evaluate(()=>!document.getElementById('end').hidden))
  await evaluate(()=>document.querySelector('video').srcObject.getVideoTracks()[0].dispatchEvent(new Event('ended')))
  assert.equal(await cameraLabel(),'Restart camera')
  await evaluate(()=>document.getElementById('start').click())
  await wait(()=>document.querySelector('video').srcObject?.getVideoTracks()[0]?.readyState==='live')
  await evaluate(()=>document.getElementById('end').click())
  assert.equal(await welcomeVisible(),true)
  assert.equal(await cameraLabel(),'Start camera')
  console.log('Permission recovery returned to the original chat with a live camera track')
  for(const host of Object.keys(fixtures)){
    await p.goto('https://'+host+'/')
    await p.waitForTimeout(450)
    await evaluate(async()=>{
      const [tab]=await chrome.tabs.query({currentWindow:true,active:true})
      window.sendDraft=async(id,text,auto=false)=>{
        const {session}=await chrome.tabs.sendMessage(tab.id,{type:'probe'})
        const result=await chrome.tabs.sendMessage(tab.id,{type:'insert',session,id,text,auto})
        return result==='prepared'?chrome.tabs.sendMessage(tab.id,{type:'submit',session,id}):result
      }
    })
    await evaluate(()=>sendDraft('first','Test & one'))
    assert.equal(await value(),'Test & one')
    assert.equal(await evaluate(()=>sendDraft('first','Test & one')),'Already handled.')
    if(host==='chatgpt.com'){
      const probe=()=>evaluate(async()=>{
        const [tab]=await chrome.tabs.query({currentWindow:true,active:true})
        return chrome.tabs.sendMessage(tab.id,{type:'probe'})
      })
      const before=await probe()
      assert.equal(before.ready,true)
      const box=markup=>p.evaluate(html=>{document.querySelector('footer').innerHTML=html},markup)
      const prompt='<div class="ProseMirror" contenteditable="true" data-placeholder="Ask anything"></div>'
      await box(prompt+prompt)
      assert.equal((await probe()).ready,false)
      await box(prompt.replace('true','false'))
      assert.equal((await probe()).ready,false)
      await box(prompt)
      assert.equal((await probe()).ready,true)
      await box('<textarea id="mobile-composer-prompt" name="prompt"></textarea>')
      assert.equal((await probe()).ready,true)
      await p.evaluate(()=>{
        history.pushState({},'','/c/fixture')
        document.querySelector('footer').replaceChildren()
      })
      assert.equal((await probe()).ready,false)
      await p.evaluate(()=>document.querySelector('footer').innerHTML='<div id="prompt-textarea" contenteditable="true"></div>')
      const after=await probe()
      assert.ok(after.ready && after.session!==before.session)
      assert.equal(await p.locator('input').inputValue(),'')
    }
    await field.fill('My edits')
    assert.equal(await evaluate(()=>sendDraft('next','Another')),'Ready for review')
    assert.equal(await value(),'My edits Another')
    assert.equal(await p.evaluate(()=>window.sent),undefined)
    await evaluate(()=>sendDraft('auto-draft','Next',true))
    assert.deepEqual(await p.evaluate(()=>window.messages),['My edits Another Next'])
    await field.fill('')
    await evaluate(()=>sendDraft('empty',' ',true))
    assert.equal(await p.evaluate(()=>window.sent),1)
    await evaluate(()=>sendDraft('auto','Final message',true))
    await evaluate(()=>sendDraft('auto','Final message',true))
    assert.deepEqual(await p.evaluate(()=>window.messages),['My edits Another Next','Final message'])
    console.log(host,'OK')
  }
 }finally{await ctx.close()}
}
run().catch(e=>{console.error(e.message.slice(0,420),e.stack.split('\n').filter(l=>l.includes('smoke')).slice(-2));process.exitCode=1})
