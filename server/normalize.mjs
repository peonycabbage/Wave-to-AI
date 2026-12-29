import { execFile } from 'node:child_process'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'
const ffmpegPath = process.env.FFMPEG_BIN || 'ffmpeg'
import { AppError } from './http.mjs'

const exec = promisify(execFile)

export async function checkEncoder() {
  try {
    const {stdout} = await exec(ffmpegPath,['-hide_banner','-encoders'],{windowsHide:true,timeout:4000})
    if (/\blibx264\b/.test(stdout)) return
  } catch { /* Do not expose local paths. */ }
  throw new AppError(503,'Batch requires FFmpeg with H.264 support on the broker.')
}

export async function normalizeVideo(bytes, mimeType, signal) {
  if (!ffmpegPath) throw new AppError(503, 'Video conversion is unavailable on this server.')
  signal.throwIfAborted()
  const directory = await mkdtemp(join(tmpdir(), 'wave-at-ai-video-'))
  try {
    const input = join(directory, 'input')
    const output = join(directory, 'video.mp4')
    await writeFile(input, bytes, { signal })
    const diagnostics = process.env.BATCH_DIAGNOSTICS === 'yes'
    const {stderr} = await exec(ffmpegPath, [
      '-nostdin', '-hide_banner', '-loglevel', diagnostics ? 'info' : 'error', '-xerror',
      '-protocol_whitelist', 'file,pipe', '-threads', '2', '-max_pixels', '8294400',
      '-f', mimeType === 'video/webm' ? 'matroska' : 'mov', '-i', input,
      '-map', '0:v:0', '-an', '-sn', '-dn', '-map_metadata', '-1', '-t', '21',
      '-vf', "scale=w='min(960,iw)':h='min(960,ih)':force_original_aspect_ratio=decrease:force_divisible_by=2,fps=24",
      '-c:v', 'libx264', '-threads', '2', '-preset', 'fast', '-crf', '21',
      '-maxrate', '1400k', '-bufsize', '800k', '-pix_fmt', 'yuv420p',
      '-movflags', '+faststart', output,
    ], { signal, timeout: 15000, windowsHide: true, maxBuffer: 128 * 1024 })
    const mp4 = await readFile(output, { signal })
    if (diagnostics) {
      // Only numeric metadata. Never print raw FFmpeg output, filenames or video.
      const frames = Number([...stderr.matchAll(/frame=\s*(\d+)/g)].at(-1)?.[1])
      const dimensions = [...stderr.matchAll(/Video: [^\n]*? (\d{2,5})x(\d{2,5})/g)]
        .map(m=>[Number(m[1]),Number(m[2])])
      console.log('Batch conversion:',{inputBytes:bytes.length,outputBytes:mp4.length,dimensions,frames,fps:24,seconds:frames/24})
    }
    return mp4
  } catch (error) {
    signal.throwIfAborted()
    if (error.code === 'ENOENT') {
      throw new AppError(503, 'Video conversion is unavailable on this server.', { cause: error })
    }
    if (error.killed) throw new AppError(504, 'Video conversion took too long. Try a shorter recording.', { cause: error })
    throw new AppError(422, 'The browser recording could not be decoded. Try recording again.', { cause: error })
  } finally {
    await rm(directory, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 })
  }
}
