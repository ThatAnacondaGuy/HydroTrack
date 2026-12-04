# HydroTrack mobile app design

The phone app for households that use HydroTrack. It shows how much of today's water is left and warns about leaks and taps left running. It can also close the main valve, and it turns saving water into a game.

These are designs, not the finished app: 13 phone screens, with sample data for a 4-person home.

**To view them:** open [`screens/index.html`](screens/index.html) in a browser. Each screen is a normal web page, and the links between screens work.

### Every day

<table>
<tr>
<td><img src="screenshots/Main.png" width="150" alt="Home screen"></td>
<td><img src="screenshots/Insights.png" width="150" alt="Insights screen"></td>
<td><img src="screenshots/Alerts.png" width="150" alt="Alerts screen"></td>
<td><img src="screenshots/Notifications.png" width="150" alt="Phone notifications"></td>
<td><img src="screenshots/Valve.png" width="150" alt="Valve box screen"></td>
</tr>
<tr><td align="center">Home</td><td align="center">Insights</td><td align="center">Alerts</td><td align="center">Phone notifications</td><td align="center">Valve box</td></tr>
</table>

### Set up your home

<table>
<tr>
<td><img src="screenshots/Onboard_Home.png" width="150" alt="Setup step 1: your home"></td>
<td><img src="screenshots/Onboard_Hub.png" width="150" alt="Setup step 2: connect the valve box"></td>
<td><img src="screenshots/Onboard_Taps.png" width="150" alt="Setup step 3: name your taps"></td>
<td><img src="screenshots/Onboard_Pair.png" width="150" alt="Setup step 4: pair the tap lights"></td>
</tr>
<tr><td align="center">1 · Your home</td><td align="center">2 · Valve box</td><td align="center">3 · Name taps</td><td align="center">4 · Pair lights</td></tr>
</table>

### Taps, rewards and your account

<table>
<tr>
<td><img src="screenshots/Taps.png" width="150" alt="Taps screen"></td>
<td><img src="screenshots/Rewards.png" width="150" alt="Rewards screen"></td>
<td><img src="screenshots/Leaderboard.png" width="150" alt="Leaderboard screen"></td>
<td><img src="screenshots/Me.png" width="150" alt="Me screen"></td>
</tr>
<tr><td align="center">Taps</td><td align="center">Rewards</td><td align="center">Leaderboard</td><td align="center">Me</td></tr>
</table>

## What's in this folder

| Folder | What it holds |
|---|---|
| `screens/` | Every screen as a plain web page; start at `index.html`. Each page shows its screen's first state, so buttons and switches don't respond here. |
| `screenshots/` | A PNG of each screen at phone size: 390 × 844, saved at 2× for sharp text. |
| `source/` | The editable design files: one `.dc.html` per screen, plus `canvas.json` for the layout. They only run inside the design canvas. The pages in `screens/` are made from them. |

## The screens

### Every day

- **Home:** a blue water tank shows the water left today: 228 L of 540 L in the sample.
  - The water level drops as the home uses water, and the tank refills at midnight.
  - The surface ripples only while a tap is running.
  - The chip at the bottom has the same colour as the tap lights: green, amber or red.
  - Below the tank are the tap running now, **Close water**, **Away mode**, and this week's use, savings and water quality.
- **Insights:**
  - Use by day, week or month against the budget.
  - The bill in ₹ per litre, and what you saved.
  - Use by tap.
  - The night leak check.
- **Alerts:** new alerts first, each with what to do, then the history. They cover:
  - dripping taps;
  - water supply starting;
  - taps left running;
  - 75% of the budget used;
  - possible leaks at night;
  - high TDS;
  - water running while you're away.
- **Phone notifications:** how alerts arrive when the app is closed, at three levels: urgent, important and quiet. Urgent ones have buttons. For example, a running tap gets 2 minutes before the valve shuts, and **It's me, keep on** stops that.
- **Valve box:**
  - Open or close the water; closing asks first.
  - Away mode.
  - Auto-close for a tap left running, after 10, 20 or 30 minutes.
  - Live readings from the box: flow, temperature and TDS.

### Set up your home

1. **Your home:**
   - The number of people sets the daily budget: 135 L a person, the CPHEEO norm for cities.
   - Where the water comes from.
   - The water rate, for the bill.
2. **Connect the valve box:** find the box and put it on your home Wi-Fi (2.4 GHz only).
3. **Name your taps:** give each tap light's number a place, for example Tap 3 = Kitchen.
4. **Pair the tap lights:**
   - Each light gets a 20-second pairing window.
   - Then you test all the colours.
   - The first success is simple: turn a tap on and its light glows.

### Taps, rewards and your account

- **Taps:** every numbered tap, what it's doing now and its litres today, plus what each light colour means.
- **Rewards:**
  - Drops points.
  - Four levels: Boond, Dhaara, Nadi and Sagar.
  - A streak, a weekly challenge and badges.
- **Leaderboard:**
  - Homes in your society, ranked by litres a person a day so that family size doesn't matter.
  - The city leaderboard is marked as planned.
- **Me:** your home, the valve box and the tap lights; which alerts reach your phone; and sharing.

## Design system

| Part | Value |
|---|---|
| Ocean blue: headers, buttons, the tank | `#075985` |
| Tank water, and the tank's empty part | `#0369A1` to `#075985`; empty part `#082F49` |
| Aqua: water running now | `#06B6D4` |
| Background and text | `#F5F9FC`; text `#0F172A`; secondary text `#475569` |
| Budget states, also the tap lights | green `#16A34A`, amber `#D97706`, red `#DC2626` |
| Away mode, also the valve box ring | purple `#7C3AED` |
| Headings | Wix Madefor Display |
| Body text | Radio Canada Big |
| Numbers and units | Spline Sans Mono |

- Every button and switch is at least 44 px tall.
- Text has at least 4.5:1 contrast.
- Animations stop when the phone asks for reduced motion.
- Budget states always come with words (on track, close to budget, over budget), never colour alone.

## Built on Dhaara

The look builds on the [Dhaara](https://github.com/Abhijit5011/Dhaara) dashboard design.

**Kept**
- Its colours and fonts.
- Its Indian context: ₹, litres, and the BIS and CPHEEO norms.
- The daily budget idea, alerts that go from new to resolved, and the bill.
- The blue front card, which is now the water tank.

**Changed, and why**
- **Home:** it showed about 14 numbers, one of them twice. Now it answers one question first: how much water is left today.
- **Narrow phones:** the layout broke at 412 px wide. Every screen here fits a 390 × 844 phone.
- **Readings removed:** pH, turbidity, chlorine, hardness, filter health, geyser and solar, line pressure, acoustic leaks and efficiency scores. The v2 valve box and tap lights don't measure them.
- **Fewer tabs:** Intelligence and Reports overlapped, so they're one Insights tab.
- **Added:**
  - setup with numbered taps;
  - water-arrived and burst alerts;
  - three levels of phone notification;
  - rewards and a leaderboard.

## What needs extra hardware or firmware

Most of the design matches the v2 valve box firmware in [`hardware/firmware/hub_v2/`](../../hardware/firmware/hub_v2/):
- budget colours on the tap lights;
- the left-running countdown and auto-close;
- away mode;
- the night leak check;
- TDS and temperature.

These parts need more:

| Feature | Needs |
|---|---|
| Which tap is running, use per tap, "tap dripping" alerts, battery level | A small transmitter in each tap light. Today's tap lights only listen to the valve box. |
| "Water supply started" and burst alerts | A pressure sensor on the main pipe. |
| Wi-Fi setup from the app | Firmware work: today the Wi-Fi name and password are typed into `secrets.h`. |
| The valve closing by itself on a burst | Firmware work, once the pressure sensor is in. |
| Phone notifications and the leaderboard | A backend service. |

## Sample data

All numbers describe one made-up week of a 4-person home with a 540 L daily budget, and they agree with each other across screens:
- 312 L used today.
- 2,840 L this week.
- Tap 3 is the kitchen.

They are not measurements.
