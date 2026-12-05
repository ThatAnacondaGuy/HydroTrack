# HydroTrack phone app

The household app for HydroTrack, for Android and iPhone, built with Expo (React Native).

It talks to the v2 valve box on your home Wi-Fi. With no valve box around, it runs in **demo mode**, on a pretend valve box with sample data.

It follows the 13-screen design in [`../mobile-app-design/`](../mobile-app-design/).

## Try it on your phone

1. Install **Expo Go** from the Play Store or the App Store.
2. On the computer:

   ```bash
   cd apps/mobile
   npm install
   npx expo start
   ```

3. Scan the QR code it prints. On Android, scan with Expo Go; on an iPhone, use the Camera app. The phone and the computer must be on the same Wi-Fi.
4. The first time, the app opens on a 4-step setup:
   - **Your home:** the number of people sets the daily budget.
   - **Connect the valve box:** connect to it, or pick **Try the app with sample data**.
   - **Name your taps.**
   - **Pair the tap lights.**

To use the app in a browser instead, run `npx expo start --web`. Phone notifications don't work there.

## What's in it

| Screen | What it does |
|---|---|
| **Home** | Today's budget as a water tank: the water level is the water left, and it ripples while water runs. Also: the live flow, Close water, Away mode, this week, savings, water quality and the streak. When a tap is left running, a countdown card with **It's me, keep on** and **Close now**. |
| **Insights** | Day, week and month charts against the budget, the bill at your water rate, savings, use by tap (demo), and the night leak check. |
| **Alerts** | New alerts with what to do, then a history. |
| **Valve box** | Open or close the water (closing asks first), away mode, auto-close after 10, 20 or 30 min, and live flow, temperature and TDS. |
| **Taps** | Your numbered taps, what each light colour means, pairing a new light, and testing all the colours. |
| **Rewards** | Drops points, the 4 levels (Boond, Dhaara, Nadi, Sagar), the streak, a weekly challenge and badges. |
| **Leaderboard** | Society ranking by litres a person a day (demo). The city board is marked as planned. |
| **Me** | Home details, which alerts reach your phone, sharing, demo or real valve box, demo tools, and set up again. |

**Demo tools:** in demo mode, **Me → Demo tools** plays out a tap left running, water while away, or a night leak. You see the real alert, countdown and notification.

## How it talks to the valve box

The app uses the phone API in [`hardware/firmware/hub_v2`](../../hardware/firmware/hub_v2/), over plain HTTP on the home Wi-Fi. The address is `hydrotrack.local` or the box's IP address.

| Call | Used for |
|---|---|
| `GET /api/state` | Everything on screen. The app asks every 2 s, and every 1 s while something counts down |
| `POST /api/valve?action=open` or `close` | Open and Close water |
| `POST /api/dismiss` | "It's me, keep on" |
| `POST /api/settings?away=&auto=&budget=&runLimit=` | Away mode, auto-close, the daily budget and the run limit |
| `POST /api/lights?action=pair` or `action=test&colour=` | Pairing and testing tap lights |

The code is in `src/lib/hub/`:
- `types.ts` describes the API;
- `http.ts` talks to a real box;
- `demo.ts` is the pretend box. It copies the firmware's timings: a 2-minute countdown, a 5 s away check and a few seconds for the valve to move.

## What works today, and what needs more

**Works with the v2 valve box as built:**
- litres today and for 7 days;
- budget colours;
- the valve;
- away mode;
- the left-running countdown and auto-close;
- the night leak check;
- TDS and temperature;
- pairing and testing tap lights;
- streaks and Drops.

The app also keeps its own daily history on the phone, for the month charts.

**Needs more, and the app says so on screen:**

| Feature | Needs |
|---|---|
| Use per tap, which tap is running, drip alerts, battery level | A small transmitter in each tap light (today's lights only listen) |
| "Water supply started" and burst alerts | A pressure sensor on the main pipe |
| Alerts while the app is closed, the leaderboard, dashboard sync | The HydroTrack service (MQTT to a server, then push) |
| Setting Wi-Fi from the app | A firmware update. Today the Wi-Fi name and password are typed into `secrets.h` |

## Before building an APK or IPA

- **Android:** a release build blocks plain HTTP. Add the `expo-build-properties` plugin with `android.usesCleartextTraffic: true`, or the app can't reach the valve box. Expo Go doesn't need this.
- **iPhone:** `app.json` already asks for local-network access (`NSLocalNetworkUsageDescription`, `NSAllowsLocalNetworking`).
- **Building:** `npx eas-cli build -p android --profile preview` makes an installable APK. It needs a free Expo account.

## Project layout

```
src/app/              screens (Expo Router): (tabs)/, alerts, valve, leaderboard, setup/
src/components/ui/    shared building blocks: text, buttons, cards, rows, switches, icons
src/components/…      parts for each screen (Home's water tank, the valve drawing, charts)
src/lib/store.tsx     the one shared store: settings, valve box state, alerts, history
src/lib/derive.ts     budget, streak, Drops and bill maths
src/theme.ts          colours and fonts from the design
```

**Checks so far:**
- `npx tsc --noEmit` passes.
- The app bundles for web and for Android.
- It has not yet been run on a phone or with a real valve box.
