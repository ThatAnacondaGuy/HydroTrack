# HydroTrack v2 — 3D Printing Guide

## General Instructions (for ALL parts)

- **Material:** **PETG** only (do **not** use PLA — parts sit on wet plumbing/taps and use snap-fits and threads).
- **Supports:** **None** on all parts (STLs are already oriented flat/ready for printing).
- **3 Filaments needed:**
  1. **Matte Porcelain White PETG**
  2. **Graphite (Dark Grey) PETG**
  3. **Natural / Clear (Transparent) PETG** *(undyed transparent PETG — NOT white)*
- **Defaults:** Where not marked special, use standard **0.20 mm layer height, 3 walls, 20% infill**.

---

## Stage 1: Fit Tests — Print First (`v2/fit-test/`)

> Print these first (10–20 minutes each) to verify screw threads, snaps, and board/pipe tolerances before printing the full parts.
>
> **Default colour:** **Matte Porcelain White PETG** *(matches the main bodies' filament shrinkage and tolerances; any spare PETG also works for quick checks)*.

| File Name | What it tests | Material | Colour | Layer Height | Walls | Infill | Orientation & Notes |
|---|---|---|---|---|---|---|---|
| `T1_g12_stub.stl` | Collar G½ thread | PETG | Porcelain White | **0.12 mm** | 3 | 20% | Print as oriented, no supports |
| `T2a_bayonet_nose.stl` | Bayonet nose + O-ring | PETG | Porcelain White | 0.20 mm | 3 | 20% | Print as oriented, no supports |
| `T2b_bayonet_socket.stl` | Bayonet socket | PETG | Porcelain White | 0.20 mm | 3 | 20% | Print as oriented, no supports |
| `T3_battery_wells.stl` | AA battery wells | PETG | Porcelain White | 0.20 mm | 3 | 20% | Print as oriented, no supports |
| `T4_cap_thread.stl` | Outlet-cap thread | PETG | Porcelain White | **0.12 mm** | 3 | 20% | Print as oriented, no supports *(test with real `05_outlet_cap.stl`)* |
| `T5_band_snap.stl` | Halo band snap | PETG | Porcelain White | 0.20 mm | 3 | 20% | Print as oriented, no supports *(test with real `04_halo_band.stl`)* |
| `T6_hub_esp32_posts.stl` | Hub ESP32 seat | PETG | Porcelain White | 0.20 mm | 3 | 20% | Print as oriented, no supports |
| `T7_hub_relay_posts.stl` | Hub relay standoffs | PETG | Porcelain White | 0.20 mm | 3 | 20% | Print as oriented, no supports |
| `T8_pipe_slot.stl` | Pipe end-cap slot | PETG | Porcelain White | 0.20 mm | 3 | 20% | Print as oriented, no supports |

---

## Stage 2: Final Parts

### 1. Tap Light (`v2/tap-light/print/`) — *Print 1 set per tap*

| File Name | Part | Material | Colour | Layer Height | Walls | Infill | Orientation & Special Notes |
|---|---|---|---|---|---|---|---|
| `01_body.stl` | Main body | PETG | **Matte Porcelain White** | 0.20 mm | **3** | **20% gyroid** | Upright, no supports |
| `02_battery_lid.stl` | Battery lid | PETG | **Graphite (Dark Grey)** | 0.20 mm | 3 | 20% | Top face down, no supports |
| `03_collar.stl` | Collar (G½ thread) | PETG | **Matte Porcelain White** | **0.12 mm** | 3 | 20% | Stub up, no supports *(fine layers required for thread)* |
| `04_halo_band.stl` | 360° glowing band | PETG | **Natural / Clear (Transparent)** | 0.20 mm | 3 | **100% solid** | Flat, no supports *(must be 100% infill so LEDs glow evenly)* |
| `05_outlet_cap.stl` | Outlet cap | PETG | **Matte Porcelain White** | **0.12 mm** | 3 | 20% | Flange down, no supports *(fine layers required for thread)* |

### 2. Hub (`v2/hub/print/`) — *Print 1 set*

| File Name | Part | Material | Colour | Layer Height | Walls | Infill | Orientation & Special Notes |
|---|---|---|---|---|---|---|---|
| `01_base.stl` | Base plate + chin | PETG | **Graphite (Dark Grey)** | 0.20 mm | 3 | **20%** | Back down, no supports |
| `02_cover.stl` | Front cover | PETG | **Matte Porcelain White** | 0.20 mm | **3** | 20% | Face down on **textured PEI**, no supports |
| `03_halo_ring.stl` | Glowing halo ring | PETG | **Natural / Clear (Transparent)** | 0.20 mm | 3 | **100% solid** | Flat, no supports *(must be 100% infill so LEDs glow evenly)* |
| `04_button_cap.stl` | Center button cap | PETG | **Matte Porcelain White** | 0.20 mm | 3 | 20% | Flange down, no supports |

### 3. Valve Kit / Pipe Sensors (`v2/pipe-sensors/print/`) — *Print 1 set*

| File Name | Part | Material | Colour | Layer Height | Walls | Infill | Orientation & Special Notes |
|---|---|---|---|---|---|---|---|
| `01_cover.stl` | Sensor cover | PETG | **Matte Porcelain White** | 0.20 mm | 3 | 20% | Face down on **textured PEI**, no supports *(202.4 mm long — fits 220 mm bed)* |
| `02_end_cap_left.stl` | Left end cap | PETG | **Graphite (Dark Grey)** | 0.20 mm | 3 | 20% | Outer face down, no supports |
| `03_end_cap_right.stl` | Right end cap | PETG | **Graphite (Dark Grey)** | 0.20 mm | 3 | 20% | Outer face down, no supports |
| `04_probe_spacer.stl` | TDS probe spacer | PETG | **Matte Porcelain White** | 0.20 mm | 3 | 20% | Flat, no supports |
