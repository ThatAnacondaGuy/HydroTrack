# HydroTrack — Tap Device Hardware

- `3d-model/` — final compact design v3.1 (Ø61 × 101.7 mm): 3D viewer (`index.html`), Blender model (`.glb`), six printable STL parts and the generator script in `print/`. Print and assembly guide: `3d-model/print/PRINTING.md`.
- `valve-box/` — main-pipe shut-off valve box: 3D viewer with phone app simulation (`index.html`), four printable STL parts and generator in `print/`, build and pipe-fitting guide `BUILD.md`.
- `3d-model-v1/` — first real-parts build, kept for reference.
- `v2/` — version 2 (Dec 2026): the hub, the valve kit (a sensor cover for the flow sensor, TDS probe and thermistor next to the valve) and the ESP32-free tap light with a 360° halo band. It includes a 3D viewer (`v2/index.html`), printable STL parts and their generators, `DESIGN.md` (where everything is, costs, checks), `MEASURE.md` (sizes to check on your own parts) and `fit-test/` (small test prints).
- `firmware/` — tap device and valve box firmware (ESP-NOW between them, MQTT to the dashboard backend), the flow-sensor calibration logger, the v2 hub firmware (`hub_v2/`) and the v2 electrode test (`electrode_test/`). See `firmware/README.md`.
- `wokwi/` — Wokwi simulation of the device firmware.
- `wiring/`, `design/` — breadboard and size-comparison diagrams, the electrode-test wiring, and the v2 review (`design/v2-review.md`).
- `docs/` — technical report and purchase order.
