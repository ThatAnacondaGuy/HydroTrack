# Measure, then test, then print

Every printed part is sized round the bought parts it holds. These values come from official datasheets where one exists. Where none exists, they come from listings, or from parts you'll only know once you buy them. Clone boards and CPVC fittings differ between sellers, so the only way to print an exact fit is:

1. **Measure** each value below on your own part. Use digital calipers; take each reading three times and use the largest.
2. **Type it in** at the top of the generator named in the table, then run that generator again: `python make_….py`.
3. **Print the fit tests** in `v2/fit-test/` (run `python make_fit_tests.py` first). Each takes 10–20 minutes.
4. **Only then print the full parts.**

The **Source** column says where each default comes from:
- **std:** a standard. You don't need to measure it.
- **official:** a maker's datasheet.
- **listing:** a seller's page.
- **assumed:** a typical value. Measure it.

## Tap light: `v2/tap-light/print/make_tap_parts.py`

| Constant | Part, and what to measure | Default (mm) | Source |
|---|---|---|---|
| `CELLS["AA"]` | AA cell: diameter × length | 14.5 × 50.5 | std (IEC LR6 maximum; the wells take any AA) |
| `SPRING` | Battery spring: diameter, and its length when squeezed by hand | Ø8.5; squeezed length must be 3.7–5.9 | assumed |
| `PLATE` | Flat battery contact: diameter × thickness | 10 × 0.6 | assumed |
| `RX` | RX480E-4 receiver: width × length × tallest part | 12 × 28 × 8 | listing (28 × 12, 5–8 tall) |
| `ANT` | Receiver's coil antenna: diameter × length | Ø5 × 12 | assumed |
| `CTRL` | Your control perfboard, finished: width × length × tallest part | ≤ 12 × 30 × 7.5 | design limit |
| `LED` | 3 mm LED: body diameter × length to the flange | 3.0 × 5.3 | std (T-1) |
| `SCREW` | Electrodes: M3 × 8 A4 stainless + washer | M3 | std |
| `INSERT_D`, `INSERT_H` | Neoperl laminar insert: outside diameter × height | 21.0 × 13.0 | assumed. **You own one: measure it** |
| `ORING` | O-ring: inside diameter × thickness | 17 × 2 | std metric size |
| `ADAPTER` | Brass M22 × G½ adapter: hex across flats, hex height, M22 length | 27 / 5 / 9 | assumed |
| `G12_*` | G½ thread | ISO 228 | std. Check with fit test **T1** |

## Hub: `v2/hub/print/make_hub_parts.py`

| Constant | Part, and what to measure | Default (mm) | Source |
|---|---|---|---|
| `RELAY` | 2-channel relay board: width × length; centre-to-centre of its M3 holes (across × along); tallest part | 38 × 49.5; 32.5 × 44; 18.5 | listing (Core Electronics) |
| `ESP` | ESP32 DevKit V1 (30-pin): width × length; height to the top of the jumper housings | 28.5 × 51.8; 24.1 | listing (clones are 28.2–28.5 × 51.4–51.8) |
| `TDSB` | DFRobot TDS board: width × length; tallest part | 42 × 32; 5 | official (42 × 32) |
| `BUCK` | MP1584 step-down board | 22 × 17 × 4 | listing |
| `TX` | STX882 transmitter board | 15.2 × 12 × 4 | listing |
| `TERM5`, `TERM6` | Screw terminals: pitch (5.08), depth, height | n × 5.08, 8, 11 | std pitch |
| `JACK` | DC jack: hole for its thread; body diameter × length | 8.2; 11 × 14 | listing |
| `GLAND` | PG7 gland: hole; nut across flats | 12.7; 19 | std (PG7 thread 12.5) |
| `RING8` | 8-LED ring: outside × inside diameter | 32 × 18 | listing |
| `SWITCH` | Tactile switch: body and height | 12 × 12 × 5 | assumed (heights vary 4.3–7.3) |

## Valve kit (sensor cover): `v2/pipe-sensors/print/make_sensor_parts.py`

| Constant | Part, and what to measure | Default (mm) | Source |
|---|---|---|---|
| `PZ` | Wall to the centre of the pipe, where the cover goes. The pipe may be closer, never further | 42 | design (same as the v1 valve kit) |
| `PR` | ¾" CPVC pipe: outside diameter ÷ 2 | 11.1 (Ø22.2) | std (CTS ¾") |
| `SENSOR` | YF-S201: length, drum diameter, height to the top of the hall cap, thread length | 61.9, 35.8, 34.4, 11 | listing (manual for the black model). **You own one: measure it** |
| `FTA` | CPVC ¾" × ½" brass female adapter: length, hex across flats, hex length, socket outside diameter, thread depth | 46, 31, 14, 27, 11 | listing (similar ¾" part: 46 long, hex 31) |
| `TEE` | ¾" CPVC tee: end to end, centre to branch end, socket depth, outside diameter | 61.3, 30.7, 17.8, 27 | official (Finolex 20 mm tee). Check your brand |
| `CAPF` | ¾" CPVC end cap: length, socket depth | 21.8, 17.8 | assumed |
| `PROBE` | DFRobot TDS probe head: diameter; length from the back to the needle tips | Ø12, 40 | assumed. **You own one: measure it** |
| `NTC` | 10K NTC steel tip: diameter × length | Ø5 × 25 | listing |
| Valve (for clearance only) | CR05 valve: body length, actuator width × depth × height | 62; 73 × 62 × 70 | listing (v1). Measure when bought |

## Fit tests: `v2/fit-test/`

| File | Tests | Passes when | If not, change |
|---|---|---|---|
| `T1_g12_stub.stl` | Collar's G½ thread | The brass adapter screws on by hand, snug, no wobble | `CLEAR_THREAD` (tap) or the stub's 0.15 mm |
| `T2a_bayonet_nose.stl` + `T2b_bayonet_socket.stl` | Bayonet and O-ring seal | With the O-ring fitted, push up, turn and it clicks; it won't turn back without pushing | `DETENT`, `SEAL_R`, `LUG` |
| `T3_battery_wells.stl` | Battery wells | AA cells slide in and out freely | `WELL_R` |
| `T4_cap_thread.stl` (+ the real `05_outlet_cap`) | Outlet-cap thread | Screws in by hand | `CLEAR_THREAD` |
| `T5_band_snap.stl` (+ the real `04_halo_band`) | Halo band snap | The band clicks on and stays | The bead in `body()` |
| `T6_hub_esp32_posts.stl` | ESP32 seat | The board drops between the four corner lips | `ESP` |
| `T7_hub_relay_posts.stl` | Relay standoffs | The relay's holes sit over the standoffs | `RELAY` |
| `T8_pipe_slot.stl` | Sensor-cover end cap on the pipe | It slips over your pipe with the back flat on the wall | `PZ`, `PR` |

**Printer settings for the tests:** PETG, 0.2 mm layers (0.12 mm for T1 and T4), 3 walls, 20% infill.
