// Synthetic colour markers only; never opens a webcam or contacts Sign-Speak.
const {chromium}=require('playwright')
const {spawnSync}=require('node:child_process')
const assert=require('node:assert/strict')
const fs=require('node:fs')
async function run(){
 const browser=await chromium.launch({channel:'chrome'})
 let bytes
 try {
   const page=await browser.newPage()
   const source=fs.readFileSync('extension/recorder.js','utf8')
   bytes=await page.evaluate(async source=>{
     const {preRoll}=await import(URL.createObjectURL(new Blob([source],{type:'text/javascript'})))
     const canvas=document.createElement('canvas')
     canvas.width=960;canvas.height=600
     const ctx=canvas.getContext('2d')
     const stream=canvas.captureStream(15)
     const wait=ms=>new Promise(r=>setTimeout(r,ms))
     let color='black',i=0
     const frames=setInterval(()=>{
       ctx.fillStyle=color;ctx.fillRect(0,0,960,600)
       ctx.fillStyle='white';ctx.fillRect(++i,0,10,10)
     },33)
     const take=preRoll(stream)
     await wait(1000)
     color='red' // sign starts before the detector confirms
     await wait(220)
     const clip=take(true)
     color='lime'
     await wait(900)
     color='blue'
     await wait(1350)
     clip.stop(true)
     const blob=await clip.video
     clearInterval(frames)
     stream.getTracks().forEach(t=>t.stop())
     return Array.from(new Uint8Array(await blob.arrayBuffer()))
   },source)
 } finally {await browser.close()}
 const raw=Buffer.from(bytes)
 const {normalizeVideo}=await import('../server/normalize.mjs')
 const mp4=await normalizeVideo(raw,'video/webm',new AbortController().signal)
 for(const data of [raw,mp4]){
   const result=spawnSync(process.env.FFMPEG_BIN||'ffmpeg',['-hide_banner','-i','pipe:0','-vf','scale=1:1,showinfo','-fps_mode','passthrough','-pix_fmt','rgb24','-f','rawvideo','pipe:1'],{input:data,windowsHide:true})
   assert.equal(result.status,0)
   const info=result.stderr.toString()
   const frames=result.stdout.length/3, colors=[]
   for(let i=0;i<frames;i++){
     const rgb=Array.from(result.stdout.subarray(3*i,3*i+3))
     const max=Math.max(...rgb)
     const color=max<100?'idle':['begin','middle','end'][rgb.indexOf(max)]
     if(colors.at(-1)!==color) colors.push(color)
   }
   const video=info.match(/Video: [^\n]+/)[0]
   const times=Array.from(info.matchAll(/pts_time:\s*([\d.]+)/g),m=>Number(m[1]))
   const fps=(frames-1)/(times.at(-1)-times[0])
   console.log(data===raw?'WebM':'MP4',video.split(',')[0],video.match(/960x600/)?.[0],{bytes:data.length,frames,fps,seconds:frames/fps,colors})
   assert.deepEqual(colors,['idle','begin','middle','end'])
 }
}
run().catch(e=>{console.error(e.message);process.exitCode=1})
