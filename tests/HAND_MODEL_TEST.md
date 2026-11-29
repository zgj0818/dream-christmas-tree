# Hand Landmarker integration test

Reference: https://github.com/Timo8848/gesture-Christmas_tree-3d_with_photo/blob/main/js/gestures.js
Reference model: MediaPipe Hand Landmarker float16/1/hand_landmarker.task; web runtime tasks-vision 0.10.3. The ratio classifier follows reference config (fist < 1.5, pinch < .35, open > 1.7); activation, release, and sequential photo selection retain this project's safeguards. GPU initialization falls back to CPU. Asset loading requires internet.

2026-11-29: tested the same model file locally with Python mediapipe 0.10.21 on CPU, using 2 fps frames cropped from the camera preview in a user-provided recording. Of frames at 6.0–13.5 seconds: 7.5–8.5 open, 9.0 pinch, 10.0 fist, 12.0 pinch, 12.5 fist; 6.0–7.0 and 13.5 no hand; remaining frames include open or neutral. The low-resolution screen-recording crop is not the original camera frame. Video and image data are not in this repository. Python runtime is not the web runtime and this does not validate Android or iOS browser inference, actual latency, GPU execution, camera access, online networking, packaged file behavior, or false positive rates.

Eight synthetic state tests: startup pinch blocked, open arms/scatters, first pinch, held pinch no repeat, release then next pinch, fist gathers, lost hand locks, camera off ignores input. JavaScript scripts parse. No real Android / Xiaomi / HarmonyOS device was available. Do not claim mobile validation or production readiness.
