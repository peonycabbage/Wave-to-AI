const host = document.createElement('div')
const shadow = host.attachShadow({mode:'closed'})
shadow.innerHTML = `<style>
button{position:fixed;bottom:96px;right:20px;z-index:2147483646;display:grid;place-items:center;
background:#8861d0;color:white;border:2px solid #fff9;border-radius:50%;width:56px;height:56px;
box-shadow:0 6px 22px #4e26854d;cursor:pointer}
button:hover{background:#734abf}button:focus-visible{outline:4px solid #c5a6ff}
</style><button aria-label="Open Wave at AI" title="Sign with Wave at AI"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="2" y="5" width="13" height="14" rx="4"/><path d="M15 10l7-4v12l-7-4z"/></svg></button>`
host.dataset.waveToAi = chrome.runtime.id
for (const old of document.documentElement.querySelectorAll(':scope > div[data-wave-to-ai]')) {
  if (old.dataset.waveToAi === chrome.runtime.id && !old.childNodes.length) old.remove()
}
shadow.querySelector('button').onclick = event => {
  if (!event.isTrusted) return
  chrome.runtime.sendMessage({type:'open'}).then(ok => {
    if (!ok) shadow.querySelector('button').title = 'Open Wave using the Chrome toolbar'
  })
}
document.documentElement.append(host)
let session = crypto.randomUUID()
let route = location.pathname
function checkRoute() {
  if (route !== location.pathname) {
    route = location.pathname
    session = crypto.randomUUID()
  }
}
chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (sender.id !== chrome.runtime.id || (sender.url && sender.url.split(/[?#]/)[0] !== chrome.runtime.getURL('call.html'))) return
  checkRoute()
  if (msg.type === 'probe') reply({site:site[0],ready:!!editor(),session})
  if (msg.type === 'submit' && msg.session === session) return reply(submit(msg.id,session))
  if (msg.type === 'insert' && msg.session === session) {
    let inserted
    const respond = result => reply(msg.timed ? {result,inserted} : result)
    insert(msg,()=>{ inserted = performance.timeOrigin + performance.now() })
      .then(respond, () => respond('Chat unavailable.'))
    return true
  }
})
// A new tab may have been probed before this listener existed.
chrome.runtime.sendMessage({type:'adapter-loaded'}).catch(()=>{})
