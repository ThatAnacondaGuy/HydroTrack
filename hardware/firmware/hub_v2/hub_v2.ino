// =====================================================================
//  HydroTrack hub v2 firmware (ESP32 DevKit V1)
// =====================================================================
//  * Valve: opens and shuts the motorised valve and checks its feedback
//    wires (same as v1). Shuts by itself in away mode, or after a
//    countdown when water has run non-stop too long.
//  * Measures the whole home's water: flow (YF-S201 on the main pipe),
//    TDS and temperature. Keeps today's litres and a 7-day history.
//  * Tap lights: sends the colour (green / amber / red / off) to every
//    tap light over 433 MHz (EV1527 code, the RX480E's language) while
//    water runs, staying under India's 10 % transmit limit.
//  * Night check: if water never stopped between 1 and 5 am, warns of a
//    possible leak.
//  * Button: press = close / open. Hold 3 s = away mode on / off.
//  * Phone page on home Wi-Fi: http://hydrotrack.local
//  * MQTT (optional): the dashboard backend's telemetry / alert / status
//    format, commands on hydrotrack/<HOME_ID>/valve-box/command.
//
//  Board: "DOIT ESP32 DEVKIT V1". MQTT is off by default (USE_MQTT in
//  config.h). To turn it on, install the PubSubClient library and set
//  USE_MQTT to 1.
//  Functions are defined above where they are used (no ctags here).
// =====================================================================

#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <WebServer.h>
#include <ESPmDNS.h>
#include <Preferences.h>
#include <time.h>
#include <esp_random.h>
#include "config.h"
#if USE_MQTT
#include <PubSubClient.h>                     // install "PubSubClient" by Nick O'Leary first
#define HAVE_MQTT 1
#else
#define HAVE_MQTT 0
#endif
#include "hub_logic.h"
#include "web_page.h"
#if __has_include("secrets.h")
#include "secrets.h"
#else
#include "secrets.example.h"
#endif

using ht::Colour;

// ---------------------------------------------------------------------
//  State
// ---------------------------------------------------------------------
enum ValveState : uint8_t { V_OPEN, V_CLOSING, V_CLOSED, V_OPENING, V_FAULT };
static const char *VALVE_NAMES[] = { "open", "closing", "closed", "opening", "fault" };
static ValveState valve = V_OPEN;
static uint32_t valveMoveStart = 0;
static char valveReason[72] = "";

// Water
static volatile uint32_t flowPulses = 0;
static volatile uint32_t lastPulseUs = 0;
static float flowNow = 0;                 // L/min, updated every second
static double litresToday = 0, litresTotal = 0;
static uint32_t lastFlowMs = 0;           // last second with water flowing
static uint32_t flowingSinceMs = 0;
static float tempC = NAN, tdsNow = 0;
static float history[7] = { 0 };          // [0] = yesterday ... [6] = a week ago
static int32_t storedDay = -1;
static uint32_t dayStartMs = 0;

// Settings (saved in flash)
static bool awayMode = false, autoClose = true;
static float budgetL = DEFAULT_BUDGET_L;
static uint16_t runLimitMin = DEFAULT_RUN_LIMIT_MIN;

// Alerts
static ht::RunWatch run;
static ht::NightCheck night;
static bool alertActive = false, runAttended = false;
static uint32_t alertDeadline = 0;
static char alertTitle[48] = "", alertBody[160] = "";
static char nightNote[120] = "";
static uint32_t flashUntil = 0;

// Tap lights
static uint32_t lightAddress = 0;         // 20 bits, unique to this home
static const uint8_t LIGHT_BITS[4] = LIGHT_DATA;
static ht::LightScheduler lights;
static int lastSent = -1;                 // last colour sent (for the page)
static uint32_t pairUntil = 0, lastPairBurst = 0;
static rmt_data_t txBuf[ht::EV_PULSES * LIGHT_REPEATS];

static Preferences prefs;
static WebServer server(80);
#if HAVE_MQTT
#if MQTT_TLS
static WiFiClientSecure netClient;
#else
static WiFiClient netClient;
#endif
static PubSubClient mqtt(netClient);
#endif

// ---------------------------------------------------------------------
//  Time
// ---------------------------------------------------------------------
bool haveTime() { return time(nullptr) > 1700000000; }
uint32_t localEpoch() { return haveTime() ? (uint32_t)time(nullptr) + TZ_OFFSET_S : 0; }
void isoNow(char *out, size_t n) {
  time_t t = time(nullptr); struct tm g; gmtime_r(&t, &g);
  strftime(out, n, "%Y-%m-%dT%H:%M:%SZ", &g);
}

// ---------------------------------------------------------------------
//  Flow sensor interrupt
// ---------------------------------------------------------------------
void IRAM_ATTR onFlowPulse() {
  uint32_t now = micros();
  if (now - lastPulseUs < GLITCH_US) return;
  lastPulseUs = now;
  flowPulses = flowPulses + 1;
}

bool waterOn() { return lastFlowMs && millis() - lastFlowMs < 2500; }

Colour currentColour() {
  if (alertActive) return ht::C_RED;
  return ht::budgetColour((float)litresToday, budgetL);
}

// ---------------------------------------------------------------------
//  LED ring (8 x WS2812B) through the RMT peripheral (as v1)
// ---------------------------------------------------------------------
static rmt_data_t ringBits[RING_LEDS * 24];
static uint8_t ringRGB[RING_LEDS][3];
void ringShow() {
  int i = 0;
  for (int n = 0; n < RING_LEDS; n++) {
    uint8_t grb[3] = { ringRGB[n][1], ringRGB[n][0], ringRGB[n][2] };
    for (int c = 0; c < 3; c++)
      for (int b = 7; b >= 0; b--) {
        bool one = grb[c] & (1 << b);
        ringBits[i].level0 = 1; ringBits[i].duration0 = one ? 8 : 4;
        ringBits[i].level1 = 0; ringBits[i].duration1 = one ? 4 : 8;
        i++;
      }
  }
  rmtWrite(PIN_RING, ringBits, RMT_SYMBOLS_OF(ringBits), RMT_WAIT_FOR_EVER);
}
void ringSet(int n, uint8_t r, uint8_t g, uint8_t b, float k) {
  float s = k * RING_BRIGHTNESS / 255.0f;
  ringRGB[n][0] = r * s; ringRGB[n][1] = g * s; ringRGB[n][2] = b * s;
}

void ringFrame() {
  static uint32_t last = 0;
  uint32_t now = millis();
  if (now - last < 30) return;
  last = now;
  float wave = 0.5f + 0.5f * sinf(now / 300.0f);
  static const uint8_t COL[3][3] = { { 40, 220, 90 }, { 255, 140, 0 }, { 255, 30, 20 } };
  Colour c = currentColour();
  for (int n = 0; n < RING_LEDS; n++) {
    if (now < flashUntil) ringSet(n, 40, 255, 120, 1);                                                      // command received
    else if (valve == V_CLOSING || valve == V_OPENING) ringSet(n, 255, 150, 0, n == (int)((now / 90) % RING_LEDS) ? 1 : 0.15f);
    else if (valve == V_FAULT) ringSet(n, 255, 0, 0, (now / 250) % 2 ? 1 : 0);
    else if (valve == V_CLOSED) ringSet(n, 255, 20, 10, 0.8f);
    else if (alertActive) {                                                                                  // countdown arc
      float left = autoClose ? (float)(int32_t)(alertDeadline - now) / (AUTO_CLOSE_S * 1000.0f) : 1;
      ringSet(n, 255, 140, 0, n < ceilf(left * RING_LEDS) ? 0.4f + 0.6f * wave : 0.05f);
    }
    else if (now < pairUntil) ringSet(n, 0, 200, 255, n == (int)((now / 120) % RING_LEDS) ? 1 : 0.1f);        // pairing tap lights
    else if (WiFi.status() != WL_CONNECTED && strlen(WIFI_SSID) && now < 15000) ringSet(n, 200, 200, 200, n == (int)((now / 120) % RING_LEDS) ? 0.8f : 0);
    else if (awayMode) ringSet(n, 150, 60, 255, 0.25f + 0.25f * wave);
    else if (waterOn()) ringSet(n, COL[c][0], COL[c][1], COL[c][2], 0.45f + 0.55f * wave);                    // water running: today's colour
    else ringSet(n, 180, 200, 220, 0.12f);                                                                   // idle
  }
  ringShow();
}

// ---------------------------------------------------------------------
//  Tap lights: 433 MHz EV1527 bursts through the RMT peripheral
// ---------------------------------------------------------------------
bool txIdle() { return rmtTransmitCompleted(PIN_TX433); }

void sendColour(Colour c) {
  ht::Pulse p[ht::EV_PULSES];
  ht::ev1527Frame(lightAddress, LIGHT_BITS[c], p);
  int i = 0;
  for (int r = 0; r < LIGHT_REPEATS; r++)
    for (int k = 0; k < ht::EV_PULSES; k++) {
      txBuf[i].level0 = 1; txBuf[i].duration0 = p[k].high_us;
      txBuf[i].level1 = 0; txBuf[i].duration1 = p[k].low_us;
      i++;
    }
  rmtWriteAsync(PIN_TX433, txBuf, RMT_SYMBOLS_OF(txBuf));
  lastSent = c;
}

void lightsStep() {
  uint32_t now = millis();
  if ((int32_t)(pairUntil - now) > 0) {                // pairing: green bursts every 0.3 s for 20 s
    if (txIdle() && now - lastPairBurst >= 300) {
      lastPairBurst = now;
      lights.duty.add(now, lights.burstMs);
      sendColour(ht::C_GREEN);
    }
    return;
  }
  int c = lights.tick(now, waterOn() && valve == V_OPEN, currentColour(), txIdle());
  if (c >= 0) sendColour((Colour)c);
}

void testColour(Colour c) {
  if (!txIdle()) return;
  lights.duty.add(millis(), lights.burstMs);
  sendColour(c);
}

// ---------------------------------------------------------------------
//  MQTT
// ---------------------------------------------------------------------
#if HAVE_MQTT
bool mqttOn() { return strlen(MQTT_HOST) && WiFi.status() == WL_CONNECTED; }
#else
bool mqttOn() { return false; }
#endif

void publish(const char *device, const char *kind, const char *json, bool retain = false) {
#if HAVE_MQTT
  if (!mqttOn() || !mqtt.connected()) return;
  char topic[96];
  snprintf(topic, sizeof topic, "hydrotrack/%s/%s/%s", HOME_ID, device, kind);
  mqtt.publish(topic, json, retain);
#else
  (void)device; (void)kind; (void)json; (void)retain;
#endif
}

void publishAlert(const char *device, const char *type, const char *severity, const char *message) {
  char ts[24], json[360];
  isoNow(ts, sizeof ts);
  snprintf(json, sizeof json, "{\"deviceId\":\"%s\",\"zone\":\"%s\",\"type\":\"%s\",\"severity\":\"%s\",\"message\":\"%s\",\"timestamp\":\"%s\"}",
           device, HOME_ID, type, severity, message, ts);
  publish(device, "alert", json);
  Serial.printf("ALERT %s %s: %s\n", device, severity, message);
}

void publishStatus() {
  char ts[24], json[420];
  isoNow(ts, sizeof ts);
  snprintf(json, sizeof json, "{\"deviceId\":\"valve-box\",\"zone\":\"%s\",\"status\":\"online\",\"battery\":0,\"timestamp\":\"%s\","
           "\"valve\":\"%s\",\"away\":%s,\"autoClose\":%s,\"todayLitres\":%.1f,\"budgetL\":%.0f,\"tdsPpm\":%.0f,\"lightAddress\":\"%05lX\"}",
           HOME_ID, ts, VALVE_NAMES[valve], awayMode ? "true" : "false", autoClose ? "true" : "false",
           litresToday, budgetL, tdsNow, (unsigned long)lightAddress);
  publish("valve-box", "status", json, true);
}

// Whole-home telemetry, in the exact shape the dashboard backend validates
// (payloadSchema.ts). The hub runs on mains, so battery is sent as 0.
void publishTelemetry() {
  char ts[24], json[640];
  isoNow(ts, sizeof ts);
  snprintf(json, sizeof json,
           "{\"deviceId\":\"main-line\",\"zone\":\"%s\",\"timestamp\":\"%s\","
           "\"flow\":{\"volumetricRateLpm\":%.2f,\"dailyTotalLiters\":%.2f,\"viscosityCompensated\":false},"
           "\"thermal\":{\"temperatureC\":%.1f,\"scaldRisk\":false},"
           "\"waterQuality\":{\"tdsPpm\":%.0f,\"uvcCycleActive\":false},"
           "\"acoustic\":{\"classification\":\"Normal\",\"confidence\":0,\"frequencyRangeHz\":null},"
           "\"battery\":{\"voltage\":0,\"estDaysRemaining\":0}}",
           HOME_ID, ts, flowNow, litresToday, isnan(tempC) ? 0.0f : tempC, tdsNow);
  publish("main-line", "telemetry", json);
}

// Tiny JSON readers for the command messages (no library needed)
bool jsonStr(const char *js, const char *key, char *out, size_t n) {
  char pat[32]; snprintf(pat, sizeof pat, "\"%s\"", key);
  const char *p = strstr(js, pat); if (!p) return false;
  p = strchr(p + strlen(pat), ':'); if (!p) return false;
  while (*++p == ' ') {}
  if (*p != '"') return false;
  size_t i = 0; p++;
  while (*p && *p != '"' && i + 1 < n) out[i++] = *p++;
  out[i] = 0;
  return true;
}
bool jsonNum(const char *js, const char *key, float *v) {
  char pat[32]; snprintf(pat, sizeof pat, "\"%s\"", key);
  const char *p = strstr(js, pat); if (!p) return false;
  p = strchr(p + strlen(pat), ':'); if (!p) return false;
  while (*++p == ' ') {}
  if (!strncmp(p, "true", 4)) { *v = 1; return true; }
  if (!strncmp(p, "false", 5)) { *v = 0; return true; }
  char *end; *v = strtof(p, &end);
  return end != p;
}

// ---------------------------------------------------------------------
//  Valve (as v1)
// ---------------------------------------------------------------------
void relay(int pin, bool on) { digitalWrite(pin, (on ^ RELAY_ACTIVE_LOW) ? HIGH : LOW); }
bool fbActive(int pin) { return (digitalRead(pin) == LOW) == (bool)FEEDBACK_ACTIVE_LOW; }

void driveValve(bool close) {
#if THREE_WIRE_VALVE
  relay(PIN_RELAY1, close);
  relay(PIN_RELAY2, !close);
#else
  relay(PIN_RELAY1, RELAY_ON_CLOSES ? close : !close);
#endif
}

void requestValve(bool close, const char *why) {
  bool alreadyThere = close ? (valve == V_CLOSED || valve == V_CLOSING) : (valve == V_OPEN || valve == V_OPENING);
  if (alreadyThere) return;
  driveValve(close);
  valve = close ? V_CLOSING : V_OPENING;
  valveMoveStart = millis();
  strlcpy(valveReason, why, sizeof valveReason);
  prefs.putBool("closed", close);
  flashUntil = millis() + 400;
  if (close) alertActive = false;
  Serial.printf("Valve %s: %s\n", close ? "closing" : "opening", why);
  publishStatus();
}

void valveStep() {
  if (valve != V_CLOSING && valve != V_OPENING) return;
  bool closing = valve == V_CLOSING;
  uint32_t t = millis() - valveMoveStart;
  bool reached;
#if USE_FEEDBACK
  reached = fbActive(closing ? PIN_FB_CLOSED : PIN_FB_OPEN);
  if (!reached && t > 2 * VALVE_TRAVEL_MS) {
    valve = V_FAULT;
    publishAlert("valve-box", "Valve Fault", "critical", closing ? "Valve did not reach closed. Check it and turn the red knob by hand." :
                                                                   "Valve did not reach open. Check it and turn the red knob by hand.");
    publishStatus();
    return;
  }
#else
  reached = t > VALVE_TRAVEL_MS;
#endif
  if (!reached) return;
  valve = closing ? V_CLOSED : V_OPEN;
  Serial.printf("Valve %s\n", VALVE_NAMES[valve]);
  publishStatus();
  if (closing) publishAlert("valve-box", "Water Shut Off", "warning", valveReason);
}

// ---------------------------------------------------------------------
//  Alerts
// ---------------------------------------------------------------------
void startRunCountdown(uint32_t runMin) {
  if (alertActive || valve != V_OPEN || runAttended) return;
  alertActive = true;
  alertDeadline = millis() + AUTO_CLOSE_S * 1000UL;
  snprintf(alertTitle, sizeof alertTitle, "Water running for %lu min", (unsigned long)runMin);
  snprintf(alertBody, sizeof alertBody, "Water has run without a break for %lu min (%.0f L today). %s", (unsigned long)runMin, litresToday,
           autoClose ? "It shuts in 2 min unless someone taps “It’s me”." : "Auto-close is off.");
  publishAlert("main-line", "Water Left Running", "warning", alertBody);
}

void alertStep() {
  if (!alertActive) return;
  if (valve != V_OPEN) { alertActive = false; return; }
  if (!run.running) { alertActive = false; return; }   // the water stopped by itself
  if (autoClose && (int32_t)(millis() - alertDeadline) >= 0) requestValve(true, "Auto-closed: water ran too long with nobody answering");
}

void dismissAlert() {
  if (alertActive) runAttended = true;                 // leave this run alone until the water stops
  alertActive = false;
  nightNote[0] = 0;
  flashUntil = millis() + 400;
}

void setAway(bool on) { awayMode = on; prefs.putBool("away", on); flashUntil = millis() + 400; publishStatus(); }
void setAutoClose(bool on) { autoClose = on; prefs.putBool("auto", on); publishStatus(); }
void setBudget(float l) { if (l >= 20 && l <= 10000) { budgetL = l; prefs.putFloat("budget", l); publishStatus(); } }
void setRunLimit(float m) { if (m >= 2 && m <= 240) { runLimitMin = (uint16_t)m; prefs.putUShort("runmin", runLimitMin); } }
void startPairing() { pairUntil = millis() + PAIR_SECONDS * 1000UL; flashUntil = millis() + 400; }

// ---------------------------------------------------------------------
//  Days and saving
// ---------------------------------------------------------------------
void saveWater() {
  prefs.putInt("day", storedDay);
  prefs.putDouble("today", litresToday);
  prefs.putDouble("total", litresTotal);
  prefs.putBytes("hist", history, sizeof history);
}

void newDay(int32_t day) {
  for (int i = 6; i > 0; i--) history[i] = history[i - 1];
  history[0] = (float)litresToday;
  litresToday = 0;
  storedDay = day;
  dayStartMs = millis();
  runAttended = false;
  saveWater();
}

int32_t todayIndex() {
  if (haveTime()) return (int32_t)(localEpoch() / 86400UL);
  return storedDay;                                    // no clock yet: keep the saved day
}

// ---------------------------------------------------------------------
//  Water: flow every second, sensors every 40 ms / 1 s
// ---------------------------------------------------------------------
void flowStep() {
  static uint32_t lastMs = 0, lastPulses = 0, lastSave = 0, lastPub = 0;
  uint32_t now = millis();
  if (now - lastMs < 1000) return;
  uint32_t dt = now - lastMs; lastMs = now;
  noInterrupts(); uint32_t p = flowPulses; interrupts();
  uint32_t d = p - lastPulses; lastPulses = p;
  flowNow = ht::flowLpm(d, dt, PULSES_PER_LITRE);
  double litres = d / (double)PULSES_PER_LITRE;
  litresToday += litres; litresTotal += litres;
  bool flowing = d >= (uint32_t)MIN_PULSES_PER_S;
  if (flowing) { if (!waterOn()) flowingSinceMs = now; lastFlowMs = now; }
  run.update(flowNow >= RUN_ALERT_LPM, now);         // tap-sized flow only; small leaks go to the night check
  if (!run.running) runAttended = false;

  // away mode: any water for a few seconds shuts the valve
  if (awayMode && valve == V_OPEN && flowing && now - flowingSinceMs >= AWAY_CONFIRM_S * 1000UL) {
    requestValve(true, "Away mode: water started running");
    publishAlert("main-line", "Water While Away", "critical", "Water ran while you were away, so the valve was shut.");
  }
  // water left running
  uint32_t runMin = run.runMs(now) / 60000UL;
  if (runMin >= runLimitMin) startRunCountdown(runMin);

  // night leak check
  if (haveTime()) {
    uint32_t sec = localEpoch() % 86400UL;
    if (night.update(sec, flowing, now)) {
      strlcpy(nightNote, "Water never stopped between 1 and 5 am. A toilet or a tap may be leaking.", sizeof nightNote);
      publishAlert("main-line", "Possible Leak", "warning", nightNote);
    }
  }

  // a new day: by the clock, or after 24 h if there is no clock at all
  int32_t day = todayIndex();
  if (storedDay < 0) { storedDay = day < 0 ? 0 : day; dayStartMs = now; }
  else if (day != storedDay) newDay(day);
  else if (!haveTime() && now - dayStartMs >= 86400000UL) newDay(storedDay + 1);

  if (now - lastSave > 300000UL) { lastSave = now; saveWater(); }
  if (now - lastPub > (waterOn() ? (uint32_t)LIVE_PUBLISH_MS : 60000UL)) { lastPub = now; publishTelemetry(); }
}

void sensorStep() {
  static uint32_t lastSample = 0, lastCalc = 0;
  static float buf[30];
  static int n = 0, idx = 0;
  uint32_t now = millis();
  if (now - lastSample >= 40) {
    lastSample = now;
    buf[idx] = analogReadMilliVolts(PIN_TDS) / 1000.0f;
    idx = (idx + 1) % 30;
    if (n < 30) n++;
  }
  if (now - lastCalc >= 1000) {
    lastCalc = now;
    float v = 0;
    for (int i = 0; i < 8; i++) v += analogReadMilliVolts(PIN_NTC);
    float t = ht::ntcC(v / 8.0f / 1000.0f, ADC_SUPPLY_V);
    if (!isnan(t)) tempC = t;
    tdsNow = ht::tdsPpm(ht::median(buf, n), isnan(tempC) ? 25.0f : tempC, TDS_K);
  }
}

// ---------------------------------------------------------------------
//  MQTT commands: hydrotrack/<HOME_ID>/valve-box/command
// ---------------------------------------------------------------------
#if HAVE_MQTT
void onMqtt(char *topic, byte *payload, unsigned int len) {
  char js[256]; len = min(len, (unsigned int)sizeof js - 1); memcpy(js, payload, len); js[len] = 0;
  char action[16]; float v;
  if (!strstr(topic, "/valve-box/command") || !jsonStr(js, "action", action, sizeof action)) return;
  if (!strcmp(action, "close")) requestValve(true, "Closed from the app");
  else if (!strcmp(action, "open")) requestValve(false, "Opened from the app");
  else if (!strcmp(action, "dismiss")) dismissAlert();
  else if (!strcmp(action, "away") && jsonNum(js, "value", &v)) setAway(v != 0);
  else if (!strcmp(action, "auto") && jsonNum(js, "value", &v)) setAutoClose(v != 0);
  else if (!strcmp(action, "budget") && jsonNum(js, "value", &v)) setBudget(v);
  else if (!strcmp(action, "runLimit") && jsonNum(js, "value", &v)) setRunLimit(v);
  else if (!strcmp(action, "pair")) startPairing();
}
#endif

void mqttStep() {
#if HAVE_MQTT
  static uint32_t lastTry = 0, lastStatus = 0;
  if (!mqttOn()) return;
  if (!mqtt.connected()) {
    if (millis() - lastTry < 10000) return;
    lastTry = millis();
    char will[64], willMsg[200], ts[24], cid[48];
    snprintf(will, sizeof will, "hydrotrack/%s/valve-box/status", HOME_ID);
    isoNow(ts, sizeof ts);
    snprintf(willMsg, sizeof willMsg, "{\"deviceId\":\"valve-box\",\"zone\":\"%s\",\"status\":\"offline\",\"battery\":0,\"timestamp\":\"%s\"}", HOME_ID, ts);
    snprintf(cid, sizeof cid, "hydrotrack-%s-hub", HOME_ID);
    if (mqtt.connect(cid, strlen(MQTT_USER) ? MQTT_USER : nullptr, strlen(MQTT_PASS) ? MQTT_PASS : nullptr, will, 1, true, willMsg)) {
      char sub[64];
      snprintf(sub, sizeof sub, "hydrotrack/%s/valve-box/command", HOME_ID); mqtt.subscribe(sub);
      Serial.println("MQTT connected");
      publishStatus();
    }
    return;
  }
  mqtt.loop();
  if (millis() - lastStatus > 60000) { lastStatus = millis(); publishStatus(); }
#endif
}

// ---------------------------------------------------------------------
//  Phone page + JSON API (home Wi-Fi)
// ---------------------------------------------------------------------
void sendState() {
  String s; s.reserve(900);
  char buf[300];
  int left = alertActive ? max(0, (int)((int32_t)(alertDeadline - millis()) / 1000)) : 0;
  snprintf(buf, sizeof buf, "{\"valve\":\"%s\",\"reason\":\"%s\",\"away\":%s,\"autoClose\":%s,\"budget\":%.0f,\"runLimit\":%u,",
           VALVE_NAMES[valve], valveReason, awayMode ? "true" : "false", autoClose ? "true" : "false", budgetL, (unsigned)runLimitMin);
  s += buf;
  snprintf(buf, sizeof buf, "\"today\":%.1f,\"flow\":%.2f,\"running\":%s,\"tds\":%.0f,\"temp\":%s,\"colour\":\"%s\",",
           litresToday, flowNow, waterOn() ? "true" : "false", tdsNow, isnan(tempC) ? "null" : String(tempC, 1).c_str(),
           ht::COLOUR_NAMES[currentColour()]);
  s += buf;
  if (alertActive) {
    snprintf(buf, sizeof buf, "\"alert\":{\"title\":\"%s\",\"body\":\"%s\",\"left\":%d},", alertTitle, alertBody, autoClose ? left : -1);
    s += buf;
  } else s += "\"alert\":null,";
  s += "\"night\":"; s += nightNote[0] ? String("\"") + nightNote + "\"" : String("null");
  s += ",\"history\":[";
  for (int i = 0; i < 7; i++) { if (i) s += ","; s += String(history[i], 0); }
  snprintf(buf, sizeof buf, "],\"lights\":{\"address\":\"%05lX\",\"sent\":\"%s\",\"duty\":%.1f,\"pairing\":%d}}",
           (unsigned long)lightAddress, lastSent >= 0 ? ht::COLOUR_NAMES[lastSent] : "none", lights.duty.duty(millis()) * 100.0f,
           (int32_t)(pairUntil - millis()) > 0 ? (int)((pairUntil - millis()) / 1000) : 0);
  s += buf;
  server.send(200, "application/json", s);
}

void setupWeb() {
  server.on("/", HTTP_GET, []() { server.send_P(200, "text/html", WEB_PAGE); });
  server.on("/api/state", HTTP_GET, sendState);
  server.on("/api/valve", HTTP_POST, []() {
    String a = server.arg("action");
    if (a == "close") requestValve(true, "Closed from the phone");
    else if (a == "open") requestValve(false, "Opened from the phone");
    sendState();
  });
  server.on("/api/dismiss", HTTP_POST, []() { dismissAlert(); sendState(); });
  server.on("/api/settings", HTTP_POST, []() {
    if (server.hasArg("away")) setAway(server.arg("away") == "1");
    if (server.hasArg("auto")) setAutoClose(server.arg("auto") == "1");
    if (server.hasArg("budget")) setBudget(server.arg("budget").toFloat());
    if (server.hasArg("runLimit")) setRunLimit(server.arg("runLimit").toFloat());
    sendState();
  });
  server.on("/api/lights", HTTP_POST, []() {           // ?action=pair  or  ?action=test&colour=green
    String a = server.arg("action");
    if (a == "pair") startPairing();
    else if (a == "test") {
      String c = server.arg("colour");
      for (int i = 0; i < 4; i++) if (c == ht::COLOUR_NAMES[i]) testColour((Colour)i);
    }
    sendState();
  });
  server.begin();
  MDNS.begin("hydrotrack");
}

// ---------------------------------------------------------------------
//  Button (as v1)
// ---------------------------------------------------------------------
void buttonStep() {
  static bool down = false, longDone = false;
  static uint32_t downAt = 0;
  bool pressed = digitalRead(PIN_BUTTON) == LOW;
  uint32_t now = millis();
  if (pressed && !down) { down = true; downAt = now; longDone = false; }
  if (pressed && down && !longDone && now - downAt > LONG_PRESS_MS) { longDone = true; setAway(!awayMode); }
  if (!pressed && down) {
    down = false;
    if (!longDone && now - downAt > 40) {
      if (valve == V_OPEN || valve == V_OPENING) requestValve(true, "Closed with the hub button");
      else requestValve(false, "Opened with the hub button");
    }
  }
}

// ---------------------------------------------------------------------
//  Setup and loop
// ---------------------------------------------------------------------
void setup() {
  // Relays first, so the valve is never driven the wrong way while booting
  pinMode(PIN_RELAY1, OUTPUT); pinMode(PIN_RELAY2, OUTPUT);
  relay(PIN_RELAY1, false); relay(PIN_RELAY2, false);
  pinMode(PIN_FB_OPEN, INPUT_PULLUP); pinMode(PIN_FB_CLOSED, INPUT_PULLUP);
  pinMode(PIN_BUTTON, INPUT_PULLUP);
  pinMode(PIN_FLOW, INPUT_PULLUP);
  Serial.begin(115200);
  analogReadResolution(12);
  rmtInit(PIN_RING, RMT_TX_MODE, RMT_MEM_NUM_BLOCKS_1, 10000000);
  rmtInit(PIN_TX433, RMT_TX_MODE, RMT_MEM_NUM_BLOCKS_2, 1000000);     // 1 us ticks
  rmtSetEOT(PIN_TX433, LOW);                                           // transmitter off between bursts

  prefs.begin("hydrotrack2", false);
  awayMode = prefs.getBool("away", false);
  autoClose = prefs.getBool("auto", true);
  budgetL = prefs.getFloat("budget", DEFAULT_BUDGET_L);
  runLimitMin = prefs.getUShort("runmin", DEFAULT_RUN_LIMIT_MIN);
  storedDay = prefs.getInt("day", -1);
  litresToday = prefs.getDouble("today", 0);
  litresTotal = prefs.getDouble("total", 0);
  prefs.getBytes("hist", history, sizeof history);
  lightAddress = prefs.getUInt("addr", 0);
  if (lightAddress == 0) {                                            // first start: pick this home's own code
    lightAddress = (esp_random() & 0xFFFFFUL) | 1;
    prefs.putUInt("addr", lightAddress);
  }
  // Put the valve back where it was before the restart
  if (prefs.getBool("closed", false)) { driveValve(true); valve = V_CLOSED; strlcpy(valveReason, "Still closed after a restart", sizeof valveReason); }
  else { driveValve(false); valve = V_OPEN; }

  attachInterrupt(digitalPinToInterrupt(PIN_FLOW), onFlowPulse, FALLING);

  WiFi.mode(WIFI_STA);
  if (strlen(WIFI_SSID)) {
    WiFi.begin(WIFI_SSID, WIFI_PASS);
    uint32_t t0 = millis();
    while (WiFi.status() != WL_CONNECTED && millis() - t0 < 15000) { ringFrame(); delay(30); }
  }
  if (WiFi.status() == WL_CONNECTED) {
    Serial.printf("Wi-Fi OK: %s. Phone page: http://hydrotrack.local or http://%s\n", WIFI_SSID, WiFi.localIP().toString().c_str());
    configTime(0, 0, "pool.ntp.org", "time.google.com");
    setupWeb();
  } else Serial.println("No Wi-Fi: the button, valve, sensors, auto-close and tap lights still work");

#if HAVE_MQTT
  if (strlen(MQTT_HOST)) {
#if MQTT_TLS
    netClient.setInsecure();                    // encrypts, but doesn't check the broker's certificate
#endif
    mqtt.setServer(MQTT_HOST, MQTT_PORT);
    mqtt.setCallback(onMqtt);
    mqtt.setBufferSize(768);
  }
#endif
  Serial.printf("HydroTrack hub v2 ready. Tap-light address %05lX\n", (unsigned long)lightAddress);
}

void loop() {
  flowStep();
  sensorStep();
  valveStep();
  alertStep();
  lightsStep();
  buttonStep();
  ringFrame();
  if (WiFi.status() == WL_CONNECTED) server.handleClient();
  mqttStep();
  delay(2);
}
