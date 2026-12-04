import math
print("=== 1. Electrode switch: resistance of stream vs film ===")
# geometry: two 1 mm stainless pins, 5 mm into a ~10 mm stream, 10 mm apart
a, L, gap, dstream = 0.5e-3, 5e-3, 10e-3, 10e-3
aer = 2.5     # aerated stream conducts ~2-3x worse than solid water (assumption)
def r_stream(us_cm):
    rho = 1/(us_cm*1e-4)                  # ohm*m
    pin = rho/(2*math.pi*L)*math.log(2*L/a)  # spreading resistance of one pin
    col = rho*gap/(math.pi*(dstream/2)**2)   # water column between pins
    return aer*(2*pin+col)
def r_film(us_cm, t=0.1e-3, w=3e-3):   # wet film on the wall between pins
    rho = 1/(us_cm*1e-4); return rho*gap/(w*t)
print(f"{'water uS/cm':>11} {'stream kohm':>11} {'film kohm':>10} {'ratio':>6}")
for s in (50,100,200,300,500,1000):
    print(f"{s:>11} {r_stream(s)/1e3:>11.0f} {r_film(s)/1e3:>10.0f} {r_film(s)/r_stream(s):>6.0f}")

print("\n--- pull-down choice: ON needs Vin>=0.75*Vbat, OFF needs Vin<=0.20*Vbat (Schmitt margins) ---")
for rpd in (47e3,100e3,150e3,220e3,470e3,1e6):
    row=[]
    for s in (100,200,300,500,1000):
        on  = rpd/(rpd+r_stream(s)) >= 0.75
        off = rpd/(rpd+r_film(s))   <= 0.20
        row.append(f"{s}:{'ok' if on and off else ('NO-ON' if not on else 'FILM-ON')}")
    print(f"Rpd {rpd/1e3:>5.0f}k  " + "  ".join(row))
print("Old advice 1 Mohm, film at 300 uS/cm -> Vin = %.0f%% of Vbat (would switch ON)" % (100*1e6/(1e6+r_film(300))))

print("\n=== 2. Electrode wear (worst case: all current dissolves the + pin) ===")
I = 4.5/(150e3+r_stream(300)); Q = I*3600*365   # 1 h/day of flow
mg = Q*55.85/(2*96485)*1e3
pin_mg = math.pi*a**2*L*1e9*7.9e-3*1e3/1e3  # mm3 * mg/mm3
pin_mg = math.pi*(0.5**2)*5*7.9
screw_mg = math.pi*(1.5**2)*6*7.9
print(f"current {I*1e6:.0f} uA, worst-case loss {mg:.1f} mg/yr; 1x5 mm pin = {pin_mg:.0f} mg, M3x6 screw = {screw_mg:.0f} mg")
print(f"spread over 50,000 L/yr through that tap: {mg*1000/50000:.2f} ug/L (BIS IS 10500 iron limit 1000 ug/L, nickel 20 ug/L)")

print("\n=== 3. Tap unit battery life (RX480E <=5 mA + one LED ~5 mA) ===")
Ion = 10.0
for name,cap in (("3 x AA alkaline",1800),("3 x AAA alkaline",850),("your 600 mAh LiPo",540)):
    for use,mins in (("kitchen",60),("basin",15),("hostel wash tap",120)):
        mah = Ion*mins/60 + 0.002*24   # + ~2 uA always-on Schmitt
        print(f"  {name:<18} {use:<16} {mah:5.1f} mAh/day -> {cap/mah:6.0f} days")

print("\n=== 4. UV-C on a battery tap (current firmware: 2 min per run) ===")
P = 6.0*0.100/0.85   # 6 V x 100 mA LED through a boost converter
for runs in (2,4,12):
    mah = P*120*runs/3600/3.7*1000
    print(f"  {runs:>2} runs/day: {mah:5.1f} mAh/day -> 1200 mAh lasts {1200/mah:4.0f} days on UV-C alone")
irr = 20/(2*math.pi*2**2*(1-math.cos(math.radians(60))))  # 20 mW into 120 deg at 2 cm
print(f"  dose on a directly lit surface 2 cm away in 2 min: {irr*120:.0f} mJ/cm2 (works where light reaches; mesh shadows and scale block it)")

print("\n=== 5. 433 MHz duty cycle (India 2022 rules: 10 mW e.r.p., <=10% duty) ===")
word = (32 + 24*4)*350e-6      # rc-switch protocol 1 (EV1527): sync + 24 bits
for rep,period in ((10,1),(10,3),(4,1),(4,3)):
    duty = rep*word/period
    print(f"  {rep:>2} repeats every {period} s: burst {rep*word*1e3:4.0f} ms, duty {duty*100:4.1f}% {'OK' if duty<=0.10 else 'TOO HIGH'}")

print("\n=== 6. Main-line meter vs a real toilet leak ===")
leak = 15000/30/24/60
print(f"  15,000 L/month toilet leak = {leak:.2f} L/min continuous")
print(f"  YF-S201 rated range starts at 1 L/min -> {'misses it' if leak<1 else 'sees it'}")
print(f"  Class B 15 mm meter Qmin 30 L/h = {30/60:.2f} L/min (starts registering below this)")

print("\n=== 7. Pressure sensor (Rs 149, 0-0.5 MPa, 0.5-4.5 V) vs gravity head ===")
for h in (1,3,9):
    kpa = 1000*9.81*h/1000
    print(f"  {h} m below tank -> {kpa:5.1f} kPa = {100*kpa/500:4.1f}% of full scale; 1%-FS accuracy = +-5 kPa")
print(f"  for CHANGES: 8 mV per kPa, so a 1 kPa drop is ~8 mV (needs averaging or an ADS1115)")
