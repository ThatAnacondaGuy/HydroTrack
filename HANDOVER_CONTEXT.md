# HydroTrack: full handover context for the next AI assistant

Written 7 Dec 2026, so another coding AI can continue exactly where this one stopped. Read the whole file before doing anything.

---

## 0. Rules you must follow (from the project owner)

1. **The owner (Aniket, team lead of Team Bluon, DYPIT Pune) is the only author.** Never add AI co-author or "Generated with" lines to commits, PRs or documents.
2. **Never make up data.** No invented survey results, quotes, call dates, field results or prices. Every number must either come from a source or be a stated calculation. Mark anything uncertain as "to verify".
3. **Exact part sizes.** The owner has already 3D-printed the v2 parts and paid for them. **They cannot reprint.** Any electronics change must fit the printed parts as they are. Use datasheet sizes; see `v2/MEASURE.md`.
4. **Privacy:** don't put the owner's phone, email or date of birth in any deliverable. Never push the patent .docx or `secrets.h` to a public repo.
5. **No IIT Bombay or Honeywell logos** in slides (mentioning the name in text is fine).
6. **Don't change the Round 2 materials** (the old round-2 video and deck).
7. **Ask before downloading** anything new.
8. **The owner is a beginner.** Explain things simply, give exact part names and sizes, and use tables.
9. **No money ask in the pitch.** The owner said: "we are not asking anything currently".

---

## 1. What HydroTrack is (v2, the current design)

A home water-safety kit for Indian homes (intermittent supply, overhead gravity tanks).

| Part | What it does |
|---|---|
| **Valve box (hub)** at the main pipe | ESP32 hub. Measures flow (YF-S201 in the prototype), TDS (DFRobot) and temperature (10K NTC). A 12 V CR05 ¾" motorised valve closes on a long run (tap left open), while away, or from the phone. Hosts a local web/API at `http://hydrotrack.local`. |
| **Tap lights** (one per tap) | **No ESP32, no Wi-Fi.** RX480E-4 433 MHz receiver + 74HC14 + AO3401 P-MOSFET + RGB LEDs, powered by 3 × AA. They glow green, amber or red to show today's water budget. Two M3 stainless screw electrodes wake the light when water flows. |
| **Phone app** | Expo / React Native. Shows a blue tank of the water left, alerts, auto-close, insights, rewards and a society leaderboard. It works offline on the home Wi-Fi and has a demo mode. |

Hub API v2:
- `GET /api/state`
- `POST /api/valve?action=open|close`, `/api/dismiss`, `/api/settings?away=&auto=&budget=&runLimit=`, `/api/lights?action=pair|test&colour=`
- Valve states: open, closing, closed, opening, fault. Colours: green, amber, red, off. `history[0]` is yesterday.

Key folders in this project (`/Users/devopsdreamer/Downloads/HydroTrack - LaTrobe Innovation Challenge/`):

| Folder or file | What is there |
|---|---|
| `v2/` | v2 design. `DESIGN.md`, `MEASURE.md` (exact sizes), `tap-light/print/make_tap_parts.py` (tap-light geometry, source of truth), plus valve and pipe parts. |
| `valve-box/BUILD.md` | Hub build notes |
| `hardware/design/v2-review.md` | Design review, bench tests T1–T3 |
| `hardware/firmware/hub_v2/` | Hub firmware (`config.h`: `DEFAULT_BUDGET_L = 540`) |
| `HydroTrack_Parts_To_Buy.pdf` | Final shopping list for the shop (24 items, no prices, no multimeter) |
| `presentation/` | Finale deck, research, prompts (see section 3) |
| Three.js v2 viewer | Run as preview server `hydrotrack-v2` on port 8767. Buttons with `data-v`: all, pipe, hub, tap; assembled, exploded, xray; green, amber, red, off. |

GitHub: the owner's **HydroTrack** repo (PR #2 app design and PR #3 mobile app, both merged) and **MohitMulik/Dhaara** (`mobile-app/` folder). "Dhaara" is also the name of the society leaderboard and gamification feature.

---

## 2. Current hardware buying status (live issue)

The ESP32 is already owned. Only one tap light is being built now.

Tap-light pocket geometry (from `make_tap_parts.py`):
- Three pockets at 30°, 150° and 270°, each **radial 12.5–23.0 mm, 13.2 mm wide**.
- The halo band is at R25, 2 mm thick, 10 mm tall.
- The design LED is **3 mm (T-1), Ø3.0 × 5.3 mm**. There are 3 per pocket at a **4.2 mm pitch** on an 8 × 12 mm LED perfboard.

**Parts list item 17** is "RGB LED, 3 mm, common cathode, 4-pin, diffused, ×9".

**Problem:** the shop has only **5 mm** LEDs. A 5 mm LED has a 5.8 mm rim, so three in a row need about 17.4 mm, which is more than the 13.2 mm pocket.

**Advice given:**
- Use **one 5 mm diffused common-cathode 4-pin RGB LED per pocket**, 3 in total. Buy 5 to have spares. A "straw hat" (short, flat-top) LED is preferred.
- Bend the legs 90° and keep the LED board near the inner pocket wall.
- Or order 3 mm LEDs online (1–3 days).
- **Still to do:** recheck the LED resistor values for one LED per pocket. The supply is 3 × AA, about 4.5 V. The owner hasn't chosen an option yet.

**Item 16** is a SOT-23 to DIP adapter for the AO3401. The shop offers an "SMD adapter". The advice was to accept it only if it says SOT-23 (SOT-23-6 is fine), not SOIC-8, SOP-8 or SSOP, and to buy 2 plus header pins.

**Unresolved hub question:** buy an ESP32 DevKit V1 30-pin (fits the printed hub), or remap the firmware to the ESP32-S3 the owner already has. No answer yet.

Hub parts include a WS2812B 8-LED ring (32 mm OD), item 9.

---

## 3. Grand finale presentation (main current work)

The team qualified for the grand finale (national level, judged like Shark Tank). The style should match the owner's "AI in Agriculture" deck: premium, visual, speaks for itself, nothing fake, no overlaps.

### Files
- **Deck source:** `presentation/finale/deck3.html`, 17 slides of 1280 × 720 each.
  - Older `deck.html` and `deck2.html` are superseded.
- **CAD renders:** `presentation/finale/cad/`, clean v2 viewer captures at 3200 × 2000.
  - Full images: `tap_green`, `tap_amber`, `tap_red`, `tap_xray`, `tap_exploded`, `hub_front`, `hub_exploded`, `hub_xray`, `pipe`, `pipe_xray`, `all`.
  - Crops are named `*_c.png`.
- **Survey photos:** `survey_home_1_faceblur.jpg` and `survey_home_2_faceblur.jpg` (faces blurred).
- **Slide images:** `presentation/finale/slides/slide01.png`–`slide17.png`, 2560 × 1440.
- **Deliverables:** `presentation/HydroTrack_Finale_Deck.pdf` and `presentation/HydroTrack_Finale_Deck.pptx`. Both are built from the slide images, so every slide is a full-slide picture.
- **Research:** `presentation/FINALE_RESEARCH.md` (all numbers with [S] source or [C] calculated labels). Prompt: `presentation/FINALE_DECK_PROMPT.md`.

### Build pipeline
The scripts were in a temp scratchpad that may be gone; recreate them if needed.

1. **Render the slides.** Start headless Chrome:
   `--headless=new --remote-debugging-port=9337 --allow-file-access-from-files --user-data-dir=<tmp>`
   Then use a Node CDP script:
   - set the viewport to 1280 × 720;
   - `Page.navigate` to `file://.../deck3.html` and wait 5 s;
   - for each `section.s` index i, call `Page.captureScreenshot` with clip `{x:0, y:i*720, w:1280, h:720, scale:2}`.
   - Chrome's print-to-PDF **drops the CSS masks**, which is why the slides are rasterized.
2. **PDF.** Build an HTML page with `@page{size:1280px 720px;margin:0}` that shows each PNG at 1280 × 720 with a page break after it. Then run `chrome --headless --no-pdf-header-footer --print-to-pdf=...`.
3. **PPTX.** A hand-written Python `zipfile` OOXML generator. The slide size is 12192000 × 6858000 EMU, with one full-bleed picture per slide (`ppt/media/imageN.png`). `python-pptx` would also work.
4. **Check every slide visually** after any change. The owner was very upset by overlaps and a "cheap" or "fake" look.

### CSS conventions in deck3.html
- `.s` is a slide.
- `.dk` is a dark slide with the gradient `#1b2626 → #151e1f → #0b1012`, matched to the CAD render background.
- `.kick` is the small kicker label; `h1` is 52 px, weight 700.
- `.hl` is the highlight colour: #0369A1 on light slides, #67E8F9 on dark.
- `.src` is a source line.
- `.tag` is a data label. Its variants are `.S` (sourced), `.C` (calculated), `.T` (target), `.P` and `.B`.
- `.ab` means absolutely positioned.
- `.fx`, `.fx2` and `.fx3` are edge-fade masks that blend the CAD images into the background.

### Slide list (current state)
1. Title: tap CAD, "HydroTrack — Every tap knows how much water is left today".
2. Problem: 24-hour timeline of a Pune home (06:00–08:00 supply, a drip, a tap left open, the month's bill), plus 15.34 crore tap homes.
3. Field evidence: real survey photos (n = 36, Pune/PCMC, Nov 2026).
   - Supply ≤ 4 h: 20/36.
   - Tap left open ran when supply returned: 22/36.
   - No idea of their water use: 17/36.
   - Would use a glowing tap device: 29/36.
   - Kit ≤ ₹2,000: 24/36.
   - Worried about charging: 7/36.
4. v1 → v2: what changed after the survey.
5. How it works: measure / show / protect / reward.
6. Tap light, X-ray CAD.
7. Valve box and pipe kit, CAD.
8. TRL bars and PSA.
9. Competitor positioning map: YoLink, WaterOn, WEGoT, Gearwell, Tuya, Aqara/SONOFF.
10. Feasibility: radio use 6% of the 10% limit; 1 h plumber install; 1 yr battery; 0.
11. Who pays and ROI: B2C, B2B, government.
12. Unit economics and revenue bars.
13. Market: TAM ₹4,000 cr, SAM ₹1,600 cr, SOM ₹8 cr (8 M apartments × ₹5,000).
14. Rewards and city leaderboard (two phones).
15. Impact: **currently says 9.5 crore L / 1,900 people, which is WRONG** (see 3b).
16. Roadmap: "From prototype to 1,000 homes".
    - Timeline: Now, then 3 months (20-home pilot), 6 months (type approval + custom PCB), 12 months (1,000 homes).
    - Panel "What the next 6 months will prove": real litres saved / kit cost ≤ ₹4,900 / 433 MHz type approval.
    - The money ask was removed on purpose.
17. Close: tap trio with UNDER BUDGET / NEAR LIMIT / OVER BUDGET captions, plus references.

### Current numbers (from FINALE_RESEARCH.md)
- Prototype kit (1 tap light): ₹6,100–8,200. At volume: ₹3,700–4,900, an **assumed** 40% cut from bulk parts and a custom PCB.
- Price: B2B kit ₹7,999; B2C ₹199/month (the survey contradicted ₹7,999 for families). Extra tap light ₹799.
- Break-even about 660 homes/yr (₹25 L fixed cost ÷ about ₹3,800 margin).
- Revenue: ₹0.88 / 4.4 / 8.8 cr for 1k / 5k / 10k homes. This assumed ₹7,999 + one extra ₹799 light, but it is not labelled on the slide.
- Saving: 30% of 540 L/day at ₹50/kL, about ₹243/month.

### 3b. Teammate review (two files the owner received), and my verdict

The files are `~/Downloads/FINAL_SLIDE_CHANGES_AND_NUMBERS.md` and `~/Downloads/PITCH_AUDIT_AND_REDTEAM.md`. Read both. My assessment, which the owner has seen:

**Apply these (they are correct):**
- **Slide 15:** 16,000 × 162 L/day × 365 = **94.6 crore L/yr, about 19,200 people** (at 135 L/person/day). The deck's 9.5 crore is a 10× error and **must be fixed**.
- **Slide 12:** change the bars to **₹0.80 / 4.0 / 8.0 cr** (1,000 × ₹7,999 and so on), or label the extra light. Also show the loaded margin: ₹7,999 − ₹4,300 COGS − ₹600 install − ₹700 CAC − ₹220 reserve ≈ **₹2,180 a kit (~27%)**, so break-even ≈ **1,150 kits**.
- **Slide 2:** 15.34 crore is **rural** tap connections (Jal Jeevan Mission, Lok Sabha AU2929, Dec 2024). Label it that way.
- **Slide 16:** "free 20-home R&D pilot", since you can't sell radio hardware before WPC type approval.
- **Slide 11:** B2C becomes **₹1,499 refundable deposit + ₹199/month**. This is under the ₹2,000 limit from the survey and matches the DrinkPrime model.
- **Slides 2 and 7:** say YF-S201 is a prototype sensor (misses flows under 1 L/min) and the pilot uses a Class B 15 mm pulse meter.
- **Slide 9:** use the 3-layer moat line (zero-chip tap hardware + gravity-tank valve and TDS + Dhaara society leaderboard). Add Phyn / Moen Flo as premium imports.
- **Slide 10:** add the beachhead line (single-inlet homes, hostels, single-riser societies).
- **Slide 8:** show "printed" only if the printed v2 parts will be on stage.

**Weak spots to soften or verify, not copy as-is:**
- **₹485/month saving** prices *all* water at the ₹100/kL tanker rate. Say "**up to** ₹485 in tanker-dependent homes" and lead with flood and safety value.
- **Q17 "a power cut keeps water ON"** may be false. A CR05 valve stays in its last position. The safe answer is the manual override knob plus the stuck-valve alert.
- **Q25 "using finale funding"** contradicts having no money ask. Remove it.
- **"Moen/Phyn fail below 1 bar"** is an untested claim. Say "built for pressurised mains, not proven on gravity tanks".
- **433 MHz details:** verify the duty-cycle limit in Indian rule G.S.R. 347(E), plus the WPC ₹10,000 fee and 7–12 day timeline on Saral Sanchar, before quoting them.
- **Kit-size mismatch:** the teammates' base kit has 2 tap lights, but the volume cost of ₹3,700–4,900 was worked out for 1 light. **Recommendation: keep 1 tap light**, or re-cost everything (prototype ₹7,100–9,200) and update slides 4, 11 and 12 together.
- **Firmware claims:** Q14 (2-minute warning, CV ≤ 0.04) and Q16 (electrode figures) can only be claimed if the firmware or `v2-checks.py` really does them. Otherwise say "planned".
- **Missing sources:** PMC 32% loss, tanker ₹70–200/kL, DrinkPrime terms, and the WaterOn and Phyn prices. Each needs a reference link on slide 17, or drop the number.
- **Slide 13:** keep ₹5,000 and label it "blended price per home (conservative)". Don't inflate it to ₹7,999.

**NEXT STEP (offered, not yet approved):** apply the edits above to `deck3.html` for slides 2, 4, 7, 9, 10, 11, 12, 15 and 16. Use the simpler ₹0.80 / 4.0 / 8.0 bars and keep 1 tap light unless the owner says 2. Then re-render, check every slide visually for overlaps, and rebuild the PDF and PPTX. Confirm with the owner first.

---

## 4. Mobile app (done)

- Expo SDK 58, React Native 0.88, React 19.3, Expo Router 58, React Compiler on, Reanimated 4 (`.get()` / `.set()`).
- Tabs use `expo-router/js-tabs`. Its `BottomTabBarProps` are `{state, descriptors, emitter, navigateToTab, insets}`: there is no `navigation`, so use `emitter.emit` plus `navigateToTab(route.key)`.
- The root stack uses `Stack.Protected`.
- The code is in the HydroTrack repo at `apps/mobile`; a copy is in Dhaara at `mobile-app/`.
- Design canvas (13 screens): claude.ai artifact https://claude.ai/artifact/TxtSZMhK8WW8o3e6TWL2tU. The Home hero is a blue tank showing water left (no droplet).

---

## 5. Open items checklist
- [ ] Owner picks: 5 mm RGB (one per pocket) or order 3 mm LEDs. Then recheck the resistor values.
- [ ] Owner picks: buy an ESP32 DevKit V1 30-pin, or remap the firmware to the ESP32-S3.
- [ ] Apply the teammate deck fixes (section 3b), re-render, verify, and rebuild the PDF and PPTX.
- [ ] Before stage: run bench tests T1–T3, bring the printed units and a short real-water demo video, and make sure the app or `hydrotrack.local` opens live on a phone.
