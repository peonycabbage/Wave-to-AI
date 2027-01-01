<p align="center"><img src="extension/mascot.svg" width="100" alt="Wave's purple wave mascot"></p>

# Wave at AI

**Your favourite AI. Your language.** · Powered by Sign-Speak IRIS 5

Wave at AI brings American Sign Language (ASL) into the AI chat you already use. Sign in a Chrome side panel, see English subtitles and choose whether to review the text or send it automatically. The website answers in your existing conversation. Wave does not run a separate conversational model.

> **[Download Wave at AI 0.3.1 (ZIP)](https://github.com/peonycabbage/Wave-to-AI/releases/download/v0.3.1/Wave-at-AI.zip)** [Release status](https://github.com/peonycabbage/Wave-to-AI/releases) · [Installation](#install-the-judge-edition) · [Run locally](docs/development.md)
>
> The hosted broker is for hackathon evaluation only. Access is scheduled to expire on **6 January 2027 at 12:00 UTC** and depends on remaining trial and provider credits. Live is the default. Live admission and a short ASL clip through hosted Batch are verified. Multi-turn signing with a physical camera on the hosted build remains unverified.

## Hackathon demo

**Demo video:** [Watch the 1:23 Wave at AI demo](https://www.youtube.com/watch?v=q-tonO590FY). These captures show the actual packaged extension in a clean Chrome profile, before code entry and after authentication without a supported site selected.

<p><img src="docs/welcome.png" alt="Wave welcome screen with an empty judge code field and Get started button" width="285"> <img src="docs/quick-start.png" alt="Idle panel with assistant shortcuts, Quick Start, Live selector and review checkbox" width="285"></p>

## Install the judge edition

1. Download **Wave-at-AI.zip** from the release. Extract it; do not use GitHub's source archive.
2. Open desktop Google Chrome and enter `chrome://extensions` in the address bar.
3. Turn on **Developer mode**, click **Load unpacked**, then select the extracted **extension** folder containing **manifest.json**. Keep the folder in place.
4. Pin **Wave at AI** from the Extensions menu. Open it and enter the judge code supplied privately. Select **Get started** or press Enter.
5. Choose an assistant below and sign in to that site if needed. Open Wave on the chat, select Start camera, allow camera access and wait for **Ready to sign**.
6. Start with an empty message box. Frame your face, upper body and hands. Sign naturally, pause and wait for the next ready status. **End call** releases the camera. Opening the panel alone never starts capture. **Restart camera** is for camera failures only.

No local server, personal API key, Git, Node or FFmpeg installation is needed for the hosted edition.

**Sending is automatic by default.** Each final translation is appended to existing composer text and the combined message can be sent. Enable **Review before sending** before signing to edit and send on the website yourself. Always check the destination and review important messages. Websites may process drafts before submission.

## Compatibility

| Platform | Evidence and limitations |
| --- | --- |
| [Muse](https://muse.ai/) | Primary adapter. Local Live translation reported by the owner; automated switching and sending tested with fixtures, not a hosted signed-in session. |
| [ChatGPT](https://chatgpt.com/) | Real signed-out draft insertion tested. A signed-in editor without a prompt ID was identified from diagnostics; its fix passed fixtures. Signed-in new and existing chats need retesting. |
| [Gemini](https://gemini.google.com/) | Public composer insertion previously checked. Hosted signed-in sending not verified. |
| [Claude](https://claude.ai/) | Adapter tested with fixtures. Browser verification previously blocked live inspection. |

Website layouts change. Wave does not target arbitrary text fields. A simulated test is not evidence that an assistant received a message.

## How signing works

Live is selected on opening and after End call. Choose Batch manually between turns when enabled. Wave never silently substitutes another mode. Local hand-motion detection groups signs into turns. The camera can stay open across turns and supported sites; a change of destination invalidates the old routing context. Wait for the new chat to be ready. Theme and review choices stay in Chrome.

```mermaid
flowchart TD
  A[Toolbar or floating button] --> W[MV3 service worker]
  W --> P[Chrome side panel]
  P --> C[Camera and local MediaPipe hand detection]
  C --> T[Signing activity and turn boundaries]
  P -->|Judge code or token over HTTPS| B[Node broker on Railway]
  B -->|Request temporary Live credentials| S[Sign-Speak IRIS 5]
  B -->|Temporary credentials| P
  T -->|Live WebRTC video| S
  T -->|Batch MediaRecorder clip| B
  B -->|FFmpeg H.264 MP4 and job polling| S
  S -->|Live events| P
  B -->|Batch result| P
  P -->|Final text only| D[Content script and site adapter]
  D --> E[Review in composer or submit on website]
```

- **Live:** the broker mints short-lived credentials. Chrome negotiates WebRTC directly with Sign-Speak and uses the existing peer across turns. Interim text is for subtitles, not submission.
- **Batch:** a short in-memory pre-roll helps capture the start of a sign. MediaRecorder clips go to the broker for FFmpeg conversion and provider polling. Wait for completion before signing again. Empty results are not sent or automatically uploaded again.
- **Delivery:** the panel probes the active site directly. The adapter checks the conversation session, ignores repeated delivery IDs and rechecks the editor, text and Send control before clicking. A click is not a delivery receipt.

## Data and privacy

Wave requests camera video, not microphone audio. Live signing video goes to Sign-Speak, not Railway. Batch passes through the broker, which removes temporary conversion files in normal cleanup, including handled failures. Wave does not maintain a recording or transcript database. Text goes into the selected website; third-party processing and retention are governed by those services. End the call, close the panel or leave supported sites to stop capture.

The server holds the permanent Sign-Speak key and judge authentication secrets. The judge build stores an expiring bearer token in trusted Chrome local storage, not the access code. Protect the browser profile. Shared access is not individual identity. The public source alone does not authorise translation. See [operator notes](docs/development.md) for revocation and deployment.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| Chrome cannot load Wave | Extract the ZIP and choose the folder containing the manifest, not the ZIP or its parent. |
| Camera blocked | Use **Allow camera in Chrome**, check operating-system permissions and close other camera apps. |
| Code rejected | Use the privately supplied code. If attempts are temporarily blocked, wait a minute. Check the judging expiry with the organiser. |
| Preview only | Camera access is not translation readiness. Check internet access, broker status and provider entitlement before reconnecting. |
| Waiting for the textbox | Check site access and that one editable chat field is visible. A new conversation or typed message is not required. Refresh the site after an extension update. |
| No translation | Check framing, selected mode and quota. Wait for Ready between turns. Use review to avoid unintended sends. |

## Development and acknowledgements

[Developer setup, tests and Docker](docs/development.md) · [Verification record](PROGRESS.md) · [Third-party notices](NOTICE.md)

Built for the Sign-Speak hackathon with IRIS 5, MediaPipe and FFmpeg. The original Wave mascot and adapted components are credited in the notices. AI-assisted development and testing used OpenAI Codex. The project is independent of the supported AI sites. Agent mode and signing avatars are not included.

**Licence:** original Wave source code is licensed under [Apache 2.0](LICENSE). See [third-party notices](NOTICE.md) for the independently Apache-2.0 licensed Hand Landmarker model and its verified checksum. Third-party licences remain in force; no ownership of Sign-Speak services, MediaPipe models or external platforms is claimed.
