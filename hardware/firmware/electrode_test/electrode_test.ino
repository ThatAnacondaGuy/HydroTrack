// ====================================================================
//  HydroTrack v2 — Test T1: electrode wake-up (no new chips needed)
// ====================================================================
//  What it tells you:
//    1. whether water between two screws can be told apart from the
//       drops left behind after the water stops, and
//    2. which pull-down resistor (R_pd) to fit later in the battery tap
//       unit (the 74HC14 version in design/v2-review.md).
//
//  Wiring (added to the holiday bench rig; nothing old is moved):
//    Screw A (top)     crocodile lead → hole d10 (3V3 column)
//    Screw B (bottom)  crocodile lead → hole e30
//    100k resistor (brown-black-yellow) → holes c30 and c34
//    Jumper a30 → GPIO 8
//    Jumper e34 → a second GND pin on the ESP32 (any pin marked GND/G)
//    The TDS probe stays on GPIO 2: stand it in a GLASS of the same tap
//    water (not in the jug, not in the bucket).
//
//  How to use (Serial Monitor at 115200, "New Line" selected):
//    Pour tap water through the tube for 4–6 s, stop, and wait for the
//    line "pour N done" (about 15 s after you stop). Do it 20 times.
//    The summary prints by itself after pour 20.
//    Commands:  s = summary now   t = TDS now   r = start again
//
//  The LED on the board:
//    dim blue = waiting   green = water touches both screws
//    off = switched off   amber = drops would still keep the tap awake
// ====================================================================

const int PIN_E = 8, PIN_TDS = 2, PIN_NTC = 1, PIN_RGB = 48;
const float R_REF = 100000.0f;        // the 100k resistor from c30 to c34
const float VCC_MV = 3300.0f;         // the 3V3 pin
const float ON_BELOW = 300000.0f;     // under 300 kΩ = water touches both screws
const float ON_MARGIN = 3.0f;         // R_pd ≥ 3 × worst flowing (input ≥ 75% of supply)
const float OFF_MARGIN = 0.25f;       // R_pd ≤ 0.25 × lowest after stop (input ≤ 20%)
const float SEP = ON_MARGIN / OFF_MARGIN;  // so "after stop" must be ≥ 12 × "flowing"
const uint32_t SAMPLE_MS = 50;
const int POURS_NEEDED = 20;
const float SMOOTH = 0.28f;           // ≈ the 1 µF capacitor of the real circuit (τ ≈ 150 ms)

// ---------- helpers ----------
void setLed(uint8_t r, uint8_t g, uint8_t b) { rgbLedWrite(PIN_RGB, r, g, b); }

String ohms(float r) {
  char b[24];
  if (r >= 1e8f) return String("> 100 MΩ (dry)");
  if (r >= 1e6f) snprintf(b, sizeof b, "%.1f MΩ", r / 1e6f);
  else snprintf(b, sizeof b, "%.0f kΩ", r / 1e3f);
  return String(b);
}

float readTempC() {                    // bench rig thermistor: 3V3 –[10k]– GPIO 1 –[NTC]– GND
  float v = analogReadMilliVolts(PIN_NTC) / 1000.0f;
  if (v < 0.01f || v > 3.29f) return 25.0f;
  float r = 10000.0f * v / (3.3f - v);
  return 1.0f / (log(r / 10000.0f) / 3950.0f + 1.0f / 298.15f) - 273.15f;
}

float readTdsPpm() {                   // DFRobot formula with temperature correction
  float v = 0;
  for (int i = 0; i < 10; i++) { v += analogReadMilliVolts(PIN_TDS); delay(2); }
  v = v / 10.0f / 1000.0f;
  float cv = v / (1.0f + 0.02f * (readTempC() - 25.0f));
  return (133.42f * cv * cv * cv - 255.86f * cv * cv + 857.39f * cv) * 0.5f;
}

float modelStreamOhms(float uScm) {    // same model as design/v2-checks.py
  float rho = 1.0f / (uScm * 1e-4f);
  float pin = rho / (2.0f * PI * 5e-3f) * log(2.0f * 5e-3f / 0.5e-3f);
  float col = rho * 10e-3f / (PI * 5e-3f * 5e-3f);
  return 2.5f * (2.0f * pin + col);
}

struct Std { float v; const char *bands; };
const Std STD[] = {
  {10e3, "brown-black-orange"}, {15e3, "brown-green-orange"}, {22e3, "red-red-orange"},
  {33e3, "orange-orange-orange"}, {47e3, "yellow-violet-orange"}, {68e3, "blue-grey-orange"},
  {100e3, "brown-black-yellow"}, {150e3, "brown-green-yellow"}, {220e3, "red-red-yellow"},
  {330e3, "orange-orange-yellow"}, {470e3, "yellow-violet-yellow"}, {680e3, "blue-grey-yellow"},
  {1e6, "brown-black-green"}};

// ---------- measuring ----------
float smoothMv = 0;

float readWaterOhms() {
  analogReadMilliVolts(PIN_E); analogReadMilliVolts(PIN_E);     // settle after the other pins
  uint32_t sum = 0, n = 0, t0 = millis();
  while (millis() - t0 < 20) { sum += analogReadMilliVolts(PIN_E); n++; delayMicroseconds(400); }  // 20 ms cancels 50 Hz hum
  float mv = (float)sum / n;
  smoothMv += SMOOTH * (mv - smoothMv);
  float m = smoothMv;
  if (m < 25.0f) return 1e9f;            // nothing between the screws
  if (m > 3050.0f) m = 3050.0f;          // top of the ADC: water under ~8 kΩ
  return R_REF * (VCC_MV / m - 1.0f);
}

// ---------- test state ----------
enum State { IDLE, FLOWING, DRAINING };
State state = IDLE;
int pourNo = 0, onCount = 0, offCount = 0, againCount = 0, blipCount = 0;
uint32_t tOn = 0, tStop = 0, tOff = 0;
bool stopSeen = false, stuck = false, needDry = false;
float flowLogSum = 0, flowWorst = 0, afterMin = 1e12f;
int flowN = 0;
// the last 0.5 s of "flowing" readings wait here before they count, so the
// moment the water stops (readings rising) never counts as flowing water
const int PEND = 10;
float pend[PEND]; int pendN = 0, pendHead = 0;

// totals
int done = 0, passed = 0, slowOff = 0, stuckN = 0, blips = 0;
float allFlowWorst = 0, allAfterMin = 1e12f;
uint32_t slowestOffMs = 0;
float tdsSum = 0; int tdsN = 0;

void resetAll() {
  state = IDLE; pourNo = done = passed = slowOff = stuckN = blips = 0;
  allFlowWorst = 0; allAfterMin = 1e12f; slowestOffMs = 0; tdsSum = 0; tdsN = 0;
  onCount = offCount = againCount = blipCount = 0; needDry = false;
  setLed(0, 0, 20);
}

void printSummary() {
  Serial.println();
  Serial.printf("=== Summary after %d pours ===\n", done);
  if (done == 0) { Serial.println("No pours finished yet."); return; }
  float rMin = ON_MARGIN * allFlowWorst, rMax = OFF_MARGIN * allAfterMin;
  Serial.printf("Water between the screws while pouring (worst): %s\n", ohms(allFlowWorst).c_str());
  Serial.printf("Lowest reading 5-15 s after you stopped:       %s  (must be at least %s)\n",
                ohms(allAfterMin).c_str(), ohms(SEP * allFlowWorst).c_str());
  Serial.printf("Switched off within 5 s: %d of %d (slowest %.1f s)   stuck on: %d   blips: %d\n",
                done - slowOff - stuckN, done, slowestOffMs / 1000.0f, stuckN, blips);
  if (tdsN) {
    float ppm = tdsSum / tdsN, ec = ppm * 2.0f;
    Serial.printf("Your water: TDS about %.0f ppm = about %.0f uS/cm. The paper model predicted ~%s while pouring.\n",
                  ppm, ec, ohms(modelStreamOhms(ec)).c_str());
  }
  int pick = -1; float best = 1e9f;
  float target = sqrt(rMin * min(rMax, 1e6f));
  for (int i = 0; i < (int)(sizeof STD / sizeof STD[0]); i++) {
    if (STD[i].v < rMin || STD[i].v > rMax) continue;
    float d = fabsf(log(STD[i].v / target));
    if (d < best) { best = d; pick = i; }
  }
  if (pick >= 0) Serial.printf("R_pd for the tap unit: between %s and %s -> fit %s (%s)\n",
                               ohms(rMin).c_str(), ohms(rMax).c_str(), ohms(STD[pick].v).c_str(), STD[pick].bands);
  else Serial.println("R_pd for the tap unit: NO value works - the drops look too much like flowing water.");
  bool pass = pick >= 0 && passed == done && done >= POURS_NEEDED;
  if (pass) Serial.println("RESULT: PASS");
  else {
    Serial.print("RESULT: NOT YET - ");
    if (done < POURS_NEEDED) Serial.printf("only %d of %d pours. ", done, POURS_NEEDED);
    if (pick < 0 || stuckN) Serial.print("Drops bridge the screws: move them further apart or add a ridge between them. ");
    if (slowOff) Serial.print("Slow to switch off: the water drains slowly past the bottom screw; keep 15 mm of tube below it. ");
    Serial.println();
  }
  Serial.println();
}

void finishPour(const char *note) {
  uint32_t offMs = (tOff && tOff > tStop) ? tOff - tStop : 0;
  bool ok = !stuck && tOff && offMs <= 5000 && afterMin >= SEP * flowWorst;
  done++; if (ok) passed++;
  if (stuck) stuckN++; else if (offMs > 5000) slowOff++;
  if (offMs > slowestOffMs) slowestOffMs = offMs;
  if (flowWorst > allFlowWorst) allFlowWorst = flowWorst;
  if (afterMin < allAfterMin) allAfterMin = afterMin;
  Serial.printf("pour %d done: flowing worst %s | off after %s | lowest 5-15 s after stop %s -> %s%s\n",
                pourNo, ohms(flowWorst).c_str(),
                stuck ? "NEVER (stuck)" : String(String(offMs / 1000.0f, 1) + " s").c_str(),
                ohms(afterMin).c_str(), ok ? "OK" : "PROBLEM", note);
  state = IDLE; onCount = 0; needDry = stuck; setLed(0, 0, 20);
  if (done == POURS_NEEDED) printSummary();
}

void startPour(uint32_t now) {
  pourNo++; state = FLOWING; tOn = now; tOff = 0;
  flowLogSum = 0; flowN = 0; flowWorst = 0; afterMin = 1e12f;
  stopSeen = false; stuck = false; offCount = againCount = blipCount = 0; pendN = pendHead = 0;
  setLed(0, 40, 0);
  Serial.printf("pour %d: water ON\n", pourNo);
}

void commitOldest() {                  // a reading older than 0.5 s now counts as flowing
  float v = pend[pendHead]; pendHead = (pendHead + 1) % PEND; pendN--;
  flowLogSum += log(v); flowN++; if (v > flowWorst) flowWorst = v;
}

float flowMean() {                     // typical flowing reading, including the waiting ones
  float sum = flowLogSum; int n = flowN;
  for (int i = 0; i < pendN; i++) { sum += log(pend[(pendHead + i) % PEND]); n++; }
  return n ? exp(sum / n) : 0;
}

void declareStuck(uint32_t now, const char *why) {
  stuck = true; state = DRAINING; tStop = now; setLed(40, 20, 0);
  Serial.printf("pour %d: STUCK ON - %s\n", pourNo, why);
}

void step(float r, uint32_t now) {
  if (state == IDLE) {
    if (needDry) {                                         // after a stuck pour, wait for the screws to clear
      if (r > ON_BELOW) { needDry = false; Serial.println("screws are clear again - ready for the next pour"); }
      return;
    }
    if (r < ON_BELOW) { if (++onCount >= 2) startPour(now); }
    else onCount = 0;
    return;
  }
  if (state == FLOWING) {
    uint32_t el = now - tOn;
    if (flowN == 0 && pendN == 0 && el < 2000 && r > ON_BELOW) {   // touched for a moment only
      if (++blipCount >= 3) {
        blips++; pourNo--; state = IDLE; onCount = 0; setLed(0, 0, 20);
        Serial.println("blip: water touched both screws for under a second (a splash or a drop) - not counted");
      }
      return;
    }
    blipCount = 0;
    if (el < 1000) return;                                   // ignore the first splash
    float mean = flowMean();
    if (!stopSeen) {
      if (flowN + pendN >= 5 && r > 3.0f * mean) {           // the water has stopped
        stopSeen = true; tStop = now; offCount = 0; pendN = pendHead = 0;   // drop the rising readings
        if (flowN == 0) {
          pourNo--; state = IDLE; onCount = 0; setLed(0, 0, 20);
          Serial.println("pour too short - pour for 4-6 s. Not counted.");
        }
        return;
      }
      if (r < ON_BELOW) {
        if (pendN == PEND) commitOldest();
        pend[(pendHead + pendN) % PEND] = r; pendN++;
      }
      if (el > 15000) declareStuck(now, "the screws stayed joined for 15 s. If you poured for only 4-6 s, a drop is joining them.");
      return;
    }
    if (r < 1.5f * mean) { stopSeen = false; return; }      // still pouring after all
    if (r > SEP * flowWorst) {
      if (++offCount >= 2) {
        tOff = now; state = DRAINING; setLed(0, 0, 0);
        Serial.printf("pour %d: OFF %.1f s after the water stopped\n", pourNo, (tOff - tStop) / 1000.0f);
      }
    } else offCount = 0;
    if (now - tStop > 30000) declareStuck(now, "30 s after the water stopped, drops still join the screws.");
    return;
  }
  // DRAINING: watch the drops for 15 s after the stop
  uint32_t since = now - tStop;
  if (since >= 5000 && r < afterMin) afterMin = r;
  if (!stuck) {
    if (r < SEP * flowWorst) setLed(40, 20, 0); else setLed(0, 0, 0);
    if (r < ON_BELOW) { if (++againCount >= 10) { finishPour("  (next pour started early)"); startPour(now); return; } }
    else againCount = 0;
  }
  if (since >= 15000) finishPour("");
}

void handleCommand(String cmd) {
  cmd.trim();
  if (cmd == "s") printSummary();
  else if (cmd == "t") {
    float ppm = readTdsPpm();
    Serial.printf("TDS now: %.0f ppm = about %.0f uS/cm%s\n", ppm, ppm * 2.0f, ppm < 5 ? "  (is the probe in the glass?)" : "");
  } else if (cmd == "r") { resetAll(); Serial.println("Start again: pour 1 whenever you are ready."); }
  else if (cmd.length()) Serial.println("Commands: s = summary, t = TDS now, r = start again");
}

void setup() {
  Serial.begin(115200);
  analogReadResolution(12);
  pinMode(PIN_E, INPUT);
  resetAll();
  delay(1500);
  Serial.println("HydroTrack v2 test T1 (electrode wake-up).");
  Serial.println("Stand the TDS probe in a glass of the same tap water. Then pour through the tube for 4-6 s,");
  Serial.println("stop, and wait for 'pour N done'. 20 pours. Commands: s = summary, t = TDS now, r = start again");
}

void loop() {
  if (Serial.available()) handleCommand(Serial.readStringUntil('\n'));
  static uint32_t last = 0, lastIdlePrint = 0;
  uint32_t now = millis();
  if (now - last < SAMPLE_MS) return;
  last = now;
  float r = readWaterOhms();
  step(r, now);
  if (state == IDLE && now - lastIdlePrint >= 10000) {
    lastIdlePrint = now;
    float ppm = readTdsPpm();
    if (ppm >= 5) { tdsSum += ppm; tdsN++; }
    Serial.printf("waiting | screws: %s | TDS %.0f ppm (about %.0f uS/cm)%s\n", ohms(r).c_str(), ppm, ppm * 2.0f,
                  ppm < 5 ? " - is the TDS probe in the glass?" : "");
  }
}
