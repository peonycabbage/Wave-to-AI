# Attribution

Original Wave source code: Apache License 2.0 (see LICENSE). This grant does not cover third-party models, libraries or services.
Wave at AI adapts the Wave mascot, Sign-Speak Live transport, Batch recording, FFmpeg conversion and translation polling, session issuer, HTTP error handling and motion segmentation from the owner's [Wave-to-Ask milestone](https://github.com/peonycabbage/Wave-to-Ask/tree/wave-app-v0.1). No standalone app runtime is required.

The bundled MediaPipe Tasks Vision 1.5.0 runtime includes its original [LICENSE](extension/vision/LICENSE) and [NOTICE](extension/vision/NOTICE). The [Google MediaPipe hand landmark model](https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker) is distributed separately from the runtime and is used here unchanged. [Model source](https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task).

The unchanged Hand Landmarker Full weights (extension/vision/hand_landmarker.task) are independently licensed under [Apache 2.0](LICENSE). [Google's setup guide](https://developers.google.com/edge/mediapipe/solutions/setup_web) links to the [LiteRT model card and licence](https://huggingface.co/litert-community/MediaPipe-HandLandmarker-Full/tree/74806d5014cdd5bd6ce94a80a0e4e93ae4cf2f9b). The [pinned file](https://huggingface.co/litert-community/MediaPipe-HandLandmarker-Full/blob/74806d5014cdd5bd6ce94a80a0e4e93ae4cf2f9b/hand_landmarker.task) is 7,819,105 bytes, SHA-256 fbc2a30080c3c557093b5ddfc334698132eb341044ccee322ccf8bcf3607cde1.

Sign-Speak and the target assistants are third-party services subject to their own terms and availability. This extension is independent and is not endorsed by them.

The hosted service uses Debian FFmpeg with libx264; no FFmpeg executable is included in the Chrome ZIP.
