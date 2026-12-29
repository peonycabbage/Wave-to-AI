# Run Wave at AI yourself

The unpacked source is the local edition (0.2.4). The hosted package (0.3.0) is built from it, with a different transport and a sign-in screen. Cloning the source does not grant hosted access or include any Sign-Speak allowance.

## Local setup

Use desktop Chrome 116 or later (current Chrome recommended), Node 24, Git, a webcam and your own authorised Sign-Speak account. Batch also needs FFmpeg with libx264 on PATH, or an absolute FFMPEG_BIN. No npm runtime install is needed.

```sh
git clone https://github.com/peonycabbage/Wave-to-AI.git
cd Wave-to-AI
node -e "require('fs').copyFileSync('.env.example','.env',require('fs').constants.COPYFILE_EXCL)"
```

1. In chrome://extensions enable Developer mode, Load unpacked and select extension. Copy the displayed ID to EXTENSION_ID in the root .env. Local IDs may differ by folder.
2. Set SIGN_SPEAK_API_KEY there, never in extension files. Set FREE_LIVE_CONFIRMED=yes or FREE_BATCH_CONFIRMED=yes only for modes you have verified are covered without charges. Leave hosted variables unset.
3. Run `node --env-file=.env server/start.mjs`. Keep the loopback broker private. It listens on 127.0.0.1:8791, checks Host and extension origin and does not provide internet authentication.
4. Sign in to your AI website, open Wave and allow camera access. Use Review for a first test. If the panel cannot reach a chat after an extension update, refresh that site so its content script matches the panel.

## Tests

Use the installed Chrome browser. The browser scripts need Playwright (tested with 1.66.1); use an existing installation via NODE_PATH or install for development only with `npm install --no-save --package-lock=false playwright@1.66.1`. Run from the repository root:

```sh
node --test tests/detect.mjs tests/batch.mjs
node tests/smoke.cjs
node tests/broker.cjs
node tests/capture.cjs
node judge/package.mjs https://wave.invalid
node tests/judge.cjs
```

Stop the local broker before tests that bind 8791. Set FFMPEG_BIN in the test shell if FFmpeg isn't on PATH. The reserved address is for offline tests only. Never distribute that preview.

## Hosted deployment

Build with `docker build -t wave-broker .`. The image runs Node as a non-root user and installs FFmpeg. Use one replica behind a trusted HTTPS proxy which overwrites X-Forwarded-Proto and preserves Host. Do not expose the container port directly. Railway assigns PORT; use target port 8080 when PORT=8080. No volume is needed. Keep provider flags off until the corresponding free entitlements are verified.

Set NODE_ENV=production, PUBLIC_HOST (hostname only), EXTENSION_ID (the judge packager prints it), JUDGE_ACCESS_CODE, JUDGE_EXPIRES_AT (ISO UTC), JUDGE_TOKEN_SECRET (32 random bytes encoded base64url), SIGN_SPEAK_API_KEY and the free mode flags as private server variables. Do not log request headers, payloads or environment values. Production startup rejects missing authentication settings. Verify unauthorised POST /session and /batch return 401, then authenticated /health and /batch/health return 204 for enabled modes. A GET at the root is not a health check.

Build with `node judge/package.mjs https://your-service.up.railway.app` on Windows with tar.exe or elsewhere with bsdtar. Use only a host you control. The allowlist packages the extension, local model, notices and install guide, not this repository. Check the exact ZIP, record its SHA-256 and test an extraction on a clean profile before attaching it to a release. The public manifest key makes the judge extension ID stable, not secret. The hosted gate independently validates the code, token and origin.

Rotate the code or signing secret and restart to invalidate access at the next broker request. Expiration does not terminate an already admitted direct peer connection. Twelve failed attempts in one minute block new code attempts globally until the window resets; there is no individual signing quota. The current broker permits one in-flight mint or upload at a time; a simultaneous request can return busy. Provider quotas and service availability still apply.
