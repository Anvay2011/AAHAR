# AAHAR: freshness measured inside the vessel

![3D render of the AAHAR probe (intended design)](docs/images/probe_render.jpg)
<sub>3D render of the intended probe design, not the built prototype.</sub>

AAHAR is a handheld probe that checks whether cooked food (khichdi, rice, dal/sambar) is still safe to serve. It reads the food from **inside** the pot, not just the surface, and keeps a hash-linked record of every reading.

AAHAR stands for **Automated Alert for Hygiene and Adulteration Risk**. It was built for school kitchens in India's Mid-Day Meal Scheme, which feeds about 118 million children. Today the check there is a cook's sight and smell, and nothing is written down. AAHAR is aimed at the grey zone, food that is a day or two old where nobody is sure, and gives a number instead of a guess.

The team has letters of intent for pilots from Tomorrow's Foundation, an NGO that works with government schools, and from the Marriott hotel chain.

> **Status: Gen 2 lab prototype.** The logger runs end to end on simulated data. The firmware compiles and its logic passes tests against simulated hardware, but it has not run on a real ESP32 yet. The app has not been used with a real probe. The hardware has not been fully tested on real food yet, and the sensing idea is still being proven (see [Results](#results)). Do not use it to decide whether real food is safe to eat.

▶️ **[Watch the 90-second pitch video](https://youtu.be/u0RUA2iYxig)** ([file](media/AAHAR_pitch_90s.mp4))

> Started in 2025. Published to GitHub in December 2026.

## Two generations

| | Gen 1: gas-sensor box (2025) | Gen 2: insertable probe (in progress) |
|---|---|---|
| Senses | Gases above the food (MQ4 + MQ135), temperature and humidity (DHT11) | Conductivity, pH and temperature **inside** the food |
| Where | Headspace of a sealed chamber | At a depth chosen by the app |
| Status | Built and demonstrated | Being built now; bench tests in progress |

Smell-type sensors only read what escapes from the surface, but spoilage starts inside the vessel. That is why Gen 2 is an insertable probe. This repo's firmware, logger, app and CAD are for Gen 2.

<p align="center"><img src="docs/images/gas_prototype_sampling.jpg" width="48%" alt="Gas-sensor prototype sampling food"> <img src="docs/images/gas_prototype_sensors.jpg" width="48%" alt="Gas-sensor prototype sensor array"></p>
<p align="center"><sub>Gen 1, the gas-sensor box, from the pitch video.</sub></p>

## How it works

- **4-pin conductivity:** two outer stainless pins pass short pulses and two inner pins sense voltage. Growing bacteria turn nutrients into ions, so the food's resistance drops. Readings are temperature-corrected to 25 °C.
- **pH:** a glass pH probe read through an ADS1115 ADC, with two-point calibration and an optional third point.
- **Temperature:** DS18B20 probe at the tip.
- **Hash-linked log:** each capture is stored on the ESP32 in a hash chain (`hash = SHA-256(previous hash + record)`), so editing or removing a record in the middle breaks every hash after it. It does not yet catch the newest records being removed, the whole log being cleared, or a full rewrite by someone who recalculates the hashes. That needs the latest hash to be saved somewhere else too.
- **Optional:** AD5933 chip for a full 5–100 kHz impedance spectrum.

```
 4 steel pins |  ESP32 ── I2C ── ADS1115 ← pH board ← pH probe
 D1 S1 S2 D2  |    ├──── 1-Wire ── DS18B20
              |    ├──── GPIO/ADC ── 4-pin resistance
              |    └──── USB serial + Bluetooth LE → laptop logger / browser app
```

## What's in this repo

| Folder | Contents |
|---|---|
| `firmware/aahar_v2/` | ESP32 Arduino firmware |
| `logger/` | Python logger and analysis/plotting (`aahar_logger.py`, `analyze.py`) |
| `app/` | Browser app (Web Serial / Bluetooth) that reads the probe and checks the hash chain |
| `cad/` | Parametric CAD script (`aahar_cad.py`) and STEP/STL files for the bench head and handheld probe; `print-these-ph12.3/` is the bench head sized for a 12.3 mm pH probe, made with `python3 aahar_cad.py --ph-diameter 12.3 --out <folder>` (first `pip install cadquery`) |
| `tests/` | Test score sheet and sensory scoring scale |
| `site/` | Project website (Next.js) |
| `BOM.csv` | Parts list with Indian suppliers (about ₹9,900) |
| `docs/` | Build notes (wiring, calibration and the 12 tests), architecture and timeline |

## Quick start

1. **Firmware:** Arduino IDE → Boards Manager → "esp32 by Espressif", version 3.x (4.0 does not work with this sketch yet). Install the OneWire, DallasTemperature and Adafruit ADS1X15 libraries. Open `firmware/aahar_v2/aahar_v2.ino` and upload. Serial Monitor at 115200 baud, send `info`.
2. **Logger:** `cd logger && pip3 install -r requirements.txt`, then try `python3 aahar_logger.py --simulate --out data/sim.csv`.
3. **App:** open the [live app](https://anvay2011.github.io/AAHAR/app/) in Chrome and press **Connect USB** (it shows readings only with a probe connected). To run it from this repo instead: `cd app && python3 -m http.server 8000`, open http://localhost:8000 in Chrome and press **Connect USB**.

Wiring, calibration and the test plan are in [`docs/BUILD_GUIDE.md`](docs/BUILD_GUIDE.md). How the parts fit together: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md). Project history: [`docs/TIMELINE.md`](docs/TIMELINE.md).

## Safety

- A glass pH electrode must never go into food people will eat, because it can break.
- FDM-printed parts are not food-safe.
- **All food tested with Gen 2 is thrown away.** A pilot unit would need a non-glass (ISFET) pH sensor and a steel shaft.

## Results

No food results yet. The two tests that decide whether the idea works are Test 7 (spoilage over time) and Test 8 (reading at depth), described in the [build notes](docs/BUILD_GUIDE.md).

## Competitions and recognition

- Conrad Challenge 2025–26
- Conrad Challenge 2026–27
- SEVA FIRST 2026
- Emergent Ventures grant application (2025)
- Presented to Dr Jitendra Singh, Minister of State for Science and Technology, Government of India
- Letters of intent for pilots from Tomorrow's Foundation and the Marriott hotel chain

## Author

**Anvay Varshney** ([@Anvay2011](https://github.com/Anvay2011)), co-founder of AAHAR. Hardware, firmware, software and website.

## Licence

[MIT](LICENSE) © 2026 Anvay Varshney
