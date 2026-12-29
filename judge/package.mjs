import {readFileSync,writeFileSync,mkdirSync,mkdtempSync,rmSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {resolve} from 'node:path'

const origin=process.argv[2]
if(!/^https:\/\/[a-z0-9.-]+\.[a-z]{2,}$/.test(origin)||new URL(origin).origin!==origin)
  throw Error('Supply the exact HTTPS origin without a trailing slash')
const preview=origin==='https://wave.invalid'
if(!preview && !origin.endsWith('.up.railway.app')) throw Error('Review the hosting domain before packaging')
const read=f=>readFileSync(f,'utf8')
const key=read('judge/public.txt').trim()
const id=createHash('sha256').update(Buffer.from(key,'base64')).digest('hex').slice(0,32)
  .replace(/./g,c=>String.fromCharCode(97+parseInt(c,16)))
const manifest=JSON.parse(read('extension/manifest.json'))
manifest.key=key
manifest.host_permissions=manifest.host_permissions.map(p=>p==='http://127.0.0.1/*'?origin+'/*':p)
manifest.content_security_policy.extension_pages=manifest.content_security_policy.extension_pages.replace('http://127.0.0.1:8791',origin)
const output=resolve(preview?'test-results':'dist')
mkdirSync(output,{recursive:true})
const root=mkdtempSync(output+'/package-')
const zip=root+'/Wave-at-AI.zip'
const dest=root+'/extension/'
try {
  mkdirSync(dest+'vision',{recursive:true})
  const files='adapters.js batch.js button.js call.js detect.js icon128.png icon16.png icon32.png icon48.png live.js mascot.svg permission.html permission.js recorder.js theme.js worker.js vision/LICENSE vision/NOTICE vision/hand_landmarker.task vision/vision_bundle.mjs vision/vision_wasm_internal.js vision/vision_wasm_internal.wasm'
  for(const file of files.split(' '))writeFileSync(dest+file,readFileSync('extension/'+file))
  writeFileSync(dest+'manifest.json',JSON.stringify(manifest,null,2))
  writeFileSync(dest+'broker.js',read('judge/broker.js').replace('__ORIGIN__',origin))
  writeFileSync(dest+'entry.js',"import {unlock} from './broker.js'; unlock()")
  writeFileSync(dest+'call.css',read('extension/call.css')+'\n'+read('judge/welcome.css'))
  const html=read('extension/call.html').replace('<body><main>','<body>'+read('judge/welcome.html')+'<main hidden>').replace('src="call.js"','src="entry.js"')
  if(!html.includes('<main hidden>')||!html.includes('src="entry.js"'))throw Error('Missing access screen')
  writeFileSync(dest+'call.html',html)
  writeFileSync(root+'/INSTALL.txt',(preview?'OFFLINE TEST ONLY - NOT FOR DISTRIBUTION\n':'')+read('judge/INSTALL.txt'))
  writeFileSync(root+'/LICENSE',read('LICENSE'))
  writeFileSync(root+'/NOTICE.md',read('NOTICE.md'))
  execFileSync(process.platform==='win32'?'tar.exe':'bsdtar',['-a','-cf',zip,'extension','INSTALL.txt','NOTICE.md','LICENSE'],{cwd:root})
  writeFileSync(output+'/Wave-at-AI.zip',readFileSync(zip))
  console.log(preview?'Offline preview':'Judge build',origin,'EXTENSION_ID='+id)
} finally {rmSync(root,{recursive:true,force:true})}
