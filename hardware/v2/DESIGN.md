# HydroTrack v2: final design (Hub + Valve kit + Tap Light)

**Status (4 Dec 2026):**
- **Done:** full CAD for all three pieces. Printable STL files. Collision checks and motion checks pass. Fit-test prints are ready.
- **Not done:** nothing has been printed or tested on a real tap or pipe yet.
- **Round 2 is unchanged:** v1 stays in the round-2 video and deck. v2 is what comes next.

**To view it in 3D:** open `v2/index.html` through the `hydrotrack-v2` preview server (port 8767).
- Choose **Everything**, **Valve kit**, **Hub** or **Tap light**.
- Choose **Assembled**, **Exploded** or **X-ray**.
- The light buttons show the four states.

**Before printing, read `v2/MEASURE.md`.** It lists every size to check on your own parts, and the fit tests to print first.

## Where is everything?

| Part | Where it is | What it does |
|---|---|---|
| **Motorised valve** (12 V, ¾", CR05 type) | On the main pipe, just after the sensor cover | Shuts the house's water. The hub closes it when you're away, when a tap is left running, or from its button or the app. This is the same valve and the same away-mode logic as v1, now in `firmware/hub_v2` |
| **Flow sensor** (YF-S201) | Inside the white sensor cover, on the pipe | Counts every litre. Water has to run through it, so it can't go in the wall box |
| **TDS probe** | In a ¾" tee under the sensor cover, branch pointing down | Water quality. A printed spacer lifts it so its needles sit in the flowing water |
| **Thermistor** (10K NTC) | Zip-tied with thermal paste to the brass adapter next to the flow sensor, under the cover | Water temperature, used to correct the TDS reading |
| **Hub** (ESP32, relay, TDS board, 433 MHz transmitter) | On the wall near the valve | Reads all three sensors through one 6-core cable, drives the valve, and tells the tap lights which colour to show |
| **Tap lights** | On each tap | Glow with the hub's colour, all the way round their top, while their tap is open |

**Firmware.** `firmware/hub_v2` runs the v2 hub:
- It keeps v1's valve control, away mode and auto-close.
- It adds whole-home flow counting, TDS and temperature readings, a night leak check, and the 433 MHz colour broadcast to the tap lights.
- It compiles for the ESP32 DevKit V1 with no warnings, and it passes a full simulated day on a computer.
- It has not run on real hardware yet.

Wiring and setup: `firmware/hub_v2/README.md`.

**Order on the pipe** (water flows left to right): tank → **sensor cover** (adapter, flow sensor, adapter, tee with the probe) → union → **valve** → house.

The sensors sit *before* the valve. When it shuts, they stay full of water, so the TDS probe never dries out.

## Design language

Three shapes, one family:
- a **soft square** on the wall (the hub);
- a **soft bar** on the pipe (the valve kit's cover);
- a **soft cylinder** on the tap (the tap light).

| Material | Used for |
|---|---|
| Porcelain-white PETG, matte | Every main body |
| Graphite PETG | The hub's base and chin, the sensor cover's end caps, the tap light's battery lid. These give dark shadow lines where parts meet |
| Natural (clear) PETG, 100% infill | The hub's halo ring and the tap light's halo band, so they glow evenly |
| Chrome (bought) | The brass tap adapter |

**Details**
- 45° chamfers on the front edges, which also let the parts print face down with no supports.
- Fine vertical flutes on the tap light (the v1 look).
- No screws on any front face.

## Tap Light: Ø54 × 84 mm, 3 × AA

**The glow.** A clear band 10 mm tall runs **all the way round the top**, just under the collar. Nine 3 mm LEDs light it from inside: green, amber and red, three of each, at 30°, 150° and 270°, shining sideways through small windows.

A real LED strip would draw about 100 mA and flatten 3 × AA in a few weeks. The nine LEDs draw about 5 mA, so a basin light lasts about a year.

**How it works**
1. Water runs through a Ø12 mm bore.
2. Two M3 A4 stainless screws in the bore wall (13 mm apart; the lower one 15 mm above the laminar insert) close the circuit through the water.
3. That wakes the **74HC14** Schmitt trigger, which switches an **AO3401** on.
4. The AO3401 powers the **RX480E-4** receiver, set to interlock mode: channel 1 = green, channel 2 = amber, channel 3 = red, channel 4 = off.

**Inside, seen from above**
- The AA cells sit at 90°, 210° and 330°, on a 16.2 mm radius round the bore.
- Three pockets sit between them:
  - 270°: the receiver, with its coil antenna above it;
  - 30°: the control board;
  - 150°: the electrode screw heads with sealing washers.
- The top of every pocket holds a small LED board.
- The LED wires run round the bayonet nose in a channel under the lid.

**Battery change** (about once a year at a basin):
1. Push the light up, turn it anticlockwise (seen from above) and pull it down.
2. Lift the graphite lid and swap the cells.
3. Push up and turn clockwise until it clicks and the dots line up.

The collar stays on the tap. Unlocking turns the way that tightens the collar's G½ thread, so taking the light off never loosens it.

**Cleaning:** unscrew the outlet cap to take out the laminar insert.

| Printed part | File | Size (mm) | Print |
|---|---|---|---|
| Body | `tap-light/print/01_body.stl` | 54 × 54 × 80.7 | Upright, 3 walls, 20% gyroid |
| Battery lid (graphite) | `02_battery_lid.stl` | 47.8 × 47.8 × 4.4 | Top face down |
| Collar (G½ stub + bayonet socket) | `03_collar.stl` | 54 × 54 × 20.8 | Stub up, 0.12 mm layers |
| Halo band, 360° (natural PETG) | `04_halo_band.stl` | 54 × 54 × 10 | Flat, 100% infill. Slides on from the top and clicks on |
| Outlet cap | `05_outlet_cap.stl` | 30.4 × 30.3 × 11.6 | Flange down, 0.12 mm layers |

**Bought parts, about ₹1,000 per tap light.**
- RX480E-type receiver: "₹300" (IndiaMART listing, ex-GST).
- Neoperl M22 laminar insert: "₹250" (your purchase order).
- 74HC14, AO3401 on a SOT-23 adapter, R_pd (the value test T1 prints), 1 µF, perfboard: ~₹50.
- 9 × 3 mm LEDs: ~₹20.
- AA springs and contacts: ~₹30.
- Brass M22 × G½ adapter: ~₹150.
- O-ring 17 × 2, 2 × M3 × 8 A4 screws with washers: ~₹20.
- 3 × AA cells: ~₹75.
- PETG, about 70 g: ~₹90.

## Valve kit: sensor cover 214 × 90 × 65 mm, plus the valve

**The cover**
- A white bar with soft chamfered edges, on the pipe just before the valve.
- **Graphite end caps** clip round the pipe and screw to the wall with two screws each. They sit behind the cover, so the screws are hidden.
- The **white cover** slides on from the front over the caps' lips. Two hidden M3 screws from underneath hold it.
- The bottom has three small drain holes: cold pipes sweat in the monsoon.
- The left end cap has a shelf for the **6-way terminal block**, the same wiring order as the hub. It also carries the **PG7 gland** for the one cable to the hub. So you can take the cover off without touching any wiring.

**Inside**
- ¾" CPVC × ½" brass female adapter → **YF-S201** (hall cap pointing down, wires to the terminal block) → second adapter → 4 mm of pipe → **¾" tee**.
- The tee's branch points down. It's closed with a stub and an end cap. The **TDS probe** stands inside on the printed **spacer**, and its cable comes out through the cap, sealed with M-seal epoxy putty.
- The **thermistor** is zip-tied to the second brass adapter.

| Printed part | File | Size (mm) | Print |
|---|---|---|---|
| Cover (porcelain white) | `pipe-sensors/print/01_cover.stl` | 202.4 long × 90.4 × 64.3 | Face down on textured PEI. Fits a 220 mm bed |
| Left end cap: gland + terminal shelf (graphite) | `02_end_cap_left.stl` | 64.3 × 90.4 × 50.7 | Outer face down |
| Right end cap (graphite) | `03_end_cap_right.stl` | 64.3 × 90.4 × 22 | Outer face down |
| Probe spacer (white) | `04_probe_spacer.stl` | Ø17.6 × 7 | Flat. The slot lets it slip over the probe cable |

## Hub: 120 × 120 × 42 mm

**Inside**
- Relay board on the left, ESP32 on the right, TDS board at the top centre.
- Step-down board at the top left, STX882 transmitter at the top right.
- Two terminal blocks: 5-way for the valve, 6-way for the sensors.
- Halo, 8-LED ring and button in the middle.
- A 17.3 cm antenna runs round the inside of the walls.

**Fixing**
1. The graphite base hangs on two wall screws.
2. The white cover goes on 1.2 mm high and drops onto two hooks.
3. One hidden M3 screw goes in from underneath.

All cables come out of the graphite chin underneath.

**Radio rules** (from `design/v2-review.md`): 4 repeats every 3 s, about 6% duty; STX882 at 3.3 V; at most 10 mW e.r.p.; a unique 20-bit address per home.

| Printed part | File | Size (mm) | Print |
|---|---|---|---|
| Base + chin (graphite) | `hub/print/01_base.stl` | 118.4 × 119.2 × 39 | Back down |
| Cover (white) | `02_cover.stl` | 120 × 120 × 39 | Face down on textured PEI |
| Halo ring (natural) | `03_halo_ring.stl` | 38 × 38 × 4.3 | Flat, 100% infill |
| Button cap | `04_button_cap.stl` | 20.6 × 20.6 × 4.2 | Flange down |

## Cost of parts (rough; quoted prices are from your purchase order, `valve-box/BUILD.md` or a listing)

| Item | Price |
|---|---|
| **Hub + valve:** valve "₹1,200–2,500", ESP32 "₹400–600", relay "₹100–150", MP1584 "₹60", LED ring + switch "₹120", DC jack + 12 V adapter "₹220–320", STX882 ~₹150–250, terminals and glands ~₹150, CPVC fittings for the valve "₹150–300", PETG ~₹85 | **₹2,600–4,500** |
| **Valve kit sensors + cover:** DFRobot TDS "₹1,429", YF-S201 "₹300", NTC "₹100", 2 brass adapters ~₹300–500, tee + cap + stub ~₹100, M-seal + zip ties ~₹50, terminal + gland ~₹50, screws ~₹30, PETG about 90 g ~₹120 | **₹2,500–2,700** |
| **Each tap light** | **about ₹1,000** |
| **A home with the hub, the valve kit and 4 tap lights** | **about ₹9,100–11,200** |

## What was checked in CAD

- **Tap light**
  - No collisions between any of its parts.
  - The bayonet steps through the push, 40° turn and pull-off with nothing hitting. Without pushing up, a twist either way is blocked.
- **Hub**
  - No collisions between any of its parts, including the full 17.3 cm antenna.
  - The cover slides on lifted and drops onto the hooks. Once seated, it can't be pulled straight off.
- **Valve kit**
  - The cover and caps clear the flow sensor, adapters, tee, cap, probe, thermistor, terminal block and gland.
  - The cover slides on from the front with zero overlap.
- **Every printed part is a single solid body.**
- **Still to check:** everything listed in `MEASURE.md` on your real parts, and the eight fit tests.

## Files

| Folder | Generator | What else is in it |
|---|---|---|
| `v2/tap-light/print/` | `make_tap_parts.py` (`CELL = "AAA"` for a slimmer version) | STLs, `parts.json`, `layout.json`, `stl-bundle.json` |
| `v2/hub/print/` | `make_hub_parts.py` | Same |
| `v2/pipe-sensors/print/` | `make_sensor_parts.py` | Same |
| `v2/fit-test/` | `make_fit_tests.py` | Eight small test prints cut from the three designs |

Each generator runs with `pip install manifold3d numpy`, then `python make_…py`. It rebuilds the STLs and the 3D-view data, and prints its fit check.

## Sources

- [YF-S201 size (61.9 × 35.8 × 34.4 mm, manual)](https://manuals.plus/ae/1005008729937442)
- [YF-S201 (Components101)](https://components101.com/sensors/yf-s201-water-flow-measurement-sensor)
- [DFRobot TDS sensor](https://wiki.dfrobot.com/sen0244/)
- [Finolex 20 mm CPVC tee](https://finolexpipes.com/cpvc-pipes-fittings/tee)
- [¾" CPVC × brass adapter, 46 mm long, hex 31 mm (Zoro)](https://www.zoro.com/zoro-select-cpvc-cpvc-to-brass-adapter-34-pipe-size-socket-cts-x-fnpt-brass-164-314nl/i/G5362576)
- [2-channel relay, 38 × 49.5 mm, holes 32.5 × 44 (Core Electronics)](https://core-electronics.com.au/5v-2-channel-relay-module-10a.html)
- [ESP32 DevKit V1 sizes (mischianti)](https://mischianti.org/doit-esp32-dev-kit-v1-high-resolution-pinout-and-specs/)
- [ESP32 DevKit V1 sizes (Fritzing forum)](https://forum.fritzing.org/t/doit-esp32-devkit-v1/6158/8)
- [RX480E-4 manual](https://www.mikrocontroller.net/attachment/591429/QIACHIP_RX480E-4_receiver_module_Instructions_manual_433.92MHz_152.pdf)
- [RX480E size (Electropeak)](https://electropeak.com/rx480-e4-wireless-receiver-module-with-learning-4-channel-decoding)
- [RX480E-type receiver listing, India](https://m.indiamart.com/proddetail/rf-qiachip-wireless-433mhz-rf-module-receiver-remote-control-built-in-learning-2851141761997.html)
- [STX882 (NiceRF)](https://nicerf.com/item/433mhz-ask-transmitter-module-stx882)
- [India 433 MHz rules 2022 (DoT)](https://eservices.dot.gov.in/sites/default/files/circular-notifications/the-use-of-low-power-radio-frequency-devices-in-the-frequency-band-433.05-to-434.79-mhz-exemption-from-license-rules-2022.pdf)
