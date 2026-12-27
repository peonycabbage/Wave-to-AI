// Isolated content-script world. Never inspect chat history.
const sites = {
  'muse.ai': ['Muse', 'textarea[placeholder="Message" i], [contenteditable="true"]:has(> p[data-placeholder="Message" i]), [contenteditable="true"]:is([data-placeholder="Message" i],[aria-label="Message" i],[aria-placeholder="Message" i]), main [contenteditable="true"][role="textbox"]'],
  'chatgpt.com': ['ChatGPT', '#prompt-textarea'],
  'gemini.google.com': ['Gemini', 'rich-textarea .ql-editor[contenteditable="true"],.ql-editor[aria-label*="prompt" i]'],
  'claude.ai': ['Claude', '[data-testid="chat-input"][contenteditable="true"],div.ProseMirror[contenteditable="true"]']
}
const site = sites[location.hostname]
function unique(selector) {
  const matches = [...document.querySelectorAll(selector)].filter(el => (el.checkVisibility?.() ?? true) &&
    el.getClientRects().length && !el.disabled && !el.readOnly && el.getAttribute('aria-disabled') !== 'true')
  return matches.length === 1 ? matches[0] : null
}
function editor() {
  if (!site) return null
  const exact = unique(site[1])
  if (exact || site[0] !== 'Muse') return exact
  // Muse may render Message as a sibling overlay rather than a placeholder.
  return unique('input[placeholder="Message" i], textarea[aria-label="Message" i], [contenteditable="plaintext-only"][aria-label="Message" i], [contenteditable="true"].ProseMirror, [contenteditable="true"][data-lexical-editor="true"]')
}
const read = el => (el.value ?? el.innerText).trim()
const handled = new Set()
let previous
async function insert({id, text, session: expected}) {
  if (!id || handled.has(id)) return 'Already handled.'
  handled.add(id)
  const el = editor()
  if (!el) return 'Open a chat first. Your translation is below.'
  const before = read(el)
  if (before && (previous?.editor !== el || previous.session !== expected || previous.text !== before))
    return 'Draft preserved. Copy the translation below or clear your draft before signing.'
  if (before) text = before + ' ' + text
  el.focus()
  if (el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement) {
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value').set.call(el, text)
    el.dispatchEvent(new InputEvent('input',{bubbles:true,data:text,inputType:'insertText'}))
  } else if (el.isContentEditable) {
    const selection = getSelection()
    selection.selectAllChildren(el)
    document.execCommand('insertText', false, text)
  }
  if (read(el) !== text) return 'Check the chat field. Nothing was sent.'
  previous = {editor:el, text, session:expected}
  return 'Added to ' + site[0] + '. Review and send there.'
}
