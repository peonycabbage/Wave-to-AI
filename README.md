# Wave to AI
**Your favourite AI. Your language.**

A Chrome Manifest V3 extension for signing in ASL to an existing AI chat. Your assistant answers on its own website using your session. No separate Gemini account, conversational API, hosting, Chrome Web Store payment or app build is needed.

## Install unpacked
1. Open Chrome 116+ on desktop. Visit `chrome://extensions`, enable Developer mode, choose **Load unpacked** and select **extension/**, not this repository or the server folder.
2. Reload the AI tab. Open a chat at [Muse](https://muse.ai/), [ChatGPT](https://chatgpt.com/), [Gemini](https://gemini.google.com/) or [Claude](https://claude.ai/). Sign in normally if required.
3. Click the floating purple camera. Chrome docks Wave beside the page and requests the camera automatically. After updating, close the panel, reload Wave in chrome://extensions, allow access to the supported site and refresh its tab. The camera preview starts before the chat field is ready. If Chrome blocks a side-panel permission prompt, click **Allow camera in Chrome**, then allow the camera in the one-time setup tab. It closes and returns to the chat. Closing the panel or ending the call stops capture. If you see Preview only, the camera is on but Live is not connected.
4. Choose **Try locally · no API → Start offline demo** for a free check. Allow camera access for Wave, not the AI site. Frame your face, upper body and hands. Move both hands for two seconds, then pause for two seconds. Offline mode uses real hand detection but **sample text**, not ASL recognition.
5. Review and edit the inserted draft on the website. Send there only when ready. An existing draft is never intentionally overwritten. If insertion fails, copy the translation manually. End call stops all camera tracks. Closing the panel also ends the session.

## Live translation (optional, disabled by default)
Only enable if your existing Sign-Speak plan explicitly covers Live with **no paid overage**. If unsure, stay in offline demo. No credentials are included.

- Use Node 22+ and copy `.env.example` to `.env` in the repository root. Set EXTENSION_ID from Chrome's extensions page, SIGN_SPEAK_API_KEY on the backend only, and FREE_LIVE_CONFIRMED=yes only after verifying the allowance.
- Run `node --env-file=.env server/start.mjs` locally. Never publish this server. It binds to 127.0.0.1:8791, checks the extension origin, and permits at most three session attempts per process, spaced 30 seconds apart. Append --once to allow only one session attempt. This local guard is not a provider billing cap.
- Open Wave with the local broker running. If the panel was already open, end the call and choose **Restart camera**. Wait for Ready. Sign, pause, review, then sign again after Ready. Each utterance ends after ~1.75 s of stillness or 20 seconds. Lighting, framing and movement affect detection. No paid fallback or automatic reconnect.
- Final English translations go directly into the chat textbox. Consecutive turns append while the Wave draft is unchanged. Wave never clicks Send. Review, edit and submit on the site. Websites may process drafts before submission.

## Privacy and design
- [Worker](extension/worker.js) opens Chrome’s native side panel. [Site adapters](extension/adapters.js) handle only the expected composer; they do not collect conversation history, credentials or cookies. No global browsing, storage or microphone permission. Unsupported sites show guidance via the toolbar.
- [Camera controller](extension/call.js) runs packaged MediaPipe locally. [Detector](extension/detect.js) segments movements. The [broker](server/start.mjs) trades the permanent key for a short-lived client secret. [Live](extension/live.js) sends signing video directly to Sign-Speak via WebRTC during utterances. No video goes to the AI website or the broker. Wave does not save recordings or transcripts.
- The extension CSP allows the local runtime, broker and Sign-Speak. MediaPipe diagnostics requests to Google are blocked by design. Model and runtime ship locally. See [attribution](NOTICE.md).

## 60-second judging demo
Open Muse Main chat with an empty Message field. If its layout is unavailable, use Gemini. Click Wave, explain video consent, start the **offline demo**, move then pause. Show the draft, edit it and clear it without sending. Repeat to show the second turn and end the call. For genuine ASL, use Live only with verified free access. Do not present sample text as a real translation.

## Development
No runtime package installation. For isolated tests only, use Playwright 1.66.1 with installed Chrome (`npm install --no-save --package-lock=false playwright@1.66.1` or expose an existing installation through NODE_PATH). Run `node tests/smoke.cjs` and `node tests/broker.cjs` with port 8791 free. They use disposable browser profiles, local fixtures and mocked credentials/translation, not provider calls. See [progress](PROGRESS.md) for what has actually been verified.
