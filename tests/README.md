# Browser regression fixtures

Use Python 3 + Pillow and Node.js. These fixtures use generated test images only.

```sh
python3 tests/build-fixtures.py
node tests/serve.cjs
```

Open http://127.0.0.1:4173/regression.html?qa=canvas and click `运行回归` once after images load. The 15 checks exercise actual rendering and deterministic synthetic landmark sequences; they do not substitute for camera or device testing.

For native pointer input, run regression, click an ice sphere, then `QA 点击结果`. The selected index should be 0 and open should be [1,0,0] for the first sphere. Click 聚合 and QA 点击结果 to close it.

`QA 打包` calls the same `buildPhotoFile()` used by the real export button, posts its exact UTF-8 bytes to the local fixture server, and links to actual-packed.html. The endpoint writes only that generated test file, accepts at most 1 MB, and is bound to loopback. Do not use this development server to host a production page or personal photos.

Also test the regular upload / replace / export buttons with the native chooser and download. The harness is removed from generated files. Actual file:// opening, OS sharing, physical camera, GPU acceleration, and mobile browser compositing remain separate tests.

`?qa=canvas` freezes time and forces fallback rendering. `?qa=live` runs ordinary animation and exposes rolling measurements in .stage[data-performance]. Do not interpret frozen QA wallFps as animation FPS. Always record the actual renderer; asking for WebGL does not mean WebGL was obtained.

For a second generation, open the first generated file and export again. Compare script/stylesheet bytes, one embedded photo block, UTF-8 declaration near byte zero, image count, and absence of runtime UI. `buildPhotoFile` reconstructs from application-owned nodes, not arbitrary browser DOM.
