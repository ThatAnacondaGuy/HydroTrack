// =====================================================================
//  HydroTrack hub v2: pins and behaviour
//  Your Wi-Fi and MQTT details go in secrets.h (copy secrets.example.h).
// =====================================================================
#pragma once

// ---- Pins (ESP32 DevKit V1, 30-pin) ----
#define PIN_RELAY1 26        // relay 1: valve control wire (CR05 red)            (same as v1)
#define PIN_RELAY2 27        // relay 2: open wire, only for 3-wire valves        (same as v1)
#define PIN_FB_OPEN 32       // valve feedback: fully open (CR05 green)            (same as v1)
#define PIN_FB_CLOSED 33     // valve feedback: fully closed (CR05 white)          (same as v1)
#define PIN_RING 13          // WS2812B 8-LED ring DIN                             (same as v1)
#define PIN_BUTTON 14        // push button to GND                                 (same as v1)
#define PIN_FLOW 4           // NEW: YF-S201 yellow wire (sensor powered from 3V3, as on the bench rig)
#define PIN_TDS 34           // NEW: DFRobot TDS board "A" (ADC1, input only)
#define PIN_NTC 35           // NEW: 3V3 -[10k]- GPIO 35 -[NTC]- GND (ADC1, input only)
#define PIN_TX433 18         // NEW: STX882 DATA (STX882 VCC on 3V3, not 5V)

// ---- Valve wiring (unchanged from v1) ----
#define RELAY_ACTIVE_LOW 1   // most relay modules switch on when IN is LOW
// Wire relay 1 NC -> valve red. Relay off = water on, so a restart or a
// crash never shuts the house's water. Set to 0 if you wired NO instead.
#define RELAY_ON_CLOSES 1
#define THREE_WIRE_VALVE 0   // 1 = valve with separate close (relay 1) and open (relay 2) wires
#define USE_FEEDBACK 1       // 0 if your valve has no feedback wires
#define FEEDBACK_ACTIVE_LOW 1
#define VALVE_TRAVEL_MS 8000 // a 5 s valve, plus margin. Without feedback this is the assumed travel time.

// ---- Flow sensor (put your calibration-logger results here) ----
#define PULSES_PER_LITRE 450.0f   // YF-S201 datasheet: F (Hz) = 7.5 x Q (L/min) -> 450 pulses per litre
#define MIN_PULSES_PER_S 2        // fewer than this in a second counts as "no water" (about 0.27 L/min)
#define GLITCH_US 1000            // ignore pulses closer than 1 ms (the sensor tops out near 225 Hz)

// ---- Water quality ----
#define TDS_K 1.0f                // TDS calibration factor: set it against a TDS pen
#define ADC_SUPPLY_V 3.3f         // the 3V3 rail feeding the thermistor divider

// ---- Behaviour (all can be changed later from the phone page) ----
#define DEFAULT_BUDGET_L 540      // litres per day for the home. CPHEEO's urban norm is 135 L per person: 4 people = 540
#define DEFAULT_RUN_LIMIT_MIN 20  // water running non-stop this long -> warning, then auto-close countdown
#define RUN_ALERT_LPM 1.5f        // only flow at least this fast counts as "a tap left running". A smaller
                                  // steady flow (a dripping toilet, a slow leak) is left to the night leak
                                  // check, so it is reported instead of shutting the house's water at night
#define AUTO_CLOSE_S 120          // countdown before the water shuts (same as v1)
#define AWAY_CONFIRM_S 5          // in away mode, water must run this long before the valve shuts
#define LONG_PRESS_MS 3000        // hold the button 3 s to switch away mode (same as v1)

// ---- Tap lights (433 MHz) ----
// The 4 data bits sent for each colour. The RX480E maps one bit to each
// output. If a test from the phone page lights the wrong colour, swap
// these numbers round. Order: green, amber, red, off.
#define LIGHT_DATA { 0x1, 0x2, 0x4, 0x8 }
#define LIGHT_REPEATS 4           // frames per burst (180 ms)
#define PAIR_SECONDS 20           // how long "Pair tap lights" keeps sending

// ---- MQTT (control from outside the house) ----
// 0 = off: no extra library needed. 1 = on: install "PubSubClient" by
// Nick O'Leary from the Library Manager first, and fill in secrets.h.
#ifndef USE_MQTT
#define USE_MQTT 0
#endif

// ---- Other ----
#define RING_LEDS 8
#define RING_BRIGHTNESS 50        // 0-255
#define TZ_OFFSET_S 19800         // India, UTC+5:30
#define LIVE_PUBLISH_MS 5000      // MQTT telemetry every 5 s while water runs, every 60 s otherwise
