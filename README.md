# Wave at AI
**Your favourite AI. Your language.**

A Chrome Manifest V3 extension for signing in ASL to an existing AI chat. Your assistant answers on its own website using your session. No separate Gemini account, conversational API, hosting, Chrome Web Store payment or app build is needed.

## Install Wave at AI unpacked
1. Open Chrome 116+ on desktop. Visit `chrome://extensions`, enable Developer mode, choose **Load unpacked** and select **extension/**, not this repository or the server folder.
2. Look for the Wave at AI mascot in Chrome's Extensions menu and pin it. Use Settings in the panel to choose a theme; Lavender is the default. Reload the AI tab. Open a chat at [Muse](https://muse.ai/), [ChatGPT](https://chatgpt.com/), [Gemini](https://gemini.google.com/) or [Claude](https://claude.ai/). Sign in normally if required.
3. Click the floating purple camera. Chrome docks Wave beside the page and requests the camera automatically. After updating, close the panel, reload Wave in chrome://extensions, allow access to the supported site and open Wave from the toolbar. Wave attempts to reconnect an existing chat tab without refreshing it. The camera preview starts before the chat field is ready. If Chrome blocks a side-panel permission prompt, click **Allow camera in Chrome**, then allow the camera in the one-time setup tab. It closes and returns to the chat. Closing the panel or ending the call stops capture. If you see Preview only, the camera is on but Live is not connected. Check the stage-specific message, then click Reconnect Live once. Ready requires Sign-Speak admission in Live mode. Pause for about two seconds between turns. End call releases the camera.
4. Choose Live or Batch and frame your face, upper body and hands.
5. **Live and Batch send automatically by default, including any text already in the composer.** Check **Review before sending** to edit and submit on the site yourself. End call stops all camera tracks. Closing the panel also ends the session.

## Translation modes

Opening the panel or selecting End call resets the selector to Live. Choose Batch manually for the current call. Shortcuts below Review open a new tab; switching between supported chats keeps the camera and provider connected. Wait for Ready before signing again. In-flight translations do not transfer to a different chat. Unsupported sites, hiding the panel or End call stop capture. Its badge appears only after WebRTC admission. Batch keeps about 0.45-0.9 seconds of pre-roll in memory once warmed up, discards unused video, records one camera-only clip per signing turn, sends it to the local broker and waits for the final translation before the next turn. Select a mode between turns; the camera stays open. There is no automatic fallback. To avoid opening Live first, select Batch from the panel on an unsupported tab before opening a chat.

Batch uses the same server-side key. Only set FREE_BATCH_CONFIRMED=yes after confirming free Batch allowance without paid overage. Set FFMPEG_BIN to an absolute path to FFmpeg with libx264 or use ffmpeg on PATH. Restart the broker after changing its environment. Selecting Batch checks the broker configuration and encoder without contacting Sign-Speak. This check is not proof of provider access. Clips are limited to 20 seconds and 5 MiB. Pause and wait for Ready between turns. Blank results or isolated errors re-arm capture without retrying the previous clip. Authentication, quota or persistent connection issues require attention. End call cancels outstanding uploads and polling; upstream cancellation is best effort.
Only enable if your existing Sign-Speak plan explicitly covers Live with **no paid overage**. If unsure, leave the broker disabled. No credentials are included.

- Use Node 22+ and copy `.env.example` to `.env` in the repository root. Set EXTENSION_ID from Chrome's extensions page, SIGN_SPEAK_API_KEY on the backend only, and FREE_LIVE_CONFIRMED=yes only after verifying the allowance.
- Run `node --env-file=.env server/start.mjs` locally. Never publish this server. It binds to 127.0.0.1:8791, checks the extension origin, and allows one pending request at a time. Successful calls have no local count cap. Failed requests back off for 3 seconds (30 seconds on quota or rate errors). Reconnect Live is manual. This is not a provider billing cap.
- Open Wave with the local broker running. If the panel was already open, end the call and choose **Restart camera**. Wait for Ready to sign. Sign, pause, and wait for Ready to sign. The normal pause is 1.35 seconds. Sustained hands-out-of-frame with stable interim text can finish sooner; provider finals are accepted immediately. Lighting, framing and movement affect detection. No paid fallback or automatic reconnect.
- Each mode appends the final translation to any text already in the composer and sends the combined message. Check **Review before sending** under the translation to edit and send on the website instead. The preference persists locally. A missing or ambiguous button leaves the draft for review; a click is not proof of delivery. Websites may process drafts before submission.

## Privacy and design
- [Worker](extension/worker.js) opens Chrome’s native side panel. [Site adapters](extension/adapters.js) handle only the expected composer; they do not collect conversation history, credentials or cookies. Chrome local storage retains preferences. No global browsing or microphone permission. Unsupported sites show guidance via the toolbar.
- [Camera controller](extension/call.js) runs packaged MediaPipe locally. [Detector](extension/detect.js) segments movements. The [broker](server/start.mjs) trades the permanent key for a short-lived client secret. [Live](extension/live.js) sends signing video directly to Sign-Speak via WebRTC during utterances. Live video bypasses the broker. Batch clips pass through the broker for temporary FFmpeg conversion to H.264 MP4; temporary files are removed even on errors. Neither mode sends video to the AI website.
- The extension CSP allows the local runtime, broker and Sign-Speak. MediaPipe diagnostics requests to Google are blocked by design. Model and runtime ship locally. See [attribution](NOTICE.md).

## Current limits (0.2.3)
Only Sign-Speak Live and Batch are available; no simulated translation or offline fallback. Both require the local broker and authorised access. Site layouts can change; fixture tests do not guarantee signed-in delivery. Batch may return no text; wait for Ready before signing again. Agent mode and signing avatars are proposals, not included.

## 60-second judging demo
Open an empty Muse conversation with verified free access. Start Wave, enable review, sign a short question and check the composer. Send it manually, sign a follow-up, then end the call.

## Development
No runtime npm installation. Batch broker tests require FFmpeg with libx264. For isolated tests only, use Playwright 1.66.1 with installed Chrome (`npm install --no-save --package-lock=false playwright@1.66.1` or expose an existing installation through NODE_PATH). Run `node tests/smoke.cjs` and `node tests/broker.cjs` with port 8791 free. They use disposable browser profiles, local fixtures and mocked credentials/translation, not provider calls. See [progress](PROGRESS.md) for what has actually been verified.
