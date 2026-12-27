# Wave to AI — 2026-12-27

**0.1.2 camera permission recovery:** Reproduced a blocked sidebar request while camera permission remained at prompt in isolated Chrome without automatic approval. Added an explicit Allow camera in Chrome fallback. Test with simulated camera verified permission tab closure, return to the original chat and active video, plus mocked multi-turn insertion and cleanup. The local broker was still listening. Actual user-side error, physical camera approval and Live transcription remain unconfirmed; no new Live requests made.


**Live setup:** The camera-only issue had a confirmed configuration blocker: the broker was offline and this checkout had no local settings. Detected the unpacked extension ID and started the loopback broker with the owner-authorized Sign-Speak key in memory only, limited to one session attempt (--once). No permanent key copied. Confirmed listener and anonymous rejection; an isolated mock verified wrong-origin rejection and a second attempt denied even after cooldown. The process is temporary; a future launch still requires server-side configuration and confirmed free access. Real signing and Muse insertion remain pending the user's check.

**0.1.1 camera fix:** Preview starts on panel open for an approved site without waiting for a chat editor or Live broker. The broker and hand tracking wait for the editor. Exact host access matches the four existing content-script sites; no global tabs permission. Chrome fixture verified a live simulated camera track before the Muse editor existed and the same track after it appeared. Real signed-in Muse, webcam permission and Sign-Speak access still require device verification.

**Current: docked Chrome panel.** Replaces the popup and auto-send controls below. Clicking Wave opens the side panel, starts the camera on a recognized composer and tries Live. No broker configuration is present locally; Preview only keeps the camera on without claiming translation. Final text inserts directly, consecutive turns append only to an untouched Wave draft, and only the user submits on the website. Reload the extension and refresh Muse after updating.

Verified the actual Chrome SIDE_PANEL context, no extra tab/window, simulated camera start, permission denial and release. Two mocked Live turns appended once each in the Muse fixture, left Search untouched and submitted nothing. All four composer fixtures preserved edits. Signed-in Muse and real Live remain unverified.

## Initial milestone (historical)

Private repository: https://github.com/peonycabbage/Wave-to-AI. Independent of Wave-to-Ask, whose feature/android and wave-app-v0.1 refs both matched local 5d01f5c9af3b189aeb790dc818f77b3c20ef53a8 before this project started.

**Implemented:** Unpacked MV3 extension, scoped floating control, isolated camera window, local MediaPipe segmentation, adapted Sign-Speak Live transport and local credential broker, four composer adapters, review-first drafts, optional auto-send, explicit offline sample mode, hang-up and errors. See README for setup and demo.

**Verified:** Loaded the actual unpacked extension in a disposable Chrome profile. All four site fixtures passed insertion, existing draft protection, manual default, optional click and duplicate-ID suppression. Muse fixture preserved Search. Simulated camera with packaged local model reached Ready, hang-up stopped the track and denied access produced an error. Mocked Live replay exercised two segmented turns, interim and repeated final packets, one auto-send and peer closure. Unsupported-tab message, invalid broker origin rejection and Live-off default passed. MediaPipe diagnostics blocked by CSP as intended.

**Real websites:** Checked Muse first. Its public page required login; the owner screenshot confirms signed-in Main chat and Message input, not its DOM. Gemini public editor accepted an unsent draft and the draft was cleared; one send control matched. ChatGPT and Claude showed browser verification pages. No real prompts sent. Signed-in Muse, ChatGPT and Claude, actual deliveries, physical webcam ASL accuracy and Live connectivity remain unverified. Next check: load unpacked in a signed-in Chrome profile, test Muse insertion without sending and adjust selectors only if needed. No API allowance consumed for extension tests. No billing or hosting enabled.
