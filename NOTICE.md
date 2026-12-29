# Attribution

Original Wave source code: Apache License 2.0 (see LICENSE). This grant does not cover third-party models, libraries or services.
Wave at AI adapts the Wave mascot, Sign-Speak Live transport, Batch recording, FFmpeg conversion and translation polling, session issuer, HTTP error handling and motion segmentation from the owner's [Wave-to-Ask milestone](https://github.com/peonycabbage/Wave-to-Ask/tree/wave-app-v0.1). No standalone app runtime is required.

The bundled MediaPipe Tasks Vision 1.5.0 runtime includes its original [LICENSE](extension/vision/LICENSE) and [NOTICE](extension/vision/NOTICE). The [Google MediaPipe hand landmark model](https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker) is distributed separately from the runtime and is used here unchanged. [Model source](https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task).

Sign-Speak and the target assistants are third-party services subject to their own terms and availability. This extension is independent and is not endorsed by them.

The hosted service uses Debian FFmpeg with libx264; no FFmpeg executable is included in the Chrome ZIP. The bundled runtime licence does not establish a licence for separate model weights. Confirm the model redistribution terms before public release.
