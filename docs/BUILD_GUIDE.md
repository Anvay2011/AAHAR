# AAHAR Gen 2 build notes

My plan for a 3-week build of the Gen 2 insertable probe, started 14 Nov 2026, on a ₹5,000–15,000 budget.
Scope: bench rig first, then a 3D-printed handheld probe; firmware + laptop logger + browser/phone app;
no lab (home ground truth); foods = khichdi, plain rice, dal/sambar.

## 0. Read this first: what is proven and what is not

| Thing | Status |
|---|---|
| CAD (STEP + STL) | Generated and checked for size and solid validity. **Not test-printed.** Sensor hole sizes are nominal: measure the parts and edit `cad/aahar_cad.py`. `cad/print-these-ph12.3/` is the bench head resized for my 12.3 mm pH probe (`python3 aahar_cad.py --ph-diameter 12.3 --out <folder>`). |
| Firmware | Logic tested against simulated hardware (readings, calibration, hash chain, detection of an edited record all pass) and compiles with ESP32 core 3.x. v0.2 adds an optional third pH calibration point. **Not yet run on a real ESP32.** |
| Python logger + analysis | Run end to end on simulated data. |
| Browser app | Script syntax-checked; its hash-chain check agrees with the firmware and Python. **Never opened in a browser against a real probe.** |
| The science | **Unproven.** Section 1 explains why the signal may be late or weak. Test 7 is the experiment that decides it. |

## 1. What the research showed (five findings)

1. **Impedance in cooked food is mostly a conductivity measurement.** Cooking destroys cell
   membranes, so the classic "cell membrane" impedance signature used for meat and fish is
   largely gone. What remains is the well-documented *impedance microbiology* effect: growing
   bacteria turn uncharged nutrients into ions, so resistance falls. The catch is that this
   only becomes measurable at roughly 10^6–10^7 bacteria per mL. **So the probe may detect
   spoilage late, not early.** That is the main risk to the product claim.
2. **Conductivity moves about 2 % per °C**, and salt or water differences between recipes move
   it far more than spoilage does. Only "change versus the same batch's own baseline,
   temperature-corrected" can mean anything. The firmware and app are built around that.
3. **pH probes are the weak link.** The food-grade spear probe (DFRobot SEN0249) is about
   ₹9,800 in India, out of stock, and rated only to 60 °C. Ordinary glass-bulb probes are
   also rated to about 60 °C. Gen 2 therefore uses a standard glass-bulb probe: fine in dal,
   sambar and wet khichdi, unreliable pushed into firm rice (use the slurry method there).
   pH cannot be read in food held above 60 °C. Food above 60 °C is outside the danger zone
   anyway, so the claim becomes "checks food that has dropped below 60 °C".
4. **Cooked rice at room temperature (30 °C) was judged spoiled by a sensory panel on day 2**
   in a published study, with *Bacillus cereus* as the spoilage organism. Plan test runs of
   48–72 hours with readings every 4–6 hours.
5. **No affordable ready-made AD5933 impedance board is sold in India.** The bare chip is
   about ₹2,300. So day-1 measurements use a 4-pin pulse method on the ESP32 itself (parts
   worth ₹20), and the AD5933 is an optional upgrade for a true 5–100 kHz spectrum.

Two things for the pitch and site: a glass electrode must never go into food that people will
eat (breakage), and FDM-printed parts are not food-safe. **Gen 2 is a lab prototype. All tested
food is thrown away.** A pilot unit needs a non-glass (ISFET) pH sensor and a steel shaft.

## 2. How Gen 2 works

```
              +-------------------- handle --------------------+
 4 steel pins |  ESP32 ---- I2C ---- ADS1115 <- 10k/10k <- pH board <- pH probe (BNC)
 D1 S1 S2 D2  |    |  \---- I2C ---- AD5933 (optional)
 (5 mm pitch) |    |------- 1-Wire - DS18B20
              |    |------- GPIO/ADC - 4-pin resistance (D1,S1,S2,D2)
              |    \------- USB serial + Bluetooth LE -> laptop logger / browser app
              +------------------------------------------------+
```

- **4-pin resistance:** the outer pins (D1, D2) pass short, alternating, charge-balanced
  pulses; the inner pins (S1, S2) only sense voltage. Because the sense pins carry no
  current, electrode polarisation does not corrupt the reading. Output `r4` in ohms, then
  `mScm` and temperature-corrected `mScm25`.
- **pH:** probe → amplifier board (5 V) → divider → ADS1115. Two-point calibration in
  firmware, slope corrected for temperature.
- **Record:** `capture` stores vessel, batch, depth, photo hash and the reading in a
  hash-chained log on the device (`hash = SHA-256(previous hash + record text)`).

### Wiring (classic ESP32 DevKit; ESP32-S3 pins are in the firmware header)

| From | To |
|---|---|
| ESP32 3V3 | ADS1115 VDD, DS18B20 red, 4.7 kΩ pull-up to DS18B20 data |
| ESP32 5V (VIN) | pH board V+ |
| GND | everything |
| GPIO21 / GPIO22 | SDA / SCL of ADS1115 (and AD5933) |
| pH board signal out | 10 kΩ → node → 10 kΩ → GND; node → ADS1115 A0 |
| GPIO4 | DS18B20 data (yellow) |
| GPIO25 | 150 Ω → node N1 → pin D1 |
| node N1 | 1 kΩ → GPIO34 |
| pin S1 | 1 kΩ → GPIO35 |
| pin S2 | 1 kΩ → GPIO32 |
| pin D2 | node N2 → 150 Ω → GPIO26 |
| node N2 | 1 kΩ → GPIO33 |
| GPIO27 | push button → GND |

Pin order along the tip is D1, S1, S2, D2. Check the pin map against the exact ESP32 board before wiring.

## 3. Shopping list

Full list with links and notes: `BOM.csv`. Estimated total **₹9,869 before shipping**
(₹6,937 order today, ₹2,393 optional AD5933, ₹539 handheld power parts). Links marked
"SEARCH LINK" are searches, not verified product pages; prices there are estimates.

Order today (needed for Tests 1–9):
- DFRobot Gravity analog pH kit, ₹3,099: https://robu.in/product/dfrobot-gravity-analog-ph-sensor-for-arduino/
- ADS1115 module, ₹149: https://robu.in/product/i2c-ads1115-16-bit-adc-4-channel-module-with-programmable-gain-amplifier/
- DS18B20 waterproof probe ×2: https://st.robu.in/product/ds18b20-water-proof-temperature-probe-black-1m/
- Pen pH meter (reference instrument), ₹799: https://www.amazon.in/Digital-Meter-Type-0-14-Display/dp/B0HCXW4B69
- 1 % resistor kit, 10 µF + 100 nF ceramic capacitors, stainless 2 mm spokes, PETG, M3×12 screws,
  epoxy, heat-shrink, silicone, 0.01 g scale, distilled water, pure salt, 70 % IPA, 12 lidded containers.

Order in parallel (Test 10, optional): AD5933YRSZ chip + two SSOP-16 adapter boards.
Handheld power (week 3): TP4056 USB-C (₹49, https://probots.co.in/tp4056-1a-li-ion-lithium-battery-charging-module-with-current-protection-type-c.html), MT3608, 18650 cell, button.

## 4. Three-week plan

| Days | Work | Gate to pass |
|---|---|---|
| 1 | Order parts. Install Arduino IDE + ESP32 core + libraries. Start printing the bench head. | – |
| 2–4 | Build the bench rig on a breadboard. Tests 1–5. | Electronics measure known things correctly |
| 5–6 | Tests 6 and 9 on fresh food. | Noise floor known |
| 7–10 | Test 7 on khichdi, rice, dal (runs overlap). Test 8. | **Go / no-go on the sensing idea** |
| 11–14 | Print shaft + handle, move electronics in, battery. Test 11. | Handheld works untethered |
| 15–17 | Test 10 if the AD5933 arrived. Repeat Test 7 with the handheld. | – |
| 18–21 | Test 12 blind trial. Write up results honestly. Update site figures with real data. | – |

If Test 7 shows no usable signal by day 10, stop building the handheld. The
fallback is to keep temperature-history + pH + hash-linked log as the product and drop
the impedance claim.

## 5. Stage 1: bench rig, step by step

1. **Print** `01_bench_head_half_A`, `02_bench_head_half_B`, `03_bench_rest_plate` in PETG
   (section 8 has settings). Measure the pH probe, DS18B20 capsule and spoke with calipers
   first; if they differ from 12.0 / 6.0 / 2.0 mm by more than 0.3 mm, edit the top of
   `cad/aahar_cad.py` and re-run it.
2. **Make 4 pins:** cut spoke into 40 mm pieces, file the ends smooth, sand lightly, clean
   with IPA. Solder a wire to one end of each (stainless needs acid flux or a crimp/screw
   joint; a tight wrapped joint covered in heat-shrink is acceptable for the bench).
3. **Assemble the head:** lay pins in half B so exactly 15 mm sticks out of the tip face.
   Epoxy the embedded 25 mm. Lay the DS18B20 so its capsule tip is level with the pin tips.
   Lay the pH probe so its bulb guard sticks out about 15 mm. Screw half A on. Let it cure.
   Label the wires D1, S1, S2, D2.
4. **Breadboard** the wiring table in section 2. Keep the pH board away from the ESP32 antenna.
5. **Flash:** Arduino IDE → Boards Manager → "esp32 by Espressif". Library Manager →
   OneWire, DallasTemperature, Adafruit ADS1X15. Open `firmware/aahar_v2/aahar_v2.ino`,
   pick the board, upload. Serial Monitor at 115200, send `info`.
6. **Laptop tools:** `cd logger && pip3 install -r requirements.txt`. Try
   `python3 aahar_logger.py --simulate --out data/sim.csv` to learn the prompts.
7. **Browser app on the laptop:** `cd app && python3 -m http.server 8000`, open
   http://localhost:8000 in Chrome, press Connect USB (close the Arduino Serial Monitor first).

## 6. The tests

Do them in order. Write every result down. "Pass" lines are my proposed criteria; tighten
them if the data allows.

**Test 1 – Bring-up.** Send `info`. Pass: `"ads1115":true`, `"ds18b20":true`, `"fs":true`.
With pins in air, `read` shows flag `nocontact`.

**Test 2 – Resistance accuracy (dummy cell).** Build D1—100 Ω—S1—R—S2—100 Ω—D2 from
resistors (no pins). With R = 100 Ω send `calr 100`. The raw value reads about 20 % low
before this step because the ESP32 pin's own resistance is in the current path; `calr`
removes it. Then swap R = 22, 47, 220, 470, 1000 Ω and `read` ten times each.
Pass: within ±3 % of the resistor (±5 % at 22 Ω), spread under 1 %, no `adc_range` flag
from 22 to 470 Ω. If 1000 Ω shows `adc_range`, note the usable upper limit.

**Test 3 – Temperature.** Stirred ice-water slurry: 0 ± 0.5 °C. Boiling water in Bangalore
(about 920 m): roughly 97 °C, pass 96–98. Room: agree with another thermometer within 1 °C.

**Test 4 – pH.** Mix buffers with distilled water. Probe in 6.86 → wait 2 min → `calph mid 6.86`.
Rinse. Probe in 4.01 → `calph low 4.01`. Optional third point: probe in 9.18 → `calph high 9.18`. Pass: 9.18 buffer reads within ±0.15; drift in 6.86
over 10 min under 0.05; agreement with the pen meter within ±0.2 in three liquids (tap water,
milk, diluted lemon juice). Recalibrate every test day. Store the probe in its cap with pH 4
buffer or KCl storage solution, **never in distilled water**, never dry.

**Test 5 – Cell constant.** Dissolve 5.84 g pure salt in distilled water, make up to exactly
1.000 L (0.1 M NaCl, about 10.67 mS/cm at 25 °C). Use a container at least 8 cm wide; keep
the pins 2 cm from walls and bottom. `calk 10.67`. Dilute 100 mL of it to 1.000 L (0.01 M,
about 1.185 mS/cm). Pass: reads 1.185 within ±7 %. Warm the 0.1 M solution to about 40 °C:
`mScm25` should stay within ±5 % of 10.67. Then move the pins to 5 mm from the wall and note
how much the reading shifts (this tells you how careful insertion must be).

**Test 6 – Noise floor in food.** Fresh khichdi at about 40 °C in a 500 mL container. Ten
separate insertions at different spots, 60 s settle each. Record SD of pH and of `mScm25`.
Repeat for rice and dal. Expect dal under 3 % spread, rice much worse (air gaps). **The
detection threshold for each food = 3 × this SD.** Put those numbers into the app's threshold
boxes later.

**Test 7 – Spoilage time course (the deciding experiment).** Per food: cook one batch, stir
well, fill 6 lidded containers (≥ 300 g, ≥ 6 cm deep). 3 stay at room temperature, 3 go in
the fridge as controls. Use `python3 aahar_logger.py --port <port> --out data/<food>_run1.csv`.
Measure at 0, 4, 8, 12, 24, 30, 36, 48 h (72 h if nothing has happened):
- fridge samples first, then room samples (stops you carrying bacteria into the controls);
- probe with the pins fully buried and the tip face about 3 cm below the surface (40 mm mark on the long shaft), 60 s, logger takes 3 readings;
- pen-meter pH on a slurry (10 g food + 20 mL distilled water, stirred);
- smell and appearance scores from `tests/scoring_scale.txt`;
- rinse with distilled water and wipe with IPA between samples.

Then `python3 analyze.py plot data/<food>_run1.csv`. Decide using this table, fixed in advance:

| Outcome | Meaning |
|---|---|
| Room samples cross 3×SD in pH or `mScm25` **before** smell reaches 3; fridge controls stay inside 3×SD | Hypothesis supported for that food. Continue. |
| Signal appears only **when or after** smell reaches 3 | No earlier than a nose. Value is the objective record, not early warning. Reword the pitch. |
| No signal by 48–72 h although the food is clearly off | Sensing approach fails for that food. Stop and rethink. |

**Test 8 – Depth (the pitch's core claim).** In a tall vessel put 8 cm of a room-temperature
batch that is 24 h old, then 8 cm of the same recipe freshly cooked on top. Read at the 20,
60, 100 and 140 mm marks. Pass: a clear step in pH and/or `mScm25` between the top two and
bottom two depths, larger than 3×SD.

**Test 9 – Confounders.** On fresh food: (a) stir in 0.5 % salt by weight: conductivity
should jump while pH stays put. (b) Stir in 10 % water. (c) Log a hot sample every 5 min
(`--auto 300`) as it cools from 60 °C to room temperature: `mScm25` should be flat within
±5 %. If it slopes, that food's coefficient is not 2 %/°C; fit it from the data.

**Test 10 – AD5933 spectrum (optional).** Solder the chip to the adapter. Check the pinout
against the datasheet before powering (expected: 4 RFB, 5 VIN, 6 VOUT, 8 MCLK, 9 DVDD,
10–11 AVDD, 12 DGND, 13–14 AGND, 15 SDA, 16 SCL). Supply 3.3 V with 100 nF + 10 µF
decoupling. RFB = 1.5 kΩ between pins 4 and 5. VOUT → 10 µF ceramic → 1 kΩ → D1; D2 → VIN.
Move the D1 and D2 leads from N1/N2 to this chain (never connect both circuits at once),
send `zmode 1`. Calibrate with a 100 Ω resistor between the D1 and D2 leads (`calz lo 100`)
then 1 kΩ (`calz hi 1000`). Checks: a 470 Ω resistor reads 470 ± 3 % with imaginary part
near 0 at all five frequencies; 470 Ω in parallel with 100 nF reads about 264 Ω at 5 kHz,
151 Ω at 10 kHz, 79 Ω at 20 kHz, 32 Ω at 50 kHz, 16 Ω at 100 kHz. Then repeat one Test 7
run and see whether the frequency dependence adds anything beyond `mScm25`.

**Test 11 – Handheld integration.** Battery runtime (target a 4 h shift), Bluetooth range in
a kitchen, 20 captures then `log verify` = intact, power-cycle and verify again, wipe-down
with a damp cloth does not change readings.

**Test 12 – Blind trial.** Someone else prepares 10 coded containers, a mix of fresh and
24–36 h room-temperature food, each with its own fresh baseline reading taken at cooking.
Classify with the thresholds from Test 6/7. Report how many were right, and say n = 10.

## 7. Stage 2: handheld probe

1. Print `04`, `05`, `06`, `07`. Assemble the long shaft exactly like the bench head (same
   pin geometry, so the Test 5 cell constant should carry over; re-run Test 5 to confirm).
2. Seal the shaft seam and tip with a thin bead of silicone. Cure 24 h.
3. Shaft top goes 40 mm into the handle tray; two M3 screws through the tray floor into
   half B.
4. Power: cell → TP4056 → slide switch → MT3608 set to 5.0 V (set it **before** connecting
   anything) → ESP32 5V pin and pH board. Modules fixed with double-sided foam tape.
5. Button on GPIO27 in the lid. Pressing it takes a capture using the vessel, batch and
   depth last set from the app.
6. Depth marks: a mark labelled *d* at the food surface means the pin mid-point is *d* mm
   deep. Marks run 20–180 mm.

Phone use: the app needs HTTPS on a phone. Put the `app` folder on Vercel or GitHub Pages,
open it in **Chrome on Android**, press Connect Bluetooth. iPhones cannot do this (no Web
Bluetooth in Safari).

## 8. Printing

PETG, 0.2 mm layers, 4 walls, 25 % infill. Shaft and head halves: flat split face on the
bed, no supports. Handle tray: floor on the bed; the shaft slot needs support or will sag.
Lid: flat side down. The 220 mm shaft fits the A1's 256 mm bed. `00_probe_assembly.step`
is for viewing in Onshape; the numbered STEP files import as editable solids.

## 9. Safety

- Never taste a test sample. Cooked rice left out can carry *Bacillus cereus* toxin that
  reheating does not destroy. Bin every sample; wash hands; gloves for 24 h+ samples.
- Keep test food away from the family fridge shelf used for real food (use a closed box).
- Glass pH bulb: if it breaks in a sample, discard the sample and all glass carefully.
- Li-ion: use a protected cell, never charge unattended, set the boost module before wiring.
- The device **flags deviation and records the check. It does not certify food as safe.**

## 10. Open issues and things to check

1. **Run the firmware on the real board.** It compiles, but has only run against simulated hardware so far.
2. **Confirm the ESP32 variant and phone.** The pin map and the phone app depend on them.
3. **No native Android app yet.** The browser app covers Android over Bluetooth; a native app may come later.
4. The 4-pin pulse method on ESP32 pins is reasoned from first principles and
   simulated, not a published circuit. Test 2 is its proof. If it fails, fall back to the AD5933.
5. ESP32 ADC accuracy limits low-resistance (very salty) readings. If Test 2 fails at 22 Ω,
   change both 150 Ω resistors to 100 Ω and re-run.
6. AD5933 details (pinout, MCLK pin handling with the internal clock, RFB value) are from
   a summary of the datasheet. Verify against the PDF before soldering.
7. Salt-standard conductivities (10.67 and 1.185 mS/cm) are textbook values for pure NaCl;
   table salt adds 1–3 % error.
8. The 64 mm wide paddle shaft is big. It is the simplest shape that holds a 12 mm pH probe
   beside the pins. A slimmer shaft needs a slimmer pH sensor.
9. CAD hole fits (0.2–0.6 mm clearance) are guesses for a Bambu A1 in PETG. Print the 70 mm
   bench head first; it is the fit test for the long shaft.
10. Sample sizes in Tests 7 and 12 are small. Results will be indicative, not statistical proof.

## 11. Sources

- Impedance microbiology threshold (10^6–10^7 CFU/mL): https://libna.mntl.illinois.edu/pdf/book%20chapters/8_2009_2.pdf and https://brieflands.com/articles/jjnpp-55308
- Cooked rice spoilage at room temperature, B. cereus: https://core.ac.uk/outputs/604347075 and https://pmc.ncbi.nlm.nih.gov/articles/PMC9914848
- Conductivity temperature coefficient (about 2 %/°C): https://atlas-scientific.com/blog/conductivity-temperature-compensation/ and https://www.pmda.go.jp/files/000209198.pdf
- AD5933 limits and front-end (CN-0217): https://www.analog.com/en/resources/reference-designs/circuits-from-the-lab/cn0217.html ; datasheet https://www.analog.com/en/products/ad5933.html
- Spear-tip pH probe specs and India price: https://www.dfrobot.com/product-1668.html and https://mgsl.in/products/dfr-sen0249
- pH electrode storage: https://www.vernier.com/manuals/gdx-ph-bnc
- EIS in food quality (review): https://mdpi.com/2077-0472/12/10/1525
