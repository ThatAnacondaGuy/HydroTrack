# HydroTrack v2: grand finale research and numbers

Every number below is either **[S]**, taken from a source linked in the table at the end, or **[C]**, calculated here from stated assumptions. Use only these. If a judge asks where a number comes from, the label says.

## 1. What we sell now (v2)

A **home water-safety kit**:
- **Valve box (hub):** measures the whole home at the main pipe (flow, TDS, temperature), and closes a 12 V motorised valve when water runs too long, while you're away, or from the phone.
- **Tap lights:** no ESP32 and no Wi-Fi. They glow green, amber or red with today's budget, controlled over 433 MHz.
- **Phone app** (Android and iPhone): the water-left tank, alerts, auto-close, insights, rewards. It works offline on the home Wi-Fi.

**One-line pitch:** *"A ₹4,000–6,000 kit that shows every tap how much water is left today, and shuts the water off when something goes wrong."*

## 2. Market

| Figure | Value | Type |
|---|---|---|
| India smart water meter market, 2025 | USD 198 M, 5.4% CAGR to 2034 (conservative) | [S] IMARC |
| Same market, faster estimate | USD 53.6 M (2023) → 180.2 M (2030), 18.9% CAGR | [S] Frost & Sullivan |
| Apartments in India's top 24 cities | about 8 million (98.4 M people) | [S] industry blog: say "industry estimate" |
| Households with a tap connection (Dec 2024) | 15.34 crore (79.28%) | [S] Lok Sabha answer |
| Saving from apartment sub-metering, Bengaluru | close to 30% less water | [S] Deccan Herald |

**TAM / SAM / SOM** [C]:
- **TAM** = 8 M apartments × ₹5,000 kit = **₹4,000 crore**. This is the apartments in the top 24 cities only, so it is conservative.
- **SAM** = the 4 metros we can reach first (Pune, Bengaluru, Mumbai, Hyderabad). Assume 40% of the 8 M = 3.2 M apartments → **₹1,600 crore**.
- **SOM (3 years)** = 0.5% of SAM = 16,000 homes → **₹8 crore**.

## 3. Competitors

| Product | What it does | India price | Weakness vs HydroTrack | Type |
|---|---|---|---|---|
| Phyn (via Belkin India) | Main-line flow + auto shut-off | premium (US product) | Costly, no per-tap feedback, no Indian tariffs | [S] |
| YoLink FlowSmart | Meter + auto shut-off, LoRa | ₹27,216 (import) | Needs a hub, import price, no tap feedback | [S] |
| Gearwell overflow kit | Sensor + 1 valve | ₹18,200 | Overflow only, no usage data | [S] |
| Tuya / EVERSECU Wi-Fi valve | Remote valve only | ₹3,962 | No measuring, no budget, no leak logic | [S] |
| Aqara / SONOFF leak sensors | Spot "water on floor" sensor | ₹1,790–2,300 + hub | Detects a flood after it happens | [S] |
| Apartment sub-meters (e.g. Bengaluru vendors) | Bill per flat | Society-level contract | Bills you later, doesn't change behaviour at the tap | [S] |

**Our gap:** nobody combines **measuring + auto shut-off + feedback at the tap** at under ₹6,000, built for Indian tariffs, intermittent supply and an offline app.

## 4. Unit cost and price [C]

Prototype cost from our own parts list (`v2/DESIGN.md`, purchase order):

| Part | Prototype cost |
|---|---|
| Hub + valve | ₹2,600–4,500 |
| Valve-kit sensors + cover | ₹2,500–2,700 |
| 1 tap light | ~₹1,000 |
| **Kit with 1 tap light** | **₹6,100–8,200** |

**Assumption, to state clearly:** at 1,000+ units, bulk parts and a custom PCB cut the bill of materials by about 40%, to about **₹3,700–4,900**.

| | Value |
|---|---|
| Kit price (hub + sensors + 1 light) | **₹7,999** |
| Each extra tap light | **₹799** (cost about ₹600 at volume) |
| Gross margin at volume | about **39–54%** |
| Optional app plan (alerts to a closed app, history, leaderboard) | ₹49/month |

## 5. Customer payback [C]

Assumptions:
- 4-person home at 540 L/day, which is **16.2 kL a month**;
- 30% saving, the Bengaluru sub-metering figure;
- ₹50 per kL.

Results:
- Water saved: **4.9 kL a month**, worth about **₹243 a month**.
- Payback on water bills alone: ₹7,999 ÷ 243 = **about 33 months**.

**Be honest with the judges:** the bill saving alone is slow. The stronger case is **damage avoided**. One burst or overflow that floods a flat costs far more than ₹8,000, and the valve shuts it off in seconds. Pitch it as **water safety plus savings**, not savings alone.

## 6. Sales plan, 3 years [C]

| Year | Homes | Revenue (₹7,999 + 1 extra light on average) | Notes |
|---|---|---|---|
| 1 | 1,000 | ₹0.88 crore | Pilot societies in Pune, direct + society deals |
| 2 | 5,000 | ₹4.4 crore | 2 more metros, builder partnerships |
| 3 | 10,000 | ₹8.8 crore | Matches the SOM |

**Break-even** [C]: with about ₹25 lakh a year of fixed costs (team of 4, tooling, certification) and about ₹3,800 margin per home, break-even comes at **about 660 homes a year**, inside year 1.

## 7. Questions Shark Tank judges will ask

1. **"Why would a family pay ₹8,000?"** Safety: one flood costs more. Also, the tap light changes behaviour every day, which a bill can't.
2. **"What stops a big brand copying you?"** Price and fit for India: offline-first, 433 MHz tap lights with no Wi-Fi per tap, Indian tariffs and intermittent supply. Speed to societies. A patent is filed or in progress.
3. **"Is it legal to sell?"** 433 MHz is licence-free in India at ≤10 mW; type approval is needed before sale. Our radio use is about 6% duty, under the 10% limit.
4. **"Proof it works?"** Show the CAD, the app and the firmware simulation. Say clearly that field data comes next; don't claim results we don't have.
5. **"Who installs it?"** A plumber, in about 1 hour at the main line. Offer installation as part of society deals.
6. **"Your margin at prototype is thin."** Yes. The volume bill of materials with a custom PCB is the plan, and the ~40% cut is the key assumption to prove.

## Sources

| Source | Used for |
|---|---|
| [IMARC: India smart water meters market](https://www.imarcgroup.com/report/en/india-smart-water-meters-market) | Market size, 2025 |
| [Frost & Sullivan: smart water metering, India](https://store.frost.com/growth-opportunities-in-smart-water-metering-india-forecast-to-2030.html) | Faster market estimate |
| [Industry blog: 8 M apartments in the top 24 cities](https://www.eawater.com/?p=3621) | Apartment count |
| [Lok Sabha answer: tap connections](https://eparlib.sansad.in/bitstream/123456789/2985915/1/AU2929_gc3vC0.pdf) | Households with tap water |
| [Deccan Herald: Bengaluru apartment meters, ~30% saving](https://www.deccanherald.com/amp/story/india%2Fkarnataka%2Fbengaluru%2Fnew-apartments-may-need-to-get-their-own-water-meters-soon-2950203) | Saving from sub-metering |
| [Belkin / Phyn India](https://www.belkin.com/in/p/plus-smart-water-assistant-shutoff/PHNSWA01.html) | Competitor |
| [YoLink FlowSmart (ubuy)](https://www.ubuy.co.in/product/Q5LFROVBO-nsf-certified-yolink-flowsmart-all-in-one-smart-water-meter-auto-shutoff-for-3-4-pipes-lora-long-range-real-time-leak-detection-10-year) | Competitor price |
| [Gearwell kit](https://www.cart2india.com/leak-detection-tools/gearwell-water-leak-sensor-2way-overflow-detection-system-with-1-valve-home-leak-alarm-automatic-water-shutoff-device/00000000004391287417) | Competitor price |
| [Tuya valve (ubuy)](https://www.ubuy.co.in/product/7H9MZMSDC-eversecu-tuya-smart-wifi-bluetooth-smart-water-valve-shutoff-wifi-control-water-valve-compatible-with-alexa-google-and-application-program) | Competitor price |
| [SONOFF sensor (IndiaMART)](https://m.indiamart.com/proddetail/sonoff-snzb-05p-zigbee-water-leak-sensor-smart-leak-detector-works-with-zigbee-hub-2857857804112.html) | Competitor price |
| [Aqara sensor](https://smartify-website.pages.dev/product/aqara-water-leak-sensor) | Competitor price |
