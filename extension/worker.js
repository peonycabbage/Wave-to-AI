function openPanel(tabId) {
  // Call synchronously within Chrome's trusted toolbar/content-script gesture.
  return chrome.sidePanel.open({tabId})
}
chrome.action.onClicked.addListener(tab => openPanel(tab.id))
chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (msg.type !== 'open' || !sender.tab || sender.frameId !== 0) return
  openPanel(sender.tab.id).then(() => reply(true), () => reply(false))
  return true
})
