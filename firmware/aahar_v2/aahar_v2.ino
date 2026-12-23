/*
  AAHAR V2 probe firmware  (ESP32 / ESP32-S3, Arduino-ESP32 core 3.x, not 4.0)

  STATUS: compiles with core 3.x and its logic was tested against simulated
  hardware. NOT yet run on a real ESP32.

  Measures, inside the food at the probe tip:
    1. Temperature          DS18B20 (1-Wire)
    2. pH                   analog pH module -> 10k/10k divider -> ADS1115 A0
    3. Bulk resistance      4-pin (tetrapolar) charge-balanced pulse method on the
                            ESP32's own GPIO + ADC  -> conductivity (works on day 1)
    4. Impedance spectrum   OPTIONAL AD5933 on I2C (5 kHz - 100 kHz, complex Z)

  Every "capture" is written to a hash-chained log on the device (LittleFS).
  Talks line-based text over USB serial (115200) and Bluetooth LE (Nordic UART).
  Send "help" for the command list. Every reply is one JSON object per line.

  Libraries to install (Arduino IDE > Library Manager):
    OneWire (Paul Stoffregen), DallasTemperature (Miles Burton),
    Adafruit ADS1X15 (+ Adafruit BusIO)
  Board settings: Partition Scheme = "Default 4MB with spiffs" (or any with a
  data partition). On ESP32-S3: USB CDC On Boot = Enabled if you use the native USB port.
*/

#include <Arduino.h>
#include <Wire.h>
#include <math.h>
#include <Preferences.h>
#include <LittleFS.h>
#include <OneWire.h>
#include <DallasTemperature.h>
#include <Adafruit_ADS1X15.h>
#include <BLEDevice.h>
#include <BLEServer.h>
#include <BLEUtils.h>
#include <BLE2902.h>
#include "mbedtls/sha256.h"

// ----------------------------------------------------------------------------
// PIN MAP - check against YOUR board before wiring. ADC pins must be ADC1.
// ----------------------------------------------------------------------------
#if CONFIG_IDF_TARGET_ESP32S3
const int PIN_SDA = 8, PIN_SCL = 9;
const int PIN_ONEWIRE = 17;
const int PIN_DRV_A = 15, PIN_DRV_B = 16;
const int PIN_ADC_N1 = 1, PIN_ADC_S1 = 2, PIN_ADC_S2 = 5, PIN_ADC_N2 = 6;
const int PIN_BUTTON = 18, PIN_LED = 13;
const int ADC_MAX_MV = 2900;
#elif CONFIG_IDF_TARGET_ESP32
const int PIN_SDA = 21, PIN_SCL = 22;
const int PIN_ONEWIRE = 4;
const int PIN_DRV_A = 25, PIN_DRV_B = 26;
const int PIN_ADC_N1 = 34, PIN_ADC_S1 = 35, PIN_ADC_S2 = 32, PIN_ADC_N2 = 33;
const int PIN_BUTTON = 27, PIN_LED = 2;
const int ADC_MAX_MV = 2600;
#else
#error "Unsupported ESP32 variant: add a pin map for your board above."
#endif
const int ADC_MIN_MV = 120;

// ----------------------------------------------------------------------------
// Hardware constants
// ----------------------------------------------------------------------------
const float R_SENSE_OHM = 150.0f;      // R1 and R2 (measure yours, 1% parts preferred)
const int   PULSE_CYCLES = 200;        // averaged per reading (about 0.2 s)
const int   PULSE_SETTLE_US = 30;
const float PIN_EXPOSED_M = 0.015f;    // exposed length of each electrode pin
const float PH_DIVIDER = 2.0f;         // 10k/10k divider on the pH module output
const float TEMP_COEFF = 0.02f;        // conductivity temperature coefficient per degC

const uint8_t AD5933_ADDR = 0x0D;
const double  AD5933_MCLK = 16776000.0;
const int     N_FREQ = 5;
const double  FREQS[N_FREQ] = {5000, 10000, 20000, 50000, 100000};

const char* LOG_PATH = "/log.jsonl";
const char* FW_VERSION = "aahar-v2-0.2";

#define NUS_SERVICE "6E400001-B5A3-F393-E0A9-E50E24DCCA9E"
#define NUS_RX      "6E400002-B5A3-F393-E0A9-E50E24DCCA9E"
#define NUS_TX      "6E400003-B5A3-F393-E0A9-E50E24DCCA9E"

// ----------------------------------------------------------------------------
// Small complex-number helper for the AD5933 calibration maths
// ----------------------------------------------------------------------------
struct Cx { double re; double im; };
struct PulseResult { float r4, r2, iMa; bool rangeOk, contact; };
static Cx cx(double r, double i) { Cx c; c.re = r; c.im = i; return c; }
static Cx cxAdd(Cx a, Cx b) { return cx(a.re + b.re, a.im + b.im); }
static Cx cxSub(Cx a, Cx b) { return cx(a.re - b.re, a.im - b.im); }
static Cx cxDiv(Cx a, Cx b) {
  double d = b.re * b.re + b.im * b.im;
  if (d == 0) return cx(NAN, NAN);
  return cx((a.re * b.re + a.im * b.im) / d, (a.im * b.re - a.re * b.im) / d);
}

// ----------------------------------------------------------------------------
// Calibration (stored in NVS)
// ----------------------------------------------------------------------------
struct Cal {
  uint32_t magic;
  float phMidMv, phMidPh;        // e.g. reading in 6.86 buffer
  float phLowMv, phLowPh;        // e.g. reading in 4.01 buffer
  float phCalTempC;
  float rGain;                   // trim for the 4-wire resistance (1.0 = none)
  float kCell;                   // cell constant, 1/m : sigma = kCell / R4
  uint8_t zMode;                 // 0 = pulse (4-wire) path wired, 1 = AD5933 path wired
  float zCalLoOhm, zCalHiOhm;
  double xLoRe[N_FREQ], xLoIm[N_FREQ];
  double xHiRe[N_FREQ], xHiIm[N_FREQ];
  uint8_t zCalValid;             // bit0 = low point taken, bit1 = high point taken
};
const uint32_t CAL_MAGIC = 0xAA4A0201;
Cal cal;
Preferences prefs;
// Optional 3rd pH point (e.g. 9.18 buffer), stored in its own NVS keys so the Cal struct
// above (and any calibration already saved in it) is unchanged. NAN = not calibrated.
float phHighMv = NAN, phHighPh = NAN;

void calDefaults() {
  memset(&cal, 0, sizeof(cal));
  cal.magic = CAL_MAGIC;
  cal.phMidMv = 2500.0f; cal.phMidPh = 6.86f;      // placeholders until calibrated
  cal.phLowMv = 3004.0f; cal.phLowPh = 4.01f;
  cal.phCalTempC = 25.0f;
  cal.rGain = 1.0f;
  cal.kCell = 0.69315f / (3.14159265f * PIN_EXPOSED_M);   // ln2/(pi*L), ideal line electrodes
  cal.zMode = 0;
  cal.zCalLoOhm = 100.0f; cal.zCalHiOhm = 1000.0f;
}
void calLoad() {
  prefs.begin("aahar", false);
  phHighMv = prefs.getFloat("phHiMv", NAN);
  phHighPh = prefs.getFloat("phHiPh", NAN);
  if (prefs.getBytesLength("cal") == sizeof(cal)) {
    prefs.getBytes("cal", &cal, sizeof(cal));
    if (cal.magic == CAL_MAGIC) return;
  }
  calDefaults();
}
void calSave() { prefs.putBytes("cal", &cal, sizeof(cal)); }

// ----------------------------------------------------------------------------
// Globals
// ----------------------------------------------------------------------------
OneWire oneWire(PIN_ONEWIRE);
DallasTemperature dallas(&oneWire);
Adafruit_ADS1115 ads;
bool hasAds = false, hasAd5933 = false, hasTemp = false, fsOk = false;

BLECharacteristic* bleTx = nullptr;
volatile bool bleConnected = false;
String bleRxBuf, serialRxBuf;
SemaphoreHandle_t rxMutex = nullptr;       // guards bleRxBuf (BLE task vs loop task)

int64_t  unixOffsetMs = 0;       // unix_ms - millis(), set by the "time" command
bool     timeSet = false;
uint32_t seqNo = 0;
String   lastHash = "0000000000000000000000000000000000000000000000000000000000000000";
String   curVessel = "-", curBatch = "-", curPhoto = "-";   // curPhoto = SHA-256 of the photo, sent by the app
int      curDepthMm = 0;
uint32_t streamEveryMs = 0, lastStreamMs = 0;

// ----------------------------------------------------------------------------
// Output: one line to USB serial and (chunked) to BLE
// ----------------------------------------------------------------------------
void emit(const String& line) {
  Serial.println(line);
  if (bleConnected && bleTx) {
    String s = line + "\n";
    const int CH = 20;                       // safe for the default 23-byte MTU
    for (unsigned int i = 0; i < s.length(); i += CH) {
      String part = s.substring(i, min((unsigned int)s.length(), i + CH));
      bleTx->setValue((uint8_t*)part.c_str(), part.length());
      bleTx->notify();
      delay(8);
    }
  }
}
String jnum(double v, int dp) { return (isnan(v) || isinf(v)) ? String("null") : String(v, dp); }
String jstr(const String& s) {
  String o = "\"";
  for (unsigned int i = 0; i < s.length(); i++) {
    char c = s[i];
    if (c == '"' || c == '\\') { o += '\\'; o += c; }
    else if ((uint8_t)c < 0x20) o += ' ';
    else o += c;
  }
  return o + "\"";
}
void emitMsg(const char* type, const String& msg) {
  emit(String("{\"type\":\"") + type + "\",\"msg\":" + jstr(msg) + "}");
}

// ----------------------------------------------------------------------------
// SHA-256 and the hash-chained log
// ----------------------------------------------------------------------------
String sha256Hex(const String& s) {
  unsigned char out[32];
  mbedtls_sha256_context ctx;
  mbedtls_sha256_init(&ctx);
  mbedtls_sha256_starts(&ctx, 0);
  mbedtls_sha256_update(&ctx, (const unsigned char*)s.c_str(), s.length());
  mbedtls_sha256_finish(&ctx, out);
  mbedtls_sha256_free(&ctx);
  static const char* hx = "0123456789abcdef";
  String h; h.reserve(64);
  for (int i = 0; i < 32; i++) { h += hx[out[i] >> 4]; h += hx[out[i] & 15]; }
  return h;
}

// Each log line is  {"prev":"<64 hex>","hash":"<64 hex>","rec":{...}}
// with  hash = SHA256( prev + recJson )  where recJson is the exact text of "rec".
String extractField(const String& line, const char* key) {   // value of a "key":"value" pair
  String k = String("\"") + key + "\":\"";
  int i = line.indexOf(k);
  if (i < 0) return "";
  i += k.length();
  int j = line.indexOf('"', i);
  return (j < 0) ? "" : line.substring(i, j);
}
String extractRec(const String& line) {
  int i = line.indexOf("\"rec\":");
  if (i < 0) return "";
  return line.substring(i + 6, line.length() - 1);           // drop the final '}'
}
void logRestoreTail() {             // on boot: find the last hash and sequence number
  if (!fsOk || !LittleFS.exists(LOG_PATH)) return;
  File f = LittleFS.open(LOG_PATH, "r");
  if (!f) return;
  while (f.available()) {
    String line = f.readStringUntil('\n');
    line.trim();
    if (line.length() < 10) continue;
    String h = extractField(line, "hash");
    if (h.length() == 64) { lastHash = h; seqNo++; }
  }
  f.close();
}
bool logAppend(const String& recJson, String& hashOut) {
  hashOut = sha256Hex(lastHash + recJson);
  String line = String("{\"prev\":\"") + lastHash + "\",\"hash\":\"" + hashOut + "\",\"rec\":" + recJson + "}";
  if (fsOk) {
    File f = LittleFS.open(LOG_PATH, "a");
    if (!f) return false;
    f.println(line);
    f.close();
  }
  lastHash = hashOut;
  emit(line);
  return fsOk;
}
void logDump() {
  if (!fsOk || !LittleFS.exists(LOG_PATH)) {
    emitMsg("info", "log empty");
    emit("{\"type\":\"logend\",\"count\":0}");     // the app waits for this line
    return;
  }
  File f = LittleFS.open(LOG_PATH, "r");
  int n = 0;
  while (f && f.available()) {
    String line = f.readStringUntil('\n');
    line.trim();
    if (line.length() > 10) { emit(line); n++; }
  }
  if (f) f.close();
  emit(String("{\"type\":\"logend\",\"count\":") + n + "}");
}
void logVerify() {
  if (!fsOk || !LittleFS.exists(LOG_PATH)) { emitMsg("info", "log empty"); return; }
  File f = LittleFS.open(LOG_PATH, "r");
  String prev = "0000000000000000000000000000000000000000000000000000000000000000";
  int n = 0, bad = -1;
  while (f && f.available()) {
    String line = f.readStringUntil('\n');
    line.trim();
    if (line.length() < 10) continue;
    n++;
    String p = extractField(line, "prev"), h = extractField(line, "hash"), rec = extractRec(line);
    if (p != prev || sha256Hex(p + rec) != h) { bad = n; break; }
    prev = h;
  }
  if (f) f.close();
  emit(String("{\"type\":\"verify\",\"records\":") + n + ",\"ok\":" + (bad < 0 ? "true" : "false") +
       ",\"firstBad\":" + bad + "}");
}

// ----------------------------------------------------------------------------
// Temperature and pH
// ----------------------------------------------------------------------------
float readTempC() {
  if (!hasTemp) return NAN;
  dallas.requestTemperatures();
  float t = dallas.getTempCByIndex(0);
  return (t < -100.0f || t > 125.0f) ? NAN : t;
}
float readPhMv() {                       // mV at the pH module output (before the divider)
  if (!hasAds) return NAN;
  double sum = 0;
  const int N = 16;
  for (int i = 0; i < N; i++) { sum += ads.computeVolts(ads.readADC_SingleEnded(0)); delay(2); }
  return (float)(sum / N * 1000.0 * PH_DIVIDER);
}
float phFromMv(float mv, float tempC) {
  if (isnan(mv)) return NAN;
  float slope = (cal.phLowMv - cal.phMidMv) / (cal.phLowPh - cal.phMidPh);   // mV per pH at cal temp
  if (fabs(slope) < 1.0f) return NAN;
  float tScale = isnan(tempC) ? 1.0f : (tempC + 273.15f) / (cal.phCalTempC + 273.15f);   // Nernst slope scales with T(K)
  float ph = cal.phMidPh + (mv - cal.phMidMv) / (slope * tScale);
  // Two-segment calibration: above the mid point, use the mid->high slope if a high point exists.
  if (ph > cal.phMidPh && !isnan(phHighMv) && !isnan(phHighPh) && phHighPh > cal.phMidPh + 0.5f) {
    float slopeHi = (phHighMv - cal.phMidMv) / (phHighPh - cal.phMidPh);
    if (fabs(slopeHi) >= 1.0f) ph = cal.phMidPh + (mv - cal.phMidMv) / (slopeHi * tScale);
  }
  return ph;
}

// ----------------------------------------------------------------------------
// 4-pin pulse resistance measurement
//   DRV_A --R1-- N1 --pin D1 ~~food~~ pin D2-- N2 --R2-- DRV_B ; S1, S2 are the inner pins.
//   Phase P: A high, B low. Phase N: A low, B high. Equal durations -> no net DC.
//   The inner pins carry no current, so electrode polarisation does not affect r4.
//   NOTE: the current is taken as V(N)/R_SENSE, and V(N) also contains the drop across
//   the GPIO's own on-resistance (roughly 30-40 ohm), so the RAW r4 reads about 20 % low.
//   The "calr" command (Test 2 in the guide) measures and removes this. Do it before use.
// ----------------------------------------------------------------------------

void driveRest() { digitalWrite(PIN_DRV_A, LOW); digitalWrite(PIN_DRV_B, LOW); }

PulseResult readPulse() {
  PulseResult pr; pr.r4 = NAN; pr.r2 = NAN; pr.iMa = 0; pr.rangeOk = true; pr.contact = false;
  if (cal.zMode != 0) return pr;                 // electrodes are wired to the AD5933 instead
  double sP[4] = {0, 0, 0, 0}, sN[4] = {0, 0, 0, 0};       // sums of N1, S1, S2, N2 (mV)
  const int pins[4] = {PIN_ADC_N1, PIN_ADC_S1, PIN_ADC_S2, PIN_ADC_N2};
  for (int c = 0; c < PULSE_CYCLES; c++) {
    bool fwd = (c & 1) == 0;                     // alternate the read order to cancel drift
    digitalWrite(PIN_DRV_B, LOW); digitalWrite(PIN_DRV_A, HIGH);
    delayMicroseconds(PULSE_SETTLE_US);
    for (int k = 0; k < 4; k++) { int i = fwd ? k : 3 - k; sP[i] += analogReadMilliVolts(pins[i]); }
    digitalWrite(PIN_DRV_A, LOW); digitalWrite(PIN_DRV_B, HIGH);
    delayMicroseconds(PULSE_SETTLE_US);
    for (int k = 0; k < 4; k++) { int i = fwd ? k : 3 - k; sN[i] += analogReadMilliVolts(pins[i]); }
    driveRest();
    delayMicroseconds(100);
  }
  for (int i = 0; i < 4; i++) { sP[i] /= PULSE_CYCLES; sN[i] /= PULSE_CYCLES; }
  // range check on the readings we rely on
  double used[6] = {sP[1], sP[2], sP[3], sN[0], sN[1], sN[2]};
  for (int i = 0; i < 6; i++) if (used[i] < ADC_MIN_MV || used[i] > ADC_MAX_MV) pr.rangeOk = false;

  double iP = sP[3] / R_SENSE_OHM;               // mA (mV / ohm), current leaves through R2
  double iN = sN[0] / R_SENSE_OHM;               // mA, current leaves through R1
  double iAvg = (iP + iN) / 2.0;
  pr.iMa = (float)iAvg;
  pr.contact = iAvg > 0.05;                      // below 50 uA = open circuit / not in food
  if (!pr.contact) return pr;
  double v4 = ((sP[1] - sP[2]) - (sN[1] - sN[2])) / 2.0;    // mV across the inner pins
  double v2 = ((sP[0] - sP[3]) - (sN[0] - sN[3])) / 2.0;    // mV across the outer pins
  pr.r4 = (float)(v4 / iAvg * cal.rGain);
  pr.r2 = (float)(v2 / iAvg);
  return pr;
}

// ----------------------------------------------------------------------------
// AD5933 (optional). VOUT -- Cblock -- Rseries -- pin D1 ; pin D2 -- VIN ; RFB fitted.
// ----------------------------------------------------------------------------
bool adWrite(uint8_t reg, uint8_t val) {
  Wire.beginTransmission(AD5933_ADDR); Wire.write(reg); Wire.write(val);
  return Wire.endTransmission() == 0;
}
bool adRead(uint8_t reg, uint8_t& val) {
  Wire.beginTransmission(AD5933_ADDR); Wire.write(0xB0); Wire.write(reg);     // address-pointer command
  if (Wire.endTransmission() != 0) return false;
  if (Wire.requestFrom((int)AD5933_ADDR, 1) != 1) return false;
  val = Wire.read();
  return true;
}
// control register high byte: function[7:4], output range[2:1], PGA[0] (1 = x1)
const uint8_t AD_RANGE1_PGA1 = 0x01;             // range 1 (about 2 V p-p), PGA x1
bool adControl(uint8_t func) { return adWrite(0x80, (uint8_t)((func << 4) | AD_RANGE1_PGA1)); }

bool adMeasure(double freqHz, Cx& x) {
  uint32_t code = (uint32_t)((freqHz / (AD5933_MCLK / 4.0)) * 134217728.0);     // 2^27
  if (!adControl(0x0B)) return false;                                   // standby
  adWrite(0x81, 0x10); adWrite(0x81, 0x00);                             // reset, internal clock
  adWrite(0x82, (code >> 16) & 0xFF); adWrite(0x83, (code >> 8) & 0xFF); adWrite(0x84, code & 0xFF);
  adWrite(0x85, 0); adWrite(0x86, 0); adWrite(0x87, 1);                 // increment (unused)
  adWrite(0x88, 0); adWrite(0x89, 1);                                   // 1 increment
  adWrite(0x8A, 0); adWrite(0x8B, 40);                                  // settling cycles
  adControl(0x01);                                                      // initialise with start frequency
  delay(20);
  adControl(0x02);                                                      // start sweep (first point)
  uint32_t t0 = millis();
  uint8_t st = 0;
  while (millis() - t0 < 500) { if (adRead(0x8F, st) && (st & 0x02)) break; delay(2); }
  if (!(st & 0x02)) { adControl(0x0A); return false; }
  uint8_t rh, rl, ih, il;
  if (!adRead(0x94, rh) || !adRead(0x95, rl) || !adRead(0x96, ih) || !adRead(0x97, il)) return false;
  x = cx((double)(int16_t)((rh << 8) | rl), (double)(int16_t)((ih << 8) | il));
  adControl(0x0A);                                                      // power down
  return true;
}
// Two known resistors Ra, Rb give  X = K / (Zsys + Z)  ->  solve K and Zsys, then Z = K/X - Zsys.
bool adImpedance(int fi, Cx& z) {
  Cx x;
  if (!adMeasure(FREQS[fi], x)) return false;
  if (cal.zCalValid != 3) { z = cx(NAN, NAN); return true; }
  Cx xa = cx(cal.xLoRe[fi], cal.xLoIm[fi]), xb = cx(cal.xHiRe[fi], cal.xHiIm[fi]);
  Cx one = cx(1, 0);
  Cx K = cxDiv(cx(cal.zCalLoOhm - cal.zCalHiOhm, 0), cxSub(cxDiv(one, xa), cxDiv(one, xb)));
  Cx zsys = cxSub(cxDiv(K, xa), cx(cal.zCalLoOhm, 0));
  z = cxSub(cxDiv(K, x), zsys);
  return true;
}
bool adCalPoint(bool high, float ohms) {
  for (int i = 0; i < N_FREQ; i++) {
    Cx x;
    if (!adMeasure(FREQS[i], x)) return false;
    if (high) { cal.xHiRe[i] = x.re; cal.xHiIm[i] = x.im; }
    else      { cal.xLoRe[i] = x.re; cal.xLoIm[i] = x.im; }
  }
  if (high) { cal.zCalHiOhm = ohms; cal.zCalValid |= 2; }
  else      { cal.zCalLoOhm = ohms; cal.zCalValid |= 1; }
  calSave();
  return true;
}

// ----------------------------------------------------------------------------
// One full reading -> JSON body (without braces), shared by "read" and "capture"
// ----------------------------------------------------------------------------
String readingBody() {
  float tC = readTempC();
  float mv = readPhMv();
  float ph = phFromMv(mv, tC);
  PulseResult pr = readPulse();
  double sigma = NAN, sigma25 = NAN;                 // S/m
  if (!isnan(pr.r4) && pr.r4 > 0) {
    sigma = cal.kCell / pr.r4;
    sigma25 = isnan(tC) ? NAN : sigma / (1.0 + TEMP_COEFF * (tC - 25.0));
  }
  String flags = "";
  if (!hasTemp || isnan(tC)) flags += "notemp ";
  if (!hasAds) flags += "noph ";
  if (!isnan(tC) && tC > 60.0f) flags += "ph_over_60C ";
  if (cal.zMode == 0) {
    if (!pr.contact) flags += "nocontact ";
    else if (!pr.rangeOk) flags += "adc_range ";
  }
  flags.trim();

  String b;
  b.reserve(600);
  int64_t nowMs = (int64_t)millis() + unixOffsetMs;
  b += "\"seq\":" + String(seqNo);
  b += ",\"ms\":" + String(millis());
  b += ",\"unix\":" + (timeSet ? String((uint32_t)(nowMs / 1000)) : String("null"));
  b += ",\"tempC\":" + jnum(tC, 2);
  b += ",\"ph\":" + jnum(ph, 2) + ",\"phmV\":" + jnum(mv, 1);
  b += ",\"r4\":" + jnum(pr.r4, 2) + ",\"r2\":" + jnum(pr.r2, 2) + ",\"i_mA\":" + jnum(pr.iMa, 3);
  b += ",\"mScm\":" + jnum(sigma * 10.0, 3) + ",\"mScm25\":" + jnum(sigma25 * 10.0, 3);
  b += ",\"z\":[";
  if (hasAd5933 && cal.zMode == 1) {
    for (int i = 0; i < N_FREQ; i++) {
      Cx z;
      bool ok = adImpedance(i, z);
      if (i) b += ",";
      b += "{\"f\":" + String((uint32_t)FREQS[i]) + ",\"re\":" + (ok ? jnum(z.re, 2) : String("null")) +
           ",\"im\":" + (ok ? jnum(z.im, 2) : String("null")) + "}";
    }
  }
  b += "]";
  b += ",\"flags\":" + jstr(flags);
  return b;
}
void doRead() { emit(String("{\"type\":\"reading\",") + readingBody() + "}"); }
void doCapture() {
  String rec = String("{\"type\":\"capture\",\"fw\":\"") + FW_VERSION + "\",\"vessel\":" + jstr(curVessel) +
               ",\"batch\":" + jstr(curBatch) + ",\"depth_mm\":" + String(curDepthMm) +
               ",\"photo_sha256\":" + jstr(curPhoto) + "," + readingBody() + "}";
  curPhoto = "-";                                  // a photo hash is used for one capture only
  String h;
  bool stored = logAppend(rec, h);
  seqNo++;
  if (!stored) emitMsg("warn", "capture not stored on device (filesystem unavailable)");
  for (int i = 0; i < 2; i++) { digitalWrite(PIN_LED, HIGH); delay(80); digitalWrite(PIN_LED, LOW); delay(80); }
}

// ----------------------------------------------------------------------------
// Commands
// ----------------------------------------------------------------------------
void doInfo() {
  String s = String("{\"type\":\"info\",\"fw\":\"") + FW_VERSION + "\"";
  s += ",\"ads1115\":" + String(hasAds ? "true" : "false");
  s += ",\"ad5933\":" + String(hasAd5933 ? "true" : "false");
  s += ",\"ds18b20\":" + String(hasTemp ? "true" : "false");
  s += ",\"fs\":" + String(fsOk ? "true" : "false");
  s += ",\"zmode\":" + String(cal.zMode);
  s += ",\"kCell\":" + jnum(cal.kCell, 3) + ",\"rGain\":" + jnum(cal.rGain, 4);
  s += ",\"phMid\":[" + jnum(cal.phMidPh, 2) + "," + jnum(cal.phMidMv, 1) + "]";
  s += ",\"phLow\":[" + jnum(cal.phLowPh, 2) + "," + jnum(cal.phLowMv, 1) + "]";
  s += ",\"phHigh\":" + (isnan(phHighMv) ? String("null") : "[" + jnum(phHighPh, 2) + "," + jnum(phHighMv, 1) + "]");
  s += ",\"phCalTempC\":" + jnum(cal.phCalTempC, 1);
  s += ",\"zCalValid\":" + String(cal.zCalValid);
  s += ",\"records\":" + String(seqNo) + ",\"lastHash\":\"" + lastHash + "\"";
  s += ",\"vessel\":" + jstr(curVessel) + ",\"batch\":" + jstr(curBatch) + ",\"depth_mm\":" + String(curDepthMm) + "}";
  emit(s);
}
void doHelp() {
  emitMsg("help", "read | capture | info | stream <sec, 0=off> | time <unix_seconds> | "
          "set vessel <id> | set batch <id> | set depth <mm> | set photo <sha256 hex> | "
          "calph mid <pH> | calph low <pH> | calph high <pH> | calr <true_ohms> | calk <mS/cm at 25C> | "
          "zmode <0|1> | calz lo <ohms> | calz hi <ohms> | "
          "log dump | log verify | log clear YES | cal reset YES");
}
void handleCommand(String line) {
  line.trim();
  if (line.length() == 0) return;
  String lc = line; lc.toLowerCase();
  int sp1 = line.indexOf(' ');
  String cmd = (sp1 < 0) ? lc : lc.substring(0, sp1);
  String rest = (sp1 < 0) ? String("") : line.substring(sp1 + 1);
  rest.trim();
  int sp2 = rest.indexOf(' ');
  String a1 = (sp2 < 0) ? rest : rest.substring(0, sp2);
  String a2 = (sp2 < 0) ? String("") : rest.substring(sp2 + 1);
  a1.trim(); a2.trim();
  String a1l = a1; a1l.toLowerCase();

  if (cmd == "read") doRead();
  else if (cmd == "capture") doCapture();
  else if (cmd == "info") doInfo();
  else if (cmd == "help") doHelp();
  else if (cmd == "stream") { streamEveryMs = (uint32_t)(rest.toFloat() * 1000.0f); emitMsg("ok", "stream " + rest); }
  else if (cmd == "time") {
    double u = strtod(rest.c_str(), nullptr);
    if (u > 1.6e9) { unixOffsetMs = (int64_t)(u * 1000.0) - (int64_t)millis(); timeSet = true; emitMsg("ok", "time set"); }
    else emitMsg("error", "time needs unix seconds");
  }
  else if (cmd == "set") {
    if (a1l == "vessel" && a2.length()) { curVessel = a2; emitMsg("ok", "vessel " + a2); }
    else if (a1l == "batch" && a2.length()) { curBatch = a2; emitMsg("ok", "batch " + a2); }
    else if (a1l == "depth") { curDepthMm = a2.toInt(); emitMsg("ok", "depth " + String(curDepthMm)); }
    else if (a1l == "photo" && a2.length() == 64) { curPhoto = a2; emitMsg("ok", "photo hash set"); }
    else emitMsg("error", "set vessel|batch|depth <value> | set photo <64 hex>");
  }
  else if (cmd == "calph") {
    float phv = a2.toFloat();
    float mv = readPhMv(), tC = readTempC();
    if (isnan(mv) || phv <= 0) { emitMsg("error", "calph mid|low|high <pH>, needs ADS1115 + pH module"); return; }
    if (a1l == "high") {             // optional 3rd point above the mid point (e.g. 9.18); do mid first
      if (phv <= cal.phMidPh + 0.5f) { emitMsg("error", "calph high needs a pH above the mid point"); return; }
      phHighMv = mv; phHighPh = phv;
      prefs.putFloat("phHiMv", phHighMv); prefs.putFloat("phHiPh", phHighPh);
      float slopeHi = (phHighMv - cal.phMidMv) / (phHighPh - cal.phMidPh);
      emit(String("{\"type\":\"calph\",\"point\":\"high\",\"ph\":") + jnum(phv, 2) + ",\"mV\":" + jnum(mv, 1) +
           ",\"slope_high_mV_per_pH\":" + jnum(slopeHi, 1) + "}");
      return;
    }
    if (a1l == "mid") { cal.phMidMv = mv; cal.phMidPh = phv; if (!isnan(tC)) cal.phCalTempC = tC; }
    else if (a1l == "low") { cal.phLowMv = mv; cal.phLowPh = phv; }
    else { emitMsg("error", "calph mid|low|high <pH>"); return; }
    calSave();
    float slope = (cal.phLowMv - cal.phMidMv) / (cal.phLowPh - cal.phMidPh);
    emit(String("{\"type\":\"calph\",\"point\":") + jstr(a1l) + ",\"ph\":" + jnum(phv, 2) + ",\"mV\":" + jnum(mv, 1) +
         ",\"slope_mV_per_pH\":" + jnum(slope, 1) + "}");
  }
  else if (cmd == "calr") {           // probe pins on a known resistor network: trim the 4-wire gain
    float trueOhm = rest.toFloat();
    cal.rGain = 1.0f;
    PulseResult pr = readPulse();
    if (trueOhm <= 0 || isnan(pr.r4) || pr.r4 <= 0) { emitMsg("error", "calr <true_ohms> with the dummy cell connected"); return; }
    cal.rGain = trueOhm / pr.r4; calSave();
    emit(String("{\"type\":\"calr\",\"raw\":") + jnum(pr.r4, 2) + ",\"rGain\":" + jnum(cal.rGain, 4) + "}");
  }
  else if (cmd == "calk") {           // probe in a salt standard of known conductivity (value at 25 C)
    float ms25 = rest.toFloat();
    PulseResult pr = readPulse();
    float tC = readTempC();
    if (ms25 <= 0 || isnan(pr.r4) || pr.r4 <= 0 || isnan(tC)) { emitMsg("error", "calk <mS/cm@25C>, needs contact + temperature"); return; }
    float sigmaT = (ms25 / 10.0f) * (1.0f + TEMP_COEFF * (tC - 25.0f));      // S/m at the actual temperature
    cal.kCell = sigmaT * pr.r4; calSave();
    emit(String("{\"type\":\"calk\",\"r4\":") + jnum(pr.r4, 2) + ",\"tempC\":" + jnum(tC, 2) + ",\"kCell\":" + jnum(cal.kCell, 3) + "}");
  }
  else if (cmd == "zmode") { cal.zMode = (rest.toInt() == 1) ? 1 : 0; calSave(); driveRest(); emitMsg("ok", "zmode " + String(cal.zMode)); }
  else if (cmd == "calz") {
    float ohms = a2.toFloat();
    if (!hasAd5933 || ohms <= 0 || (a1l != "lo" && a1l != "hi")) { emitMsg("error", "calz lo|hi <ohms>, needs AD5933"); return; }
    bool ok = adCalPoint(a1l == "hi", ohms);
    emitMsg(ok ? "ok" : "error", String("calz ") + a1l + " " + String(ohms, 1) + (ok ? "" : " failed"));
  }
  else if (cmd == "log") {
    if (a1l == "dump") logDump();
    else if (a1l == "verify") logVerify();
    else if (a1l == "clear" && a2 == "YES") {
      if (fsOk) LittleFS.remove(LOG_PATH);
      seqNo = 0; lastHash = "0000000000000000000000000000000000000000000000000000000000000000";
      emitMsg("ok", "log cleared");
    } else emitMsg("error", "log dump | log verify | log clear YES");
  }
  else if (cmd == "cal" && a1l == "reset" && a2 == "YES") {
    calDefaults(); calSave();
    phHighMv = NAN; phHighPh = NAN; prefs.remove("phHiMv"); prefs.remove("phHiPh");
    emitMsg("ok", "calibration reset");
  }
  else emitMsg("error", "unknown command, send help");
}

// ----------------------------------------------------------------------------
// BLE (Nordic UART Service)
// ----------------------------------------------------------------------------
class ServerCb : public BLEServerCallbacks {
  void onConnect(BLEServer* s) override { bleConnected = true; }
  void onDisconnect(BLEServer* s) override { bleConnected = false; s->startAdvertising(); }
};
class RxCb : public BLECharacteristicCallbacks {
  void onWrite(BLECharacteristic* c) override {
    String v = String(c->getValue().c_str());       // works on core 2.x (std::string) and 3.x (String)
    if (rxMutex && xSemaphoreTake(rxMutex, pdMS_TO_TICKS(50)) == pdTRUE) {
      bleRxBuf += v;
      xSemaphoreGive(rxMutex);
    }
  }
};
void bleBegin() {
  BLEDevice::init("AAHAR-V2");
  BLEServer* server = BLEDevice::createServer();
  server->setCallbacks(new ServerCb());
  BLEService* svc = server->createService(NUS_SERVICE);
  bleTx = svc->createCharacteristic(NUS_TX, BLECharacteristic::PROPERTY_NOTIFY);
  bleTx->addDescriptor(new BLE2902());
  BLECharacteristic* rx = svc->createCharacteristic(NUS_RX, BLECharacteristic::PROPERTY_WRITE | BLECharacteristic::PROPERTY_WRITE_NR);
  rx->setCallbacks(new RxCb());
  svc->start();
  BLEAdvertising* adv = BLEDevice::getAdvertising();
  adv->addServiceUUID(NUS_SERVICE);
  adv->setScanResponse(true);
  BLEDevice::startAdvertising();
}

// ----------------------------------------------------------------------------
// setup / loop
// ----------------------------------------------------------------------------
bool i2cPresent(uint8_t addr) { Wire.beginTransmission(addr); return Wire.endTransmission() == 0; }

void setup() {
  Serial.begin(115200);
  delay(300);
  pinMode(PIN_LED, OUTPUT); digitalWrite(PIN_LED, LOW);
  pinMode(PIN_BUTTON, INPUT_PULLUP);
  pinMode(PIN_DRV_A, OUTPUT); pinMode(PIN_DRV_B, OUTPUT); driveRest();
  const int adcPins[4] = {PIN_ADC_N1, PIN_ADC_S1, PIN_ADC_S2, PIN_ADC_N2};
  for (int i = 0; i < 4; i++) analogSetPinAttenuation(adcPins[i], ADC_11db);

  calLoad();
  fsOk = LittleFS.begin(true);
  logRestoreTail();

  Wire.begin(PIN_SDA, PIN_SCL);
  Wire.setClock(100000);
  hasAds = i2cPresent(0x48) && ads.begin(0x48);
  if (hasAds) ads.setGain(GAIN_ONE);                 // +/-4.096 V range
  hasAd5933 = i2cPresent(AD5933_ADDR);
  if (hasAd5933) adControl(0x0A);                    // power down until needed

  dallas.begin();
  hasTemp = dallas.getDeviceCount() > 0;
  if (hasTemp) dallas.setResolution(12);

  rxMutex = xSemaphoreCreateMutex();
  bleBegin();
  doInfo();
}

void pumpLines(String& buf) {
  int nl;
  while ((nl = buf.indexOf('\n')) >= 0) {
    String line = buf.substring(0, nl);
    buf = buf.substring(nl + 1);
    line.replace("\r", "");
    handleCommand(line);
  }
}

void loop() {
  while (Serial.available()) serialRxBuf += (char)Serial.read();
  pumpLines(serialRxBuf);

  String got;
  if (xSemaphoreTake(rxMutex, pdMS_TO_TICKS(50)) == pdTRUE) {
    got = bleRxBuf; bleRxBuf = "";
    xSemaphoreGive(rxMutex);
  }
  static String blePending;
  blePending += got;
  pumpLines(blePending);

  static bool lastBtn = HIGH;
  static uint32_t lastBtnMs = 0;
  bool btn = digitalRead(PIN_BUTTON);
  if (btn == LOW && lastBtn == HIGH && millis() - lastBtnMs > 400) { lastBtnMs = millis(); doCapture(); }
  lastBtn = btn;

  if (streamEveryMs && millis() - lastStreamMs >= streamEveryMs) { lastStreamMs = millis(); doRead(); }
  delay(5);
}
