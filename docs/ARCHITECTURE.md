# Architecture

```
316L probe tip ─► ESP32 ─► USB serial / Bluetooth LE ─► laptop logger or browser app ─► kitchen dashboard
 (4 steel pins,     │
  pH, DS18B20)      └─► hash-chained log on the device (LittleFS)
```

## Sensing

| Quantity | Sensor | Notes |
|---|---|---|
| Conductivity | 4 stainless pins (tetrapolar), driven by the ESP32's own GPIO + ADC | Corrected to 25 °C. Compared against the same batch's own baseline, because recipe salt and water change it more than spoilage does |
| pH | Glass pH probe → ADS1115 16-bit ADC | Two-point calibration, optional third point. Glass is for bench tests only |
| Temperature | DS18B20 at the tip | Also used for the conductivity correction |
| Impedance spectrum (optional) | AD5933, 5–100 kHz | Upgrade path |

## Hash-linked log

Every capture is stored as `hash = SHA-256(previous hash + record)`. Changing an old record, or deleting one from the middle, breaks every hash after it. The firmware, the Python logger and the browser app all check the chain the same way.

What it does not catch yet: the newest records being removed, `log clear YES`, or someone rewriting the whole log and recalculating the hashes. There is no secret key, and the latest hash is not saved anywhere outside the device. Sending that hash to the laptop or a server after each capture would close most of this gap.

## Software

| Part | Folder | Runs on |
|---|---|---|
| Firmware | `firmware/aahar_v2/` | ESP32 / ESP32-S3 |
| Logger + analysis | `logger/` | Laptop (Python) |
| Probe app | `app/` | Chrome (Web Serial / Web Bluetooth) |
| Project website + dashboard | `site/` | Next.js |

## Main risk

Conductivity changes measurably only at about 10⁶–10⁷ bacteria per mL, so the probe may detect spoilage late rather than early. Test 7 (spoilage time course) in the build guide is the experiment that decides this.
