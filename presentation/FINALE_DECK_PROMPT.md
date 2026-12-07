# CREATE A 17-SLIDE PREMIUM PITCH DECK: GRAND FINALE

## TOPIC
# HYDROTRACK
### **Every tap knows how much water is left today**

Team Bluon · Sustainability Hackathon 2026 · Grand Finale
16:9 widescreen. Slide 1 is the introduction, slides 2–16 are content, and slide 17 is references and thank you.

---

# OVERALL OBJECTIVE

This is an **investor pitch judged like Shark Tank**, not a college report. Every slide must answer one question a judge has:

**Is the problem real? → Does it work? → Is it new? → Can it be built and sold legally? → Who pays, and do they get their money back? → How big can it get? → What do you need?**

The central idea of the whole deck:

# **MEASURE → SHOW → PROTECT → REWARD**
- **Measure:** the valve box measures the whole home at the main pipe.
- **Show:** every tap glows green, amber or red with today's budget.
- **Protect:** the valve shuts the water off when something is wrong.
- **Reward:** saving water earns points and a place on the ranking.

---

# GLOBAL RULES

1. **Every number has a label:** **Sourced** (with a source in small text at the bottom), **Calculated** (show the formula in small text) or **Target** (our plan, not a result). Never invent statistics, customers, pilots, quotes or field results.
2. **Keep three kinds of status apart:** **BUILT** (CAD, firmware, app), **PLANNED** (add-ons, city partnership) and **COMPETITOR**.
3. **Balance:** about 40% text and 60% visuals. No walls of text, and no repeated "image left, bullets right" layout.
4. **Show, don't decorate:** use diagrams for processes, tables for comparisons, charts for money, and CAD renders for hardware.

**Palette (water)**

| Colour | Hex | Use |
|---|---|---|
| Deep Ocean | `#075985` | Main colour, headers, the tank |
| Night Water | `#082F49` | Dark backgrounds |
| Aqua | `#06B6D4` | Live data and the app |
| Budget green | `#16A34A` | Good states; same as the tap lights |
| Budget amber | `#D97706` | Warning states; same as the tap lights |
| Budget red | `#DC2626` | Danger and problem states; same as the tap lights |
| Mist | `#F5F9FC` | Light backgrounds |
| Ink | `#0F172A` | Text |

**Fonts:** Wix Madefor Display or Sora for headings; Inter or Radio Canada Big for body text; a mono face for numbers.
**Images:** real CAD renders and app screenshots from our project, and real photos of Indian homes, taps and water tanks. No generic AI or robot images, and no emoji.

---

# SLIDE 1: INTRO
**Visual:** an Indian kitchen tap glowing soft green, with a phone beside it showing the blue water tank: "228 L left today".
- **Title:** HYDROTRACK
- **Subtitle:** Every tap knows how much water is left today
- **Small:** Team Bluon · DYPIT Pune
- **Corner line:** Measure → Show → Protect → Reward

# SLIDE 2: THE PROBLEM
- **Title:** INDIAN HOMES CAN'T SEE THEIR WATER, SO THEY CAN'T SAVE IT
- **Visual:** a home cut-away. Water flows invisibly from the tank to the taps; a dripping tap; a tap left running; a burst pipe flooding a floor.
- **Three pain points:** no feedback at the tap, leaks found too late, bills that arrive a month later.
- **Data, Sourced:** **15.34 crore** households now have a tap connection (Lok Sabha, Dec 2024). Most have no way to see their use.
- **Bottom line:** *You can't save what you can't see.*

# SLIDE 3: FIELD EVIDENCE (OUR SURVEY)
- **Title:** WHAT FAMILIES TOLD US
- Use only the team's real survey data: **[INSERT: number of respondents, city, top 3 findings with percentages]**.
- **Visual:** 3 large stat bars with short quotes.
- **Label:** "Team survey, [month 2026], n = [X]"

# SLIDE 4: WHAT WE CHANGED AFTER LISTENING
- **Title:** V1 → V2: WE REDESIGNED AROUND THE FAMILY, NOT THE GADGET
- **Visual:** a before/after diagram.
- **v1:** an ESP32 and battery in every tap, charging, Wi-Fi per tap.
- **v2:** one valve box at the main pipe measures everything. The tap lights have no chip and no Wi-Fi, and run about a year on 3 AA cells. Auto shut-off added. Phone app added.
- Link each change to a survey finding: **[map each to the slide 3 findings]**.

# SLIDE 5: THE SOLUTION, WORKING TODAY
- **Title:** ONE LOOP, FOUR STEPS
- **Visual:** a circular flow. Valve box measures (flow, TDS, temperature) → sends a colour by 433 MHz radio to every tap light → the phone app shows "water left today" → if a tap is left running for 20 min, the countdown starts and the valve closes; if water runs while you're away, it closes in 5 s.
- **Large app screenshot:** the Home screen with the water tank.
- **Label:** BUILT: firmware passes a full simulated day (15 of 15 checks); the app runs on Android and iPhone.

# SLIDE 6: THE TAP LIGHT (CAD X-RAY)
- **Title:** NO CHIP. NO WI-FI. JUST LIGHT.
- **Visual:** an exploded, X-ray CAD render of the tap light from **[INSERT CAD LINK / v2 viewer screenshot, "tap" mode, Exploded + X-ray]**.
- **Label each part:**
  - Ø54 × 83.8 mm body;
  - 360° halo band with 9 RGB LEDs (all 9 light in every colour);
  - RX480E 433 MHz receiver;
  - electrode wake-up (lights only when water flows);
  - 3 × AA cells;
  - bayonet collar with an O-ring seal;
  - Neoperl M22 laminar outlet.
- **One callout:** wakes only when water touches it, so the battery lasts about a year (**Calculated**).

# SLIDE 7: THE VALVE BOX (CAD)
- **Title:** THE BRAIN SITS AT THE MAIN PIPE
- **Visual:** CAD render of the hub (120 × 120 × 42 mm) and the pipe-sensor cover, with labels, from **[INSERT CAD LINK, "hub" and "pipe" modes]**.
- **Hub parts:** ESP32, 2-channel relay, 12 V → 5 V buck, STX882 radio with a 17.3 cm antenna, terminals.
- **Pipe kit parts:** YF-S201 flow sensor, DFRobot TDS probe, NTC temperature probe, CR05 12 V ¾" motorised valve.
- **Callout:** works on home Wi-Fi even when the internet is down; on a crash the relay stays wired so the water stays ON.

# SLIDE 8: TRL + PSA FRAMEWORK
- **Title:** WHERE WE ARE, HONESTLY
- **TRL ladder visual:** mark each part.
  - **Firmware:** TRL 4, validated in simulation.
  - **App:** TRL 4–5, working build.
  - **Tap light:** TRL 3–4, CAD and electrode test circuit.
  - **Valve box:** TRL 4, CAD and parts sourced.
- **PSA (Problem → Solution → Action):**
  - **Problem:** invisible water use.
  - **Solution:** measure, show, protect.
  - **Action:** pilot in 1 Pune society, 20 homes, next.
- **Label:** next milestone: TRL 6 field pilot (**Target**).

# SLIDE 9: INNOVATION VS EXISTING SOLUTIONS
- **Title:** OTHERS MEASURE OR SHUT OFF. NOBODY TALKS TO THE TAP.
- **Comparison table, all COMPETITOR, Sourced, prices as listed:**

| | Measures | Auto shut-off | Feedback at the tap | Works offline | Price |
|---|---|---|---|---|---|
| **HydroTrack** | ✓ | ✓ | **✓ (tap lights)** | ✓ | **₹7,999** kit (Target) |
| WaterOn (Bengaluru) | ✓ | optional valve | ✗ | cloud | ₹6,499 per meter, older listing |
| WEGoT (Chennai) | ✓ (ultrasonic) | ✗ | ✗ | cloud | society contract |
| YoLink FlowSmart | ✓ | ✓ | ✗ | needs hub | ₹27,216 (import) |
| Gearwell kit | overflow only | ✓ | ✗ | ✓ | ₹18,200 |
| Tuya Wi-Fi valve | ✗ | remote only | ✗ | ✗ | ₹3,962 |
| Aqara / SONOFF sensor | floor leak only | with hub | ✗ | ✗ | ₹1,790–2,300 + hub |

- **Bottom:** *Our moat: the tap light. It changes behaviour at the moment of use, and it costs about ₹600 at volume because it has no chip.*

# SLIDE 10: FEASIBILITY, RULES, O&M
- **Title:** CAN IT BE BUILT, INSTALLED AND SOLD LEGALLY? YES.
- **Four blocks:**
  - **Rules:** 433 MHz is licence-free in India at ≤ 10 mW and ≤ 10% duty; we use about 6% (**Calculated**). Type approval is required before sale. TDS is checked against BIS IS 10500 (500 ppm).
  - **Install:** a plumber at the main line, about 1 hour. Tap lights screw onto the tap.
  - **O&M:** change the AA cells about yearly; the valve self-checks through its feedback wires; firmware updates over Wi-Fi.
  - **Field:** works with intermittent supply and without internet.

# SLIDE 11: WHO PAYS AND WHAT THEY GET BACK (B2C · B2B · GOVERNMENT)
- **Title:** EVERY CUSTOMER GETS A RETURN
- **Three columns:**
  - **B2C (household):** pays ₹7,999. Saves 30% of water (**Sourced**: Bengaluru apartment sub-metering, Deccan Herald), about ₹243 a month at ₹50/kL (**Calculated**), so the water bill alone pays it back in about 33 months. Plus flood protection: one burst can cost more than the kit.
  - **B2B (builders and societies):** a "smart water home" feature for new projects. For societies, fair billing per flat and fewer tanker trips. Bulk price planned (**Target**).
  - **Government (municipal corporations):** ward-level demand data, non-revenue-water insight, and an anonymised leaderboard for campaigns. Fits AMRUT 2.0 and the water-meter push (**PLANNED** partnership, not yet signed).

# SLIDE 12: BUSINESS MODEL: REVENUE AND COST
- **Title:** THE NUMBERS
- **Unit cost:** ₹6,100–8,200 prototype; **₹3,700–4,900 at 1,000+ units**. The ~40% cut is our key assumption (**Calculated / assumption**).
- **Price:** kit ₹7,999; extra tap light ₹799; optional app plan ₹49/month (**Target**).
- **Margin at volume:** 39–54% (**Calculated**).
- **Chart, 3 years (Target):** 1,000 → 5,000 → 10,000 homes = **₹0.88 → 4.4 → 8.8 crore** revenue.
- **Break-even:** about **660 homes**, inside year 1 (fixed costs about ₹25 lakh a year; **Calculated**).

# SLIDE 13: MARKET (TAM · SAM · SOM)
- **Title:** A ₹4,000 CRORE OPPORTUNITY, STARTING IN PUNE
- **Nested circles:**
  - **TAM ₹4,000 cr:** about 8 M apartments in the top 24 cities × ₹5,000 (industry estimate + **Calculated**).
  - **SAM ₹1,600 cr:** 4 metros, 40%.
  - **SOM ₹8 cr:** 16,000 homes in 3 years.
- **Context, Sourced:** India smart water meter market **USD 198 M (2025)** (IMARC); growth up to **18.9% a year** (Frost & Sullivan).

# SLIDE 14: REWARDS, RANKINGS AND THE CITY
- **Title:** SAVING WATER BECOMES A GAME THE WHOLE CITY PLAYS
- **Visual:** the app's Rewards and Leaderboard screens.
  - **Drops:** +10 a day under budget, +10 more from day 5 of a streak.
  - **Levels:** Boond → Dhaara → Nadi → Sagar.
  - **Ranking:** by litres per person, so family size doesn't matter.
- **Ladder:** home → society ranking (**BUILT** in the app, demo data) → ward or city ranking with the municipal corporation (**PLANNED**) → Drops become water-bill rebates (**PLANNED**, needs a city partner).

# SLIDE 15: IMPACT
- **Title:** IMPACT
- **Social:** fair water in shared buildings; families see their use; safety for elderly people living alone (auto shut-off).
- **Environmental:** if 16,000 homes each save 30% of 540 L/day, that is about **9.5 crore litres a year** (**Calculated**: 16,000 × 162 L × 365).
- **Economic:** lower bills; floods avoided; fewer tankers.

# SLIDE 16: ROADMAP + THE ASK
- **Title:** WHAT'S NEXT, AND WHAT WE NEED
- **Timeline (Target):**
  1. **Now:** prototype build.
  2. **Next 3 months:** pilot with 20 homes in 1 Pune society.
  3. **6 months:** type approval and a custom PCB.
  4. **12 months:** 1,000 homes.
- **The ask:** a pilot society, mentorship, and seed support of **[INSERT amount]** for the pilot and certification.

# SLIDE 17: REFERENCES + THANK YOU
- **Visual:** return to the slide 1 tap, now showing all four steps: Measure → Show → Protect → Reward.
- **Message:** *Water you can see is water you can save.*
- **Then:** THANK YOU, and the team names.
- **References (small text):**
  - IMARC, India smart water meters market;
  - Frost & Sullivan, smart water metering India, to 2030;
  - Lok Sabha unstarred question on tap connections, Dec 2024;
  - Deccan Herald, Bengaluru apartment water meters;
  - YourStory and Business Insider on WaterOn and WEGoT;
  - competitor listings (Belkin/Phyn, YoLink, Gearwell, Tuya, Aqara, SONOFF);
  - India 433 MHz short-range device rules (2022);
  - BIS IS 10500;
  - CPHEEO 135 L per person per day.

# FINAL RULES
1. Exactly 17 slides.
2. Every number labelled Sourced, Calculated or Target.
3. Never present a planned or target figure as a result.
4. Use real CAD renders and app screenshots for the product slides.
5. Water palette throughout; budget colours only for status.
6. Every slide answers one judge's question.
