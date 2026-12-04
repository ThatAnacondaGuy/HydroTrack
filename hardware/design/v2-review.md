# HydroTrack version 2: review of every idea (4 Dec 2026)

**What this is.** Every idea suggested for version 2 was checked against datasheets, Indian rules, published research and worked numbers. Each one ends as KEEP, TEST LATER or REMOVE.

**What it is not.** Nothing here was built or tested on hardware yet. The numbers are paper checks. Section 5 lists the bench tests that turn them into real results.

**Industrial design.** The 3D design of the hub and tap light that follows from this review is in `v2/DESIGN.md`.

**Round 2 is unchanged.** The video, deck and CAD stay as they are. Present version 2 as the next step: "measurement moves into the valve box, so the cost per home drops."

---

## 1. Final decision

| # | Idea | Decision | Why, in one line |
|---|---|---|---|
| 1 | Measure all water at the valve box | **KEEP** | One meter instead of one per tap. Limits below. |
| 2 | Tap unit with no ESP32: electrode wake-up + ready-made 433 MHz receiver + LEDs + 3 × AA | **KEEP** | Every part exists off the shelf. No code runs at the tap. |
| 3 | Valve box sends the light colour to the taps over 433 MHz | **KEEP**, with rules | Legal in India within 10 mW and a 10% duty cycle. Needs type approval before selling. |
| 4 | Move the TDS probe and thermistor into the valve box | **KEEP** | The probe is made for long immersion; mains power; one set per home. |
| 5 | Software: daily-budget colours, runaway-flow shut-off, away/night mode, usage history, aerator-cleaning reminder | **KEEP** | Code only. Most of it is already in `firmware/valve_box`. |
| 6 | Night leak check | **KEEP**, honestly scoped | It catches big continuous flows only. A real 15,000 L/month toilet leak is below the YF-S201's range. |
| 7 | Tap tells the box "I am tap 3" (tap → box radio) | **LATER** | It needs a timer circuit so it doesn't jam the radio. The open tap already shows itself by lighting up. |
| 8 | Pressure sensor: micro-leak test, "water has come" | **TEST LATER** | Moen Flo runs a daily micro-leak test with its valve, but gravity-fed Indian homes are untested. "Water has come" works only on the inlet line. |
| 9 | Better main meter (Class B 15 mm with pulse output) | **TEST LATER** | Catches smaller leaks than the YF-S201. Costs more. |
| 10 | Machine learning to tell which fixture is in use | **LATER** | Research shows it can work, but it needs lots of labelled data. |
| 11 | DIY reed-switch flap | **BACKUP** | Use it only if the electrodes fail the bench tests. |
| 12 | UV-C at the tap | **REMOVE** | It would use most of the battery, and v2 has no chamber. Replaced by an app reminder. |
| 13 | Piezo leak listening on the main pipe | **REMOVE** | Plastic pipe plus pressure under 1 bar is the worst case for acoustic leak detection. My earlier claim overstated this. |
| 14 | Turbidity ("dirty water") sensor | **REMOVE** | The cheap sensor's top isn't waterproof, and it gives relative readings only. |
| 15 | Tank level + pump control | **REMOVE** | Flats share the society tank, and ₹700–1,500 level controllers are already common. Also 230 V safety. |
| 16 | Backup battery in the box | **REMOVE** | The Wi-Fi router is off in a power cut too, and the valve already fails open. Plug the box into an inverter socket. |
| 17 | Water-bill estimate | **REMOVE** | Most flats aren't billed per litre. Show litres instead. |
| 18 | Micro water turbine; FS15LF flow switch | **REMOVE** | Low pressure risk (turbine); too expensive (FS15LF). |
| 19 | Buzzer at the tap | **REMOVE** | No spare receiver channel. A self-flashing red LED does the job. |

**Trade-off to accept.** Version 2 loses per-tap litres and per-tap limits. It becomes a whole-home monitor and shut-off, plus tap lights.
- Whole-home smart shut-offs already exist abroad (Moen Flo, Phyn).
- So the differentiator becomes: built for India's gravity-fed systems, India-priced, and lights at every tap.

---

## 2. Version 2 design that survived the review

### Valve box (mains-powered, on the main line)

- **Brain:** ESP32 (already designed).
- **Valve:** CR05 motorised valve, wired NC so the water stays on if the box restarts (already designed).
- **Flow meter:**
  - Prototype: YF-S201.
  - Product: a Class B pulse-output meter, if test T4 shows the YF-S201 misses too much.
- **Water quality:** DFRobot TDS probe in a CPVC tee with a cable gland, plus a 10k NTC thermistor for temperature correction.
- **Radio:** 433 MHz transmitter module on one GPIO, driven by the rc-switch library (EV1527 protocol).

### Tap unit (battery, no ESP32, no code)

```
3 x AA (+) ──┬───────────────────────────────┬──────────── AO3401 source
             │                               │                │
       electrode A (+)                  74HC14 VCC      AO3401 drain → RX480E-4 VCC
             ┊ water stream (10 mm gap)       │                     ├─ CH1 → green LED + resistor → GND
       electrode B ──┬── 74HC14 input        │                     ├─ CH2 → amber LED + resistor → GND
                     ├─ R_pd (150k*) → GND  74HC14 output ─→ AO3401 gate   ├─ CH3 → flashing red LED + resistor → GND
                     └─ 1 µF → GND                                └─ CH4 → nothing ("off")
```

\* Pick R_pd from the home's water conductivity, which the valve box's TDS probe measures (section 3.1).

**How it works**
1. Water bridges the electrodes, so the 74HC14 input goes high and its output goes low.
2. That low output switches on the AO3401 (P-MOSFET), which powers the receiver.
3. The receiver is set to **interlock mode**, so only one channel is on at a time: green, amber, red, or off.
4. When the water stops, the input drops, the receiver loses power, and the light goes out.

**Why every tap shows the right light.** Only taps that are open have power, so only open taps light up. That is how you find a tap left running.

**Radio rules for the valve box**
- Send a colour burst when flow starts, whenever the colour changes, and as a refresh every **3 s** while water runs.
- Each burst is 4 repeats, about 180 ms.
- When flow stops, send "off" (channel 4) twice.
- Give each home its own 20-bit address, so neighbours' boxes can't change your lights.

---

## 3. The checks, with numbers

All numbers come from `design/v2-checks.py` (paper estimates; assumptions stated).

### 3.1 Electrode switch

**Model.** Two 1 mm stainless pins, 5 mm into a 10 mm stream, 10 mm apart. Aerated water is assumed to conduct 2.5× worse than solid water.

| Water conductivity | Stream between pins | Wet film on the wall between pins |
|---|---|---|
| 100 µS/cm | ~80 kΩ | ~3.3 MΩ |
| 300 µS/cm | ~27 kΩ | ~1.1 MΩ |
| 1000 µS/cm | ~8 kΩ | ~0.33 MΩ |

**What follows from this**
- **The earlier "1 MΩ gate resistor" advice was wrong.** At 300 µS/cm, a wet film would put the input at 47% of the battery voltage, enough to switch on.
  - The pull-down resistor *is* the threshold. 150 kΩ works for roughly 200–500 µS/cm; 470 kΩ for very soft water around 100 µS/cm.
  - One fixed value covers about a 2.5× range of conductivity. So measure your water, then choose.
  - One study of Pune-area groundwater found 205–1284 µS/cm. City tap water is unmeasured here, so check yours.
- **A drop that touches both pins can't be told apart from flow by any resistor value.** Only geometry stops it:
  - a gap of at least 10 mm (a drop is about 4–5 mm);
  - a printed ridge between the electrodes, so a film can't form;
  - pins above the drip tip, in a part that drains fully.
- **The 74HC14 Schmitt trigger is needed.** A bare MOSFET would sit half-on in the grey zone, so the receiver would flicker or brown out. The 1 µF capacitor smooths the bubbly aerated stream.
- **Wear (worst case).** About 25 µA flows only while water runs, which dissolves at most ~10 mg of the + electrode per year at 1 h of flow a day.
  - A 1 × 5 mm pin weighs ~31 mg, so it could be gone in about 3 years. An M3 × 6 screw weighs ~335 mg.
  - **Use a titanium or graphite + electrode, or a full M3 stainless screw.**
  - The metal in the water works out to ~0.2 µg/L, far under BIS IS 10500 limits (iron 1000 µg/L, nickel 20 µg/L).

### 3.2 Tap battery life

Assumed draw: about 10 mA while water runs (receiver ≤5 mA + one LED ~5 mA). When the tap is closed, the draw is ~2 µA.

| Battery | Basin (15 min/day) | Kitchen (60 min/day) | Hostel wash tap (120 min/day) |
|---|---|---|---|
| 3 × AA alkaline | ~700 days | ~180 days | ~90 days |
| 3 × AAA alkaline | ~330 days | ~85 days | ~40 days |

**Use AA.** The v1 ESP32 tap was estimated at about 2 months per charge.

### 3.3 UV-C (why it goes)

The current firmware runs a 6 V × 100 mA LED for 2 minutes after each use. That uses **13–76 mAh per day** (2 to 12 runs), so a 1200 mAh battery lasts **16–94 days on UV-C alone**.

The physics does work where the light reaches: about 190 mJ/cm² on a lit surface 2 cm away. But mesh shadows and scale block it, and v2 has no standing-water chamber. It could come back later in a mains-powered premium unit.

### 3.4 433 MHz in India

The Use of Low Power Radio Frequency Devices in the frequency band 433.05 to 434.79 MHz (Exemption from License) Rules, 2022, G.S.R. 347(E):
- 433.05–434.79 MHz: **10 mW e.r.p., ≤10% duty cycle**, per EN 300 220.
- No licence is needed to use it, but the equipment must be **type approved** before it is sold.

| Sending pattern | Duty cycle | Legal? |
|---|---|---|
| rc-switch default (10 repeats) every 1 s | 45% | No |
| 10 repeats every 3 s | 15% | No |
| 4 repeats every 3 s | **6%** | Yes |

### 3.5 Main-line meter limits

- **The YF-S201's rated range starts at 1 L/min.** A Bengaluru society found a toilet flush leak of about 15,000 L/month, which is only 0.35 L/min continuous. The YF-S201 would miss it.
- **A Class B 15 mm meter** has Qmin = 30 L/h (0.5 L/min) and starts registering below that.
- **For very small drips** you need the pressure test (idea 8). Moen says most flow meters can't see small drips.

### 3.6 Many flats have more than one inlet pipe

A Bengaluru report describes "typically 2 or 3 inlets" per flat. Bengaluru's water board (BWSSB) has required a water meter inside every flat in apartment complexes since 2020, and some societies re-plumbed to one inlet per flat so a single meter would do.

**This affects any main-line box, v1 included.** Target homes with a single inlet, hostel washroom blocks (one box per supply line), or plan one box per inlet.

### 3.7 Pressure sensor

- A ₹149 0–0.5 MPa sensor reads gravity head (10–90 kPa) at only 2–18% of its scale, with ±5 kPa absolute accuracy. It is fine for *changes*: about 8 mV per kPa, so average the readings or add an ADS1115.
- **"Water has come"** only works if the box sits on the municipal inlet. Downstream of the overhead tank, the pressure barely changes.

---

## 4. Moved, removed or corrected from my earlier advice

- **Piezo:** the literature says leak noise in plastic pipe doesn't travel far, and pressure below 1 bar is a challenging case. My statement "that's how professional leak detectors work" applies to pressurised metal mains, not CPVC in homes.
- **Gate resistor:** not 1 MΩ. See 3.1.
- **Turbidity (DFRobot SEN0189):** "top not waterproof", and readings are relative only. It can't judge drinking water (IS 10500 turbidity limit: 1 NTU acceptable, 5 NTU permissible).

---

## 5. Bench tests that decide it (do these before buying in bulk)

| Test | How | Pass |
|---|---|---|
| T1 Electrode switch | `firmware/electrode_test` with the bench rig (wiring: `wiring/electrode_test_step_by_step.svg`). Pour tap water through the screw tube 20 times; it measures the water and prints which R_pd to fit | "RESULT: PASS": off within 5 s every time |
| T2 Drain | Close the tap and time how long the unit stays on. Try 2 electrode positions. | Off within 30 s. If not, use the reed flap (idea 11) |
| T3 Radio | ESP32 + rc-switch sends to an RX480E-4 in interlock mode. Box at its real spot, receiver at the farthest tap. | 20/20 colour changes through the walls |
| T4 Meter floor | Calibration logger, slowest trickle the YF-S201 still counts | Sets what the night check can promise |
| T5 Restriction | Bucket + stopwatch at the farthest tap, with and without the meter in line | Under ~10% flow loss |
| T6 TDS mount | Probe in a tee + gland at house pressure for 24 h | No drips |
| T7 Current | Multimeter in series with the tap unit, water on and off | ~10 mA on, a few µA off |

---

## Sources

- [India 433.05–434.79 MHz exemption rules, 2022 (DoT)](https://eservices.dot.gov.in/sites/default/files/circular-notifications/the-use-of-low-power-radio-frequency-devices-in-the-frequency-band-433.05-to-434.79-mhz-exemption-from-license-rules-2022.pdf)
- [QIACHIP RX480E-4 receiver manual](https://www.mikrocontroller.net/attachment/591429/QIACHIP_RX480E-4_receiver_module_Instructions_manual_433.92MHz_152.pdf)
- [rc-switch supported chipsets (EV1527)](https://github.com/perivar/rc-switch)
- [Moen Flo MicroLeak Test](https://solutions.moen.com/Moen_Flo_Shutoff/Alerts%2C_Notifications%2C_and_Settings/Get_to_Know_Your_Device%3A_MicroLeak_Test)
- [YF-S201 specs (Components101)](https://components101.com/sensors/yf-s201-water-flow-measurement-sensor)
- [Indian water meter standards, Class B flows (Inspectapedia)](https://inspectapedia.com/plumbing/Standards-on-Water-Meters.pdf)
- [Konarak 15 mm AMR meter listing](https://m.indiamart.com/venusindustries-karnataka)
- [Leak noise in plastic pipes (Southampton)](https://eprints.soton.ac.uk/28030)
- [DFRobot TDS sensor](https://wiki.dfrobot.com/sen0244/)
- [DFRobot turbidity sensor SEN0189](https://www.dfrobot.com/product-1394.html)
- [Water meter for every flat (India Water Portal)](https://www.indiawaterportal.org/articles/need-water-meter-every-flat-apartment)
- [BWSSB internal metering (Citizen Matters)](https://citizenmatters.in/bwssb-water-meter-policy-apartments-penalty-64426)
- [HydroSense (UbiComp 2009)](https://ubicomplab.cs.washington.edu/publications/hydrosense)
- [Automatic water level controllers, India listings](https://m.indiamart.com/impcat/automatic-water-level-controller.html)
- [UV-C 3535 LED example datasheet](https://www.lasercomponents.com/fileadmin/user_upload/home/Datasheets/bolb/s3535-dr100-w270-fl-p30-uvc-led-high-power.pdf)
- [Pune-area groundwater conductivity study](https://studia.reviste.ubbcluj.ro/index.php/chemia/article/download/10162/9806/33120)
- [₹149 0–0.5 MPa pressure transducer (Zbotic)](https://zbotic.in/product/0-5mpa-stainless-steel-pressure-transducer-sensor/)
