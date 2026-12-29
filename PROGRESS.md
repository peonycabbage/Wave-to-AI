## Separate demo branch | Prerecorded ASL preview

Settings > Prerecorded ASL demo plays a local MP4 or WebM, unmirrored, outside active calls. Closing Settings releases the clip. No upload, translation or submission. Tested playback and cleanup in fresh Chrome with a generated WebM and mocked authentication; no personal clip used. Not included in v0.3.1.

## 2026-12-29 | 0.3.1 redistribution check resolved

Google's web setup guide points directly to the Apache-2.0 LiteRT Community Hand Landmarker Full repository. Downloaded revision 74806d5014cdd5bd6ce94a80a0e4e93ae4cf2f9b matched the bundled task byte for byte. One historical model blob (0d53faf3786146e95c5bc010c48029ff16b7fa59); see NOTICE.md for source, licence and digest. ZIP rebuilt with attribution and public installation instructions; use the release digest instead of the earlier draft digest below. No changes to camera or translation code. Judge authentication remains required.

## 2026-12-29 | Private release candidate 0.3.1

- Opening Wave no longer requests camera access. Start camera initiates capture; the permission setup tab resumes the request. End call returns to Start camera; only capture failures or disconnection show Restart camera.
- Fresh headless Chrome, extracted judge ZIP, virtual webcam: verified idle, Chrome permission denial and grant via DevTools, automatic recovery, track interruption, restart and release. Mocked auth persistence/revocation, Live default, Batch, review, auto-send and four site fixtures passed. No new provider calls. Physical permission prompt, genuine multi-turn hosted Live and current signed-in website compatibility remain unverified.
- Apache 2.0 for original source only. Public release blocked pending explicit redistribution terms for Google's Hand Landmarker float16/1 task; SDK terms alone are insufficient. History and ZIP credential scan identified only public attribution addresses in vendor notices. SHA-256: ac6e6a6e9f58b5b75c9d9fb48bef9630ca61e6499487cacaffe2f022fc012e94.

## 2026-12-29 | Private release candidate 0.3.0

**Not cleared for publication.** Deployed the server-only Docker context from cfa7180 to https://wave-at-ai-production.up.railway.app (one service; no volume, PC or WSL dependency in the hosted transport). Railway reports successful build, verified GitHub-linked trial account, unrestricted service and no payment method. Real Sign-Speak Live admission in packaged Chrome took 5.686 seconds. No signing video sent for that test. Configured expiry 2027-01-06 12:00 UTC. No access code or API key in source.

- Local candidate Wave-at-AI.zip: 9,960,035 bytes; SHA-256 7fdfe56aa8670b08514e74057d8c5da7e1017072c79cb54f57f1aab5e0b770cd. Recheck after any rebuild. Private draft asset uploaded; GitHub digest matches. No public asset. Fresh Chrome rejected a wrong code, accepted a trimmed case variant, and retained access across restart. Unauthenticated session, health and Batch endpoints all returned 401. Authenticated health returned 204 (42 ms sample). Rechecked login, restart and health with both Windows and WSL port 8791 listeners absent. No physical second-device or PC-off test. Rotation and expiry tested offline only.
- Railway snapshot: 29 trial days and ~$4.96 workspace credit remaining. Observed 65.3 MB current / 93.7 MB peak, CPU peak 0.031 vCPU, maximum sampled ingress/egress 0.0082/0.0034 MB. Not a forecast or Batch peak. One unauthenticated first request took 388 ms; no confirmed cold-start measurement.
- Hosted Batch enabled on the existing Railway service. The [Sign-Speak hackathon](https://www.sign-speak.com/hackathon) shows the same IRIS 5 Glance model and batch endpoint under the free credit offer. Both authenticated health checks returned 204. Anonymous POST to either translation endpoint returned 401.
- One genuine hosted Batch request: first 2.1 s of the public hackathon ASL explainer, captions masked, 268651-byte WebM. Railway conversion, submission and polling returned HTTP 200 and "Hello everyone!" in 13.767 s. Rolling input seconds used 724.057 to 726.182 of 36000; 211 to 212 requests; reported credit usage 8.762 to 8.780 (delta 0.018). WSL broker not listening. Railway sampled max 344.3 MB and 0.0482 vCPU over the deployment/test window, not an isolated FFmpeg peak. No paid overages configured.
- The same 0.3.0 archive contains both modes with Live default. This was an API-level Batch test, not a physical webcam test. Pending: hosted multi-turn Live and Batch signing, signed-in ChatGPT new/existing chats, real Muse switching, delivery, second-device check and release approvals.
- Pre-publication scan: 14 reachable commits before documentation update, 134 file versions, one branch and no tags or deleted paths. Checked author metadata, project secrets, token patterns, private file types, notices, archive (29 files) and screenshots. No project credential match. Vendor notices retain upstream contacts. This is a scoped audit, not a guarantee. Temporary local diagnostic pages are not packaged. Review any new changes before publication.
- Approval gates: confirm redistribution terms for the bundled hand model separately from the Apache-2.0 runtime. Apache-2.0 recommended for original work only, pending owner approval. Repository must remain private until separate publication approval. Add a verified direct release link and demo URL when available.

## Hosted judge build 0.3.0 - preparation only

No deployment, trial activation, private link or real credentials provisioned. Source checkout stays local. A fixed public manifest key, HTTPS-only generated judge transport, mascot access screen, trusted token storage, backend gate, Dockerfile and allowlisted ZIP packager are prepared. Existing local diagnostic files are excluded.

Verified: extracted preview in fresh Chrome and after restart, invalid/valid code and Enter, token revocation, origin/HTTPS checks, expiry, rotation, throttling and protected endpoints. Chrome HTTPS interception was local, not Railway. A local production-mode HTTP listener with synthetic forwarded headers rejected anonymous requests on all four routes. Mocked ZIP smoke covered Live and Batch, subsequent turns, failures, review, auto-send, permission recovery, release and four site fixtures. No live provider calls. No Docker executable here; image build and actual hosted operation with PC off remain unverified.

Local Node idle RSS 48 MiB. A synthetic four-second 960x600 15 fps WebM (121530 bytes) became 607432 bytes H.264 in 2.016 s; FFmpeg peak RAM not measured. Allow 1 GB and up to 2 vCPU for trial headroom; one conversion at a time. No persistent disk, temporary input <=5 MiB plus MP4. Batch uses base64 upstream (~0.81 MB for this sample); Live video and SDP go directly to Sign-Speak. Estimate for eight days through Jan 5 at 0.1 GB average RAM, 0.02 CPU and 1 GB egress: ~$0.42, not measured credit usage. See [Railway trial](https://docs.railway.com/pricing/free-plan) and [rates](https://docs.railway.com/pricing/plans). Confirm full network access, expiry, credit, Docker runtime and provider entitlements before judging.

## 0.2.4 - Signed-in ChatGPT composer
Owner diagnostic: responsive adapter replied false; one visible editable labelled ProseMirror had no prompt ID and matched no selector. Accept uniquely identified Ask ChatGPT / Ask anything editors without requiring a form or ID. Chrome fixtures passed offline signed review insertion, same-track return to Muse, duplicate/disabled field rejection, SPA replacement and all four adapters. Post-update signed-in verification pending. No live messages or translation calls.

## Composer handoff during admission
Chrome 0.2.3 extension trace: early ChatGPT probes had no listener, then the real signed-out mobile composer replied ready. Switching before provider admission could overwrite Connecting with a waiting notice and consume the switch too early. Notify the panel on adapter load and reconcile readiness at admission. Verified in headed Chrome with offline provider, synthetic camera and Muse fixture to real ChatGPT and back: Connecting, Ready, visible unsent review draft (cleared), same track on return. Direct ChatGPT probe succeeded. Four-site smoke passed. Signed-in Muse round trip and persistent failure in the original profile not verified. No trace data retained.

## ChatGPT composer recovery
Real signed-out ChatGPT rendered textarea#mobile-composer-prompt and a submit button labelled Send message, not the previously required prompt-textarea and send-button test ID. Updated adapter verified on the live page: insertion, review, send preparation, duplicate rejection and hidden-tab submit guard. Test draft cleared; no live message sent. Chrome fixtures passed supported-site switching, SPA route and editor replacement, review and auto-send on all four sites. Signed-in threads and live delivery not verified. No Sign-Speak calls.

## Supported chat switching
Chrome fixtures switched Muse to ChatGPT and back via a shortcut and tab activation in Live and Batch, retaining the same video track and Live peer. Old destinations are invalidated; new turns require a ready editor. Subsequent turns and End call passed. No provider calls; real signed-in transitions unverified.

# Signing shortcuts and larger subtitles

Live is selected on panel launch and after End call; Batch is now a per-call choice. During calls the four idle links reappear as compact shortcuts under Review. Mock Chrome smoke passed: subtitle sizing and updates, shortcut visibility and link parity, Batch selection and Live reset, review and automatic submission on fixtures. No provider calls.

# Compact panel - 2026-12-29

Camera controls precede the idle guide. Settings moved to the footer; wrapping English subtitles replace the read-only field. Mocked Chrome smoke passed (Live, Batch, review, auto-send, permission recovery, four composer fixtures). Chrome layout checks at 280x400, 320x480 and 360x540 showed visible controls and no horizontal overflow in idle and active layouts with long active subtitles. No provider calls or new site permissions. WhatsApp Web is untested and unsupported.

# Wave at AI - Quick Start | 2026-12-29

Idle panel shows platform links and signing instructions. Chrome smoke tests with mocked providers verified link destinations and new-tab targets, hidden welcome during preview-only, Live and Batch, restoration on hang-up, and four site fixtures. No live requests. Textareas and contenteditable editors remain scoped to supported hosts; arbitrary sites are not supported. Live default and stored selection unchanged.

# Wave at AI - 0.2.3 | 2026-12-29

Live WebRTC is the default; optional Batch uses local FFmpeg. Both append to the composer and auto-send unless review is selected. No offline demo. User reported real Live translation; Batch diagnostics included both empty and nonempty completions. Accuracy and signed-in delivery across all four sites are not established. Chrome fixtures covered automatic and review flows; offline Batch and detector tests passed again at sync. No new provider calls. Agent mode and signing avatars are proposed only.

## Historical notes (earlier limits, demo and defaults superseded)


**0.1.2 camera permission recovery:** Reproduced a blocked sidebar request while camera permission remained at prompt in isolated Chrome without automatic approval. Added an explicit Allow camera in Chrome fallback. Test with simulated camera verified permission tab closure, return to the original chat and active video, plus mocked multi-turn insertion and cleanup. The local broker was still listening. Actual user-side error, physical camera approval and Live transcription remain unconfirmed; no new Live requests made.


**Live setup:** The camera-only issue had a confirmed configuration blocker: the broker was offline and this checkout had no local settings. Detected the unpacked extension ID and started the loopback broker with the owner-authorized Sign-Speak key in memory only, limited to one session attempt (--once). No permanent key copied. Confirmed listener and anonymous rejection; an isolated mock verified wrong-origin rejection and a second attempt denied even after cooldown. The process is temporary; a future launch still requires server-side configuration and confirmed free access. Real signing and Muse insertion remain pending the user's check.

**0.1.1 camera fix:** Preview starts on panel open for an approved site without waiting for a chat editor or Live broker. The broker and hand tracking wait for the editor. Exact host access matches the four existing content-script sites; no global tabs permission. Chrome fixture verified a live simulated camera track before the Muse editor existed and the same track after it appeared. Real signed-in Muse, webcam permission and Sign-Speak access still require device verification.

**Current: docked Chrome panel.** Replaces the popup and auto-send controls below. Clicking Wave opens the side panel, starts the camera on a recognized composer and tries Live. No broker configuration is present locally; Preview only keeps the camera on without claiming translation. Final text inserts directly, consecutive turns append only to an untouched Wave draft, and only the user submits on the website. Reload the extension and refresh Muse after updating.

Verified the actual Chrome SIDE_PANEL context, no extra tab/window, simulated camera start, permission denial and release. Two mocked Live turns appended once each in the Muse fixture, left Search untouched and submitted nothing. All four composer fixtures preserved edits. Signed-in Muse and real Live remain unverified.

## 0.2.3 Provider-only interface

Removed Developer tools and simulated translations from the extension. Settings retains themes and privacy. Mock translation is confined to tests.

## 0.2.2 Demo isolation

Exact disclaimer traced to Developer tools, not provider fallback. Old demo label and sample could survive hang-up. Only render the notice inside expanded Developer tools, require both settings and tools open to start, keep samples out of composers and clear them on stop. Provider badge and connection share one selection; ignore stale callbacks. Existing local broker metadata showed real Batch completed once empty and once nonempty; no correlation to a specific panel view. Offline Chrome smoke passed Live failure, Batch recovery, explicit demo isolation, cleanup and four adapters. No new provider calls.

## 0.2.1 Batch capture and recovery

Previous warning meant completed job with blank or non-string text, not a known signing-quality diagnosis. No original video or provider body retained. Split blank completion from malformed result. Added overlapping, independently decodable in-memory pre-roll (450 ms rotation); no Live code, detector or thresholds changed. Empty and isolated failed turns re-arm without reupload. Batch errors no longer trip the Live retry guard.

Synthetic local 960x600 Chrome capture: VP8 WebM 48110 bytes, 52 frames, ~15.5 fps, ~3.36s; H.264 MP4 13143 bytes, 79 frames, 24 fps, ~3.29s. Both decoded with idle, initial 220 ms marker before simulated detection, middle and end markers intact. No private video inspected. Mock Chrome verified empty/success/failed/success then End during upload, one camera, no duplicates, Live regression and four composer fixtures. FFmpeg cleanup and mocked queued job passed. Actual signer retest pending. BATCH_DIAGNOSTICS=yes enables local numerical conversion metadata and non-content completion status only.

## 0.2.0 Batch

Reused standalone recorder, MP4 conversion, authenticated job submission/polling and cancellation without importing the standalone app at runtime. Live remains default. Explicit mode switch between turns reuses the camera. Review and auto-send use the same delivery path. Batch is sequential; pause between clips (20 s, 5 MiB). Broker requires separate free Batch confirmation and FFmpeg. Local test process configured via environment only; no key copied.

Offline Chrome: real MediaRecorder canvas clip, FFmpeg 6.1.1 H.264 MP4, mocked authenticated queued job to completion. Two simulated Batch turns after Live used the original track, review and all four adapters passed. No conversion directories remained. Real local extension-origin Live and Batch health checks returned 204. No provider entitlement inferred from health. Actual signed Batch result pending owner test.

## 0.1.9 Live mode and post-signing timing

Live only: per-call credentials, WebRTC video during signing, same peer across turns. Batch unavailable in the extension and local broker; disabled, no fallback. Provider finals still take precedence. Keep 1350 ms when hands remain visible or text uncertain. Allow earlier stop only after 1050 ms continuously absent, >=3 missing samples and nonempty interim text stable >=350 ms. No minimum signing duration.

Offline Chrome fixtures: last movement to stop 1116/1147 ms vs 1382/1397 ms in prior run. Synthetic stop-to-final 0 ms (real service unknown), final to insertion 1-2 ms and insertion to send acknowledgement 2-8 ms. Early provider final proceeded without a stop. Passed detector, mode badge, manual review, auto-send, duplicate protection, theme, camera release and four editor fixtures. Live timing and accuracy not remeasured. Panel Performance measures contain no transcript or credentials.

## 0.1.8 short signs and review

Removed the 650 ms post-translation discard and six-point average movement gate. Two observations confirm a new pose; wrist and relative fingertip changes accumulate against the last meaningful pose. No fixed utterance length. Keep 1350 ms pause boundary and explicit Live start/stop, accepting provider finals early. Main checkbox uses existing extension-local preference. Auto mode submits the combined composer including existing text; review leaves it editable.

Offline detector checks: idle, one-frame noise, held hand, subtle finger-only movement, consecutive turns and 30 seconds with a natural pause. Chrome fixtures: short turn, duplicate protection, both modes with existing text on four sites, camera cleanup. Real ASL accuracy after this change not measured.

## 0.1.7 simplified panel

Settings contains review preference, Privacy and Developer tools. Simulated demo clearly marked. Isolated Chrome smoke passed: both submission labels, offline demo launch, camera cleanup, mocked multi-turn sending and four adapters. No live calls.

## 0.1.6 Wave at AI - branding and appearance

Original SVG unchanged; exported transparent 16/32/48/128 PNGs for Chrome. The unpacked extension reported the Wave at AI action title and all four icons. Computed body/heading 16/34px. Six themes switched and dark persisted after reload at 260, 320 and 400px with no horizontal overflow. Mocked Chrome call switched to Mint without changing the camera track or closing the peer; two sends, review, release, permission recovery and all four editor fixtures passed. No provider calls. Pinned toolbar appearance not visually inspected.

## 0.1.5 hands-free Live

Owner confirmed real translation on 0.1.4. Live remains one WebRTC connection with a single camera and separate start/stop events. Live now defaults to final-only automatic submission; review preference is local and demos stay manual. No 20-second local cutoff. Stop capture on End call or panel close. Existing draft, changed route, unavailable send control or edited text block automatic submission. Never infer delivery from a click.

Mocked Chrome: two distinct Muse send clicks, duplicate final ignored, third turn left for review, camera released; all four editor fixtures passed duplicate, empty and draft protection. Pause 1350-1401 ms; automatic composer/button 2-6 ms, dispatch 2-3 ms. Mock stop-to-final is not provider latency. Setup fixture deliberately withheld complete ICE and used the 7s fallback. Performance measures in the panel contain timings only. Real signed-in Muse hands-free delivery and live timing pending. No new provider benchmark.

## 0.1.4 WebRTC setup - 2026-12-28

Read-only comparison: standalone and extension both waited for complete ICE gathering before POSTing SDP. Reproduced the 25s pre-exchange timeout with an unresponsive loopback STUN fixture despite host candidates. Now wait for completion or 7s of gathering with candidates; fail explicitly if none. Separate offer, local SDP, ICE, exchange, answer and admission diagnostics. No increase to overall deadline. No changes to provider credentials, STUN/TURN lists, audio/video direction or turn protocol.

Chrome mock suite passed including incomplete gathering, two turns, cleanup and four editors. One authenticated extension Live connection using a simulated camera and fixture page: broker health 204, host/server-reflexive/relay candidates, ICE 701 on a route, stable SDP, connected ICE and peer, channel open at ~10.3s, session admitted (Ready), then ended. No physical signing tested in this check. Earlier user's exact failing route unknown. Await actual two-turn signer and Muse confirmation.

## 0.1.3 local recovery - 2026-12-28

The old preview warning combined broker fetch failures, WebRTC errors and missing error details. The refresh warning meant no content-script reply. Windows reached the WSL listener; that alone did not establish the cause of the earlier failure. Restarted the broker on Windows, verified Chrome POST /health 204 (origin and settings only, no mint). No key copied. Manual reconnect reuses preview, failures back off, concurrent minting rejected; no fixed successful call count. Scoped scripting recovers missing adapters on allowed sites.

Disposable Chrome: pre-existing Muse fixture recovered, simulated camera and permission recovery, five mocked connections, concurrent rejection, two mock turns on one camera, duplicate suppression, release and four editor fixtures passed. Actual provider admission, physical signing and signed-in composer remain pending. Do not equate preview or health with Live.

## Initial milestone (historical)

Private repository: https://github.com/peonycabbage/Wave-to-AI. Independent of Wave-to-Ask, whose feature/android and wave-app-v0.1 refs both matched local 5d01f5c9af3b189aeb790dc818f77b3c20ef53a8 before this project started.

**Implemented:** Unpacked MV3 extension, scoped floating control, isolated camera window, local MediaPipe segmentation, adapted Sign-Speak Live transport and local credential broker, four composer adapters, review-first drafts, optional auto-send, explicit offline sample mode, hang-up and errors. See README for setup and demo.

**Verified:** Loaded the actual unpacked extension in a disposable Chrome profile. All four site fixtures passed insertion, existing draft protection, manual default, optional click and duplicate-ID suppression. Muse fixture preserved Search. Simulated camera with packaged local model reached Ready, hang-up stopped the track and denied access produced an error. Mocked Live replay exercised two segmented turns, interim and repeated final packets, one auto-send and peer closure. Unsupported-tab message, invalid broker origin rejection and Live-off default passed. MediaPipe diagnostics blocked by CSP as intended.

**Real websites:** Checked Muse first. Its public page required login; the owner screenshot confirms signed-in Main chat and Message input, not its DOM. Gemini public editor accepted an unsent draft and the draft was cleared; one send control matched. ChatGPT and Claude showed browser verification pages. No real prompts sent. Signed-in Muse, ChatGPT and Claude, actual deliveries, physical webcam ASL accuracy and Live connectivity remain unverified. Next check: load unpacked in a signed-in Chrome profile, test Muse insertion without sending and adjust selectors only if needed. No API allowance consumed for extension tests. No billing or hosting enabled.
