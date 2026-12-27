let opening
async function open(tabId) {
  const panel = chrome.runtime.getURL('call.html')
  const existing = (await chrome.runtime.getContexts({contextTypes:['TAB']}))
    .find(c => c.documentUrl?.startsWith(panel))
  if (existing) return chrome.windows.update(existing.windowId, {focused:true})
  await chrome.windows.create({url: panel + '?tab=' + tabId, type:'popup', width:390, height:680})
}
function launch(tabId) {
  opening ??= open(tabId).finally(() => { opening = null })
}
chrome.action.onClicked.addListener(tab => launch(tab.id))
chrome.runtime.onMessage.addListener((msg, sender) => {
  if (msg.type === 'open' && sender.tab && sender.frameId === 0) launch(sender.tab.id)
})
