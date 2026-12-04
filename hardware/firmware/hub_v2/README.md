# HydroTrack hub v2 (ESP32 DevKit V1)

The hub is the wall box of version 2. It:
- drives the motorised valve, exactly as the v1 valve box does;
- measures the whole home's water with the sensors in the valve kit on the pipe;
- tells every tap light which colour to glow.

**What it does**
- **Valve:** opens and shuts the 12 V motorised valve and checks its feedback wires, as in v1.
- **Water:** counts every litre (YF-S201 flow sensor), reads TDS and water temperature, and keeps today's litres and the last 7 days.
- **Tap lights:** sends green, amber, red or off to every tap light over 433 MHz while water runs.
- **Safety:**
  - shuts the water when a tap has been left running;
  - shuts it at once in away mode;
  - warns of a possible leak if water never stopped at night.
- **Phone page:** `http://hydrotrack.local` on your home Wi-Fi. It works without the internet.
- **MQTT** to the dashboard backend is optional.

**Status:** compiles with no warnings, and passes logic tests and a full simulated day on a computer. **Not yet run on real hardware.**

## Wiring

The valve, the relay, the 12 V supply, the LED ring and the button are wired exactly as in v1: see `valve-box/BUILD.md`. Only the sensors and the radio are new.

| Part | Wire or pin | Goes to |
|---|---|---|
| Relay module | IN1 / IN2 | GPIO **26** / GPIO **27** (as v1) |
| Valve feedback | green (open) / white (closed) | GPIO **32** / GPIO **33** (as v1) |
| WS2812B 8-LED ring | DIN | GPIO **13** (as v1) |
| Button | one leg | GPIO **14**; the other leg to GND (as v1) |
| **YF-S201 flow sensor** | red / black / yellow | **3V3** / GND / GPIO **4** |
| | plus a **10 kΩ resistor** | from GPIO 4 to 3V3 |
| **DFRobot TDS board** | + / − / A | **3V3** / GND / GPIO **34** |
| | probe socket | the TDS probe's two wires |
| **Thermistor (10K NTC)** | 10 kΩ resistor | from 3V3 to GPIO **35** |
| | the NTC | from GPIO 35 to GND |
| **STX882 433 MHz transmitter** | VCC / GND / DATA | **3V3** (not 5 V) / GND / GPIO **18** |
| | ANT | a 17.3 cm wire (a quarter wave) |

**Notes on the new parts**
- **YF-S201:** powered from 3V3, as on your bench rig, so its signal is safe for the ESP32. The extra 10 kΩ resistor is because the cable from the valve kit is long, and the ESP32's own pull-up is weak.
- **STX882:** at 3.3 V it sends less power than at 5 V. India's 433 MHz rules allow 10 mW, and the final power must be checked during type approval.
- **TDS reading:** the board needs the probe and nothing else.

**The 6-core cable** from the valve kit to the hub uses the same terminal order at both ends:

| Terminal | Carries |
|---|---|
| 1 | 3V3 (flow sensor power) |
| 2 | GND (flow sensor and thermistor) |
| 3 | Flow signal (YF-S201 yellow) |
| 4 | Thermistor (to GPIO 35) |
| 5 | TDS probe wire 1 |
| 6 | TDS probe wire 2 |

Keep the cable as short as you can, then check the TDS reading against a TDS pen (see `TDS_K` below).

## Upload

1. **Arduino IDE board:** **DOIT ESP32 DEVKIT V1** (Boards Manager: *esp32 by Espressif*, version 3.x).
2. **Wi-Fi:** copy `secrets.example.h` to `secrets.h` and type in your Wi-Fi name and password. `secrets.h` is ignored by git, so it never reaches GitHub.
3. **Upload,** then open the Serial Monitor at 115200 baud. You should see:
   `HydroTrack hub v2 ready. Tap-light address 3A5C1` (your hub picks its own code the first time it starts).
4. **Phone page:** on your phone, on the same Wi-Fi, open `http://hydrotrack.local`. If that doesn't load, use the IP address printed on the Serial Monitor.

No extra library is needed unless you turn MQTT on (see below).

## Settings in `config.h`

| Setting | Default | What to do |
|---|---|---|
| `PULSES_PER_LITRE` | 450 | The YF-S201 datasheet value. Replace it with your calibration-logger result |
| `TDS_K` | 1.0 | Put the probe and a TDS pen in the same glass of water. New `TDS_K` = pen reading ÷ hub reading |
| `DEFAULT_BUDGET_L` | 540 | Litres per day for the whole home: 135 L per person (the CPHEEO norm) × 4 people. Also changeable on the phone page |
| `DEFAULT_RUN_LIMIT_MIN` | 20 | Minutes of non-stop water before the "left running" countdown. Also on the phone page |
| `RUN_ALERT_LPM` | 1.5 | Only flow this fast counts as "a tap left running". Slower steady flow is left to the night leak check |
| `AUTO_CLOSE_S` | 120 | The countdown before the valve shuts |
| `AWAY_CONFIRM_S` | 5 | In away mode, water must run this long before the valve shuts |
| `LIGHT_DATA` | 1, 2, 4, 8 | Which code bit means green, amber, red and off. Swap them round if a test lights the wrong colour |
| `USE_MQTT` | 0 | 1 turns MQTT on (see below) |

## Pair the tap lights

Every tap light learns the same code: your hub's own code. Do this once per light, before you close it up.

1. Take the light apart until you can reach the RX480E receiver's learn button.
2. Set the receiver to **interlock mode**: press its learn button the number of times its leaflet gives for interlock. Listings disagree on the count, so go by the paper that comes with it.
3. On the phone page, tap **Pair tap lights**. The hub sends its code for 20 s, and the ring spins cyan.
4. Within that time, press the learn button as the leaflet says, so the receiver learns the code.
5. Use the **Green / Amber / Red / Off** test buttons on the phone page. If the colours come out swapped, change `LIGHT_DATA` in `config.h`.

## What it does, and when

| Situation | What the hub does |
|---|---|
| Water starts running | Sends today's colour to the tap lights at once, then again every 3 s while water runs |
| Today's use passes 75 % / 100 % of the budget | The colour turns amber / red. The change is sent at once |
| Water stops | Sends "off" twice, 1.5 s apart |
| Water at 1.5 L/min or more runs non-stop for 20 min | Warning on the phone page and over MQTT, plus a 2 min countdown (an amber arc on the ring). The valve then shuts, unless someone taps "It's me" or auto-close is off |
| Away mode is on and water runs for 5 s | Shuts the valve at once and sends a critical alert |
| Water never stopped for 10 min between 1 and 5 am | "Possible leak" warning at 5 am. It doesn't shut the water |
| Power cut or restart | The valve goes back to how it was. Relay 1 is wired NC, so a crash leaves the water on, as in v1 |
| Radio use | Never more than 10 % of any hour, as India's 2022 rules for 433 MHz require. Refreshes pause at 9 %. An hour of running water uses about 6 % |

Today's litres and the 7-day history are saved every 5 minutes. They survive a restart.

**Button** (as v1): press to close or open the water; hold for 3 s to switch away mode on or off.

**LED ring**

| Colour | Meaning |
|---|---|
| Green / amber / red, breathing | Water running; the colour is today's budget colour |
| Dim white | Water on, nothing running |
| Spinning amber | Valve moving |
| Red | Valve closed |
| Blinking red | Valve stuck |
| Amber arc | "Left running" countdown |
| Purple | Away mode |
| Spinning cyan | Pairing tap lights |
| Green flash | Command received |

## MQTT (optional)

1. Library Manager: install **PubSubClient** by Nick O'Leary.
2. Set `USE_MQTT` to `1` in `config.h`.
3. Fill in the MQTT lines in `secrets.h`.

| Topic | Direction | What |
|---|---|---|
| `hydrotrack/<HOME_ID>/main-line/telemetry` | hub → broker | Whole-home flow, today's litres, temperature and TDS, in the backend's `payloadSchema.ts` format. Every 5 s while water runs, every 60 s otherwise. The hub runs on mains, so `battery` is sent as 0 |
| `hydrotrack/<HOME_ID>/valve-box/status` | hub → broker | Valve, away mode, auto-close, today's litres, budget, TDS, tap-light code (retained) |
| `hydrotrack/<HOME_ID>/<device>/alert` | hub → broker | Left running, water while away, possible leak, valve shut, valve stuck |
| `hydrotrack/<HOME_ID>/valve-box/command` | broker → hub | `{"action":"close"}`, `open`, `dismiss`, `{"action":"away","value":true}`, `{"action":"auto","value":false}`, `{"action":"budget","value":540}`, `{"action":"runLimit","value":20}`, `{"action":"pair"}` |

**Backend note:** `apps/backend/src/config/thresholds.ts` warns at 100 L and raises a critical alert at 150 L **per device per day**. Those numbers were set for one tap. The whole-home `main-line` device will pass them every day, so give `main-line` its own per-home limit (for example, the hub's budget) before relying on the dashboard's consumption alerts.

## How it was checked

**Compile:** no warnings for the ESP32 DevKit V1 (esp32 core 3.3.12), both with MQTT off and with MQTT on against the PubSubClient interface.

**Logic tests on a computer**
- 2,000 random tap-light codes decode back correctly (EV1527, 44.8 ms per frame).
- The budget colours switch at the right points.
- One hour of running water uses 5.9 % of the radio limit.
- A colour change is sent at once, and "off" goes out twice, 1.5 s apart.
- The run timer and the night check work as described above.
- The TDS and thermistor maths give the expected values (190.7 ppm at 0.5 V; 25.00 °C at half supply).

**A full simulated day,** with the whole sketch on a pretend ESP32 (flow, valve, clock and radio):
- amber and red at the right litres;
- the "left running" alert at 20 min and the valve shut at 22 min;
- the away-mode shut-off after 5 s;
- two "off" bursts after every stop;
- yesterday's total moved into the history at midnight;
- the night leak warning at 05:00, without shutting the water;
- radio use never above 6 % of an hour.

That simulation found one real bug, now fixed. A slow night drip used to count as a tap left running, so it shut the water at 1 am and hid the leak.

**Not yet:** tested on the real board, valve, sensors and tap lights.

## Known limits

- **Smallest flow:** the YF-S201 is rated from 1 L/min, and anything under about 0.3 L/min isn't counted. Very small drips need the pressure test idea in `design/v2-review.md`.
- **TDS accuracy:** about ±10 % of full scale, so use it for trends rather than lab results.
- **One-way radio:** the tap lights only listen, so the hub can't tell which tap is open. A transmitter in each tap light would add that later.
