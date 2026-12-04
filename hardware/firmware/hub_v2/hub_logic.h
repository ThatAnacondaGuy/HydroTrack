// =====================================================================
//  HydroTrack hub v2: the pure logic (no Arduino calls in this file)
//  Kept separate so it can be tested on a computer before it runs on
//  the ESP32. hub_v2.ino uses everything here.
// =====================================================================
#pragma once
#include <stdint.h>
#include <math.h>

namespace ht {

// ---------------------------------------------------------------------
//  Tap-light colours. The order matches the RX480E channels 1-4.
// ---------------------------------------------------------------------
enum Colour : uint8_t { C_GREEN = 0, C_AMBER = 1, C_RED = 2, C_OFF = 3 };
static const char *const COLOUR_NAMES[] = { "green", "amber", "red", "off" };

// Daily budget -> colour. Green under 75 %, amber from 75 %, red at 100 %.
inline Colour budgetColour(float todayL, float budgetL, float amberAt = 0.75f) {
  if (budgetL <= 0) return C_GREEN;
  float f = todayL / budgetL;
  return f >= 1.0f ? C_RED : (f >= amberAt ? C_AMBER : C_GREEN);
}

// ---------------------------------------------------------------------
//  EV1527 code, "protocol 1" timing as used by rc-switch and the
//  RX480E learning receivers: T = 350 us.
//    bit 0 = high 1T, low 3T     bit 1 = high 3T, low 1T
//    sync  = high 1T, low 31T    (sent after the 24 bits)
//  24 bits = 20-bit address (this home) + 4 data bits (the colour).
//  One frame lasts 128 T = 44.8 ms.
// ---------------------------------------------------------------------
struct Pulse { uint16_t high_us, low_us; };
constexpr uint16_t EV_T = 350;
constexpr int EV_PULSES = 25;
constexpr uint32_t EV_FRAME_US = 128UL * EV_T;

inline int ev1527Frame(uint32_t address20, uint8_t data4, Pulse *out) {
  uint32_t code = ((address20 & 0xFFFFFUL) << 4) | (data4 & 0xFU);
  int n = 0;
  for (int b = 23; b >= 0; b--) {
    bool one = (code >> b) & 1U;
    out[n].high_us = one ? 3 * EV_T : EV_T;
    out[n].low_us = one ? EV_T : 3 * EV_T;
    n++;
  }
  out[n].high_us = EV_T; out[n].low_us = 31 * EV_T;
  return n + 1;
}

// ---------------------------------------------------------------------
//  Transmit-time meter. India's 433 MHz rules (2022) allow at most 10 %
//  duty cycle; this keeps a rolling one-hour total in 60 one-minute
//  buckets.
// ---------------------------------------------------------------------
struct DutyMeter {
  uint32_t bucketMs[60] = { 0 };
  uint32_t minute = 0;
  void advance(uint32_t nowMinute) {
    if (nowMinute - minute >= 60) {                     // more than an hour quiet
      for (int i = 0; i < 60; i++) bucketMs[i] = 0;
      minute = nowMinute;
      return;
    }
    while (minute != nowMinute) { minute++; bucketMs[minute % 60] = 0; }
  }
  void add(uint32_t nowMs, uint32_t txMs) { advance(nowMs / 60000UL); bucketMs[(nowMs / 60000UL) % 60] += txMs; }
  uint32_t lastHourMs(uint32_t nowMs) {
    advance(nowMs / 60000UL);
    uint32_t s = 0;
    for (int i = 0; i < 60; i++) s += bucketMs[i];
    return s;
  }
  float duty(uint32_t nowMs) { return lastHourMs(nowMs) / 3600000.0f; }
};

// ---------------------------------------------------------------------
//  When to send the colour to the tap lights.
//  * Water starts, or the colour changes: send at once.
//  * While water runs: repeat every 3 s (refresh), so a tap that opens
//    later still gets the colour within 3 s.
//  * Water stops: send "off" twice, 1.5 s apart.
//  Refreshes stop at 9 % duty; nothing at all is sent at 10 %.
// ---------------------------------------------------------------------
struct LightScheduler {
  DutyMeter duty;
  bool wasOn = false;
  Colour last = C_OFF;
  uint32_t lastBurst = 0, nextOff = 0;
  int offLeft = 0;
  uint32_t burstMs = 180;                               // 4 frames of 44.8 ms
  uint32_t refreshMs = 3000;

  int send(uint32_t now, Colour c) { lastBurst = now; last = c; duty.add(now, burstMs); return (int)c; }

  // Call often. Returns the colour to send now, or -1 for nothing.
  int tick(uint32_t now, bool waterOn, Colour c, bool txIdle) {
    if (!txIdle) return -1;
    float d = duty.duty(now);
    if (waterOn) {
      offLeft = 0;
      if ((!wasOn || c != last) && d < 0.10f) { wasOn = true; return send(now, c); }
      if (wasOn && now - lastBurst >= refreshMs && d < 0.09f) return send(now, c);
      return -1;
    }
    if (wasOn) { wasOn = false; offLeft = 2; nextOff = now; }
    if (offLeft > 0 && (int32_t)(now - nextOff) >= 0 && d < 0.10f) {
      offLeft--; nextOff = now + 1500;
      return send(now, C_OFF);
    }
    return -1;
  }
};

// ---------------------------------------------------------------------
//  Flow
// ---------------------------------------------------------------------
inline float flowLpm(uint32_t pulses, uint32_t ms, float pulsesPerLitre) {
  return (ms && pulsesPerLitre > 0) ? pulses * 60000.0f / (pulsesPerLitre * ms) : 0.0f;
}

// How long water has been running without a break longer than gapMs.
struct RunWatch {
  bool running = false;
  uint32_t startMs = 0, lastFlowMs = 0;
  void update(bool flowNow, uint32_t nowMs, uint32_t gapMs = 30000) {
    if (flowNow) {
      if (!running) { running = true; startMs = nowMs; }
      lastFlowMs = nowMs;
    } else if (running && nowMs - lastFlowMs > gapMs) running = false;
  }
  uint32_t runMs(uint32_t nowMs) const { return running ? nowMs - startMs : 0; }
};

// Night leak check: in a quiet home, water stops completely for a while
// at night. If between startSec and endSec (seconds after local midnight)
// it never stopped for minPauseMs, report a possible leak once, at endSec.
struct NightCheck {
  uint32_t startSec = 1 * 3600, endSec = 5 * 3600, minPauseMs = 10UL * 60000;
  bool watching = false, sawPause = false, wasFlowing = true;
  uint32_t pauseStartMs = 0;
  // returns true once, at the end of a night when water never paused
  bool update(uint32_t secOfDay, bool flowing, uint32_t nowMs) {
    bool inWindow = secOfDay >= startSec && secOfDay < endSec;
    if (inWindow && !watching) {
      if (secOfDay < startSec + 120) { watching = true; sawPause = false; wasFlowing = true; pauseStartMs = nowMs; }
      else return false;                                // started late in the window: skip this night
    }
    if (!watching) return false;
    if (inWindow) {
      if (flowing) wasFlowing = true;
      else {
        if (wasFlowing) { wasFlowing = false; pauseStartMs = nowMs; }
        if (nowMs - pauseStartMs >= minPauseMs) sawPause = true;
      }
      return false;
    }
    watching = false;                                   // the window has ended
    return !sawPause;
  }
};

// ---------------------------------------------------------------------
//  Sensors
// ---------------------------------------------------------------------
// DFRobot Gravity TDS formula with temperature compensation (2 % per C).
inline float tdsPpm(float volts, float tempC, float k = 1.0f) {
  float c = volts / (1.0f + 0.02f * (tempC - 25.0f));
  float t = (133.42f * c * c * c - 255.86f * c * c + 857.39f * c) * 0.5f * k;
  return t < 0 ? 0 : t;
}

// 10K NTC (beta 3950) on the low side of a 10k divider: 3V3 -[10k]- pin -[NTC]- GND
inline float ntcC(float vOut, float vSupply = 3.3f, float rFixed = 10000.0f, float r25 = 10000.0f, float beta = 3950.0f) {
  if (vOut <= 0.01f || vOut >= vSupply - 0.01f) return NAN;
  float r = rFixed * vOut / (vSupply - vOut);
  return 1.0f / (logf(r / r25) / beta + 1.0f / 298.15f) - 273.15f;
}

inline float median(const float *v, int n) {
  if (n <= 0) return 0;
  float a[64];
  if (n > 64) n = 64;
  for (int i = 0; i < n; i++) {                         // insertion sort
    float x = v[i]; int j = i - 1;
    while (j >= 0 && a[j] > x) { a[j + 1] = a[j]; j--; }
    a[j + 1] = x;
  }
  return (n & 1) ? a[n / 2] : 0.5f * (a[n / 2 - 1] + a[n / 2]);
}

}  // namespace ht
