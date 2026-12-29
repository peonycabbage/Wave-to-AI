const palettes = {
  lavender: 'Lavender', blush: 'Blush pink', peach: 'Peach',
  mint: 'Mint green', sky: 'Sky blue', dark: 'Dark mode'
}
const dialog = document.querySelector('#themes')
function applyTheme(value) {
  const theme = Object.hasOwn(palettes, value) ? value : 'lavender'
  document.documentElement.dataset.theme = theme
  if (dialog) dialog.querySelector('input[value="' + theme + '"]').checked = true
}
if (dialog) {
  document.querySelector('#settings').onclick = () => dialog.showModal()
  for (const [value,name] of Object.entries(palettes)) {
    const label = document.createElement('label')
    const radio = document.createElement('input')
    radio.type = 'radio'
    radio.name = 'theme'
    radio.value = value
    radio.onchange = () => {
      applyTheme(value)
      chrome.storage.local.set({theme:value})
    }
    label.append(radio,name)
    document.querySelector('#choices').append(label)
  }
}
chrome.storage.onChanged.addListener((changes,area) => {
  if (area === 'local' && changes.theme) applyTheme(changes.theme.newValue)
})
chrome.storage.local.get({theme:'lavender'}).then(({theme}) => applyTheme(theme))
