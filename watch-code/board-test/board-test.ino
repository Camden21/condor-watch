// board-test.ino - checks a new XIAO nRF52840 Sense, then each part as you wire it up.
// Open the Serial Monitor at 115200. It reports every 3 seconds. Type b to test the buzzer.
// The wiring is the same as in condor.ino.
#include <Adafruit_TinyUSB.h>
#include <PDM.h>
#include <Wire.h>
#include <initializer_list>

const int CROWN = D1, PUSHER = D2, BUZZER = D3;
const uint8_t MOTION = 0x6A, SCREEN = 0x3C;

volatile int loudest = 0;
volatile uint32_t samples = 0;
bool micStarted = false, screenOn = false;
uint32_t gpsLetters = 0, gpsLines = 0;
int gpsSatellites = 0;
bool gpsFix = false;

void onSound() {
  static int16_t sound[256];
  int bytes = PDM.available();
  if (bytes > int(sizeof sound)) bytes = sizeof sound;
  PDM.read(sound, bytes);
  for (int i = 0; i < bytes / 2; i++) if (abs(sound[i]) > loudest) loudest = abs(sound[i]);
  samples += bytes / 2;
}

bool motionRead(uint8_t where, uint8_t *out, int count) {
  Wire1.beginTransmission(MOTION);
  Wire1.write(where);
  if (Wire1.endTransmission(false) || Wire1.requestFrom(MOTION, count) != count) return false;
  for (int i = 0; i < count; i++) out[i] = Wire1.read();
  return true;
}

void screenCommand(const uint8_t *bytes, int count) {
  Wire.beginTransmission(SCREEN);
  Wire.write(uint8_t(0));
  Wire.write(bytes, count);
  Wire.endTransmission();
}

void result(const char *what, bool good, const char *more) {
  Serial.printf("  %-14s %s  %s\n", what, good ? "OK     " : "PROBLEM", more);
}

void readGps() {
  static char line[100];
  static int length = 0;
  while (Serial1.available()) {
    char c = Serial1.read();
    gpsLetters++;
    if (c != '\n') { if (length < 99) line[length++] = c; continue; }
    line[length] = 0;
    length = 0;
    if (line[0] != '$') continue;
    gpsLines++;
    if (strncmp(line + 3, "GGA", 3)) continue;
    const char *p = line;  // after the 6th comma: 0 means no position yet. After the 7th: satellites
    for (int comma = 0; comma < 6 && p; comma++) { p = strchr(p, ','); if (p) p++; }
    if (!p) continue;
    gpsFix = *p > '0';
    p = strchr(p, ',');
    if (p) gpsSatellites = atoi(p + 1);
  }
}

void setup() {
  pinMode(VBAT_ENABLE, OUTPUT);
  digitalWrite(VBAT_ENABLE, LOW);  // Seeed: high can harm the battery pin while charging
  for (int led : {LED_RED, LED_GREEN, LED_BLUE}) { pinMode(led, OUTPUT); digitalWrite(led, HIGH); }  // high is off
  pinMode(CROWN, INPUT_PULLUP);
  pinMode(PUSHER, INPUT_PULLUP);
  pinMode(BUZZER, OUTPUT);
  digitalWrite(BUZZER, LOW);
  pinMode(PIN_LSM6DS3TR_C_POWER, OUTPUT);
  digitalWrite(PIN_LSM6DS3TR_C_POWER, HIGH);  // the motion sensor is off until this
  Serial.begin(115200);
  Serial1.begin(9600);
  Wire.begin();
  Wire1.begin();
  delay(50);
  Wire1.beginTransmission(MOTION);
  Wire1.write(uint8_t(0x10));
  Wire1.write(uint8_t(0x40));  // 104 readings a second
  Wire1.endTransmission();
  PDM.onReceive(onSound);
  micStarted = PDM.begin(1, 16000);
}

void loop() {
  static uint32_t reportedAt = 0, buzzUntil = 0;
  static bool wasCrown = false, wasPusher = false;
  uint32_t now = millis();
  readGps();

  int color = now / 1000 % 3;  // red, green, blue, over and over
  digitalWrite(LED_RED, color != 0);
  digitalWrite(LED_GREEN, color != 1);
  digitalWrite(LED_BLUE, color != 2);

  bool crown = digitalRead(CROWN) == LOW, pusher = digitalRead(PUSHER) == LOW;
  if (crown && !wasCrown) Serial.println("  Crown button pressed");
  if (pusher && !wasPusher) Serial.println("  Pusher button pressed");
  wasCrown = crown;
  wasPusher = pusher;
  if (Serial.available() && Serial.read() == 'b') { digitalWrite(BUZZER, HIGH); buzzUntil = now + 500; }
  if (buzzUntil && int32_t(now - buzzUntil) >= 0) { digitalWrite(BUZZER, LOW); buzzUntil = 0; }
  delay(5);
  if (now - reportedAt < 3000) return;
  reportedAt = now;

  char more[80];
  Serial.printf("\nBoard check, %lu seconds on\n The board by itself:\n", (unsigned long)(now / 1000));
  result("USB", true, "you can read this");

  int volts = int(analogReadVDD() * 3600L / 1024);  // thousandths of a volt
  sprintf(more, "%d.%02d volts, should be 3.1 to 3.5", volts / 1000, volts % 1000 / 10);
  result("3.3V power", volts > 3100 && volts < 3500, more);

  int heat = int(readCPUTemperature());
  sprintf(more, "%d C (%d F) inside the chip", heat, heat * 9 / 5 + 32);
  result("Heat", heat < 60, more);

  uint8_t id = 0, raw[6];
  bool answers = motionRead(0x0F, &id, 1) && id == 0x6A && motionRead(0x28, raw, 6);
  float pull = 0;
  if (answers) for (int i = 0; i < 3; i++) { float g = int16_t(raw[i * 2] | raw[i * 2 + 1] << 8) * 0.000061f; pull += g * g; }
  int hundredths = int(sqrtf(pull) * 100);
  sprintf(more, answers ? "feels %d.%02d g, should be near 1 when still" : "no answer", hundredths / 100, hundredths % 100);
  result("Motion sensor", answers && hundredths > 80 && hundredths < 120, more);

  sprintf(more, "loudest %d. Clap, and it should jump", loudest);
  result("Microphone", micStarted && samples > 1000 && loudest > 0, more);
  loudest = 0;
  samples = 0;

  Serial.println(" Parts you wire up (a PROBLEM is normal until then):");
  Wire.beginTransmission(SCREEN);
  bool found = Wire.endTransmission() == 0;
  if (found && !screenOn) {  // light every dot
    const uint8_t start[] = {0xAE, 0xA8, 47, 0x8D, 0x14, 0xDA, 0x12, 0xA5, 0xAF};
    screenCommand(start, sizeof start);
  }
  screenOn = found;
  result("Screen", found, found ? "it should be fully lit" : "not found: check SDA, SCL, red and black");

  sprintf(more, gpsLines ? "%d satellites, %s" : gpsLetters ? "sends garbled text" : "nothing heard: check the D7 wire and power",
    gpsSatellites, gpsFix ? "position found" : "no position yet (try outdoors)");
  result("GPS", gpsLines > 0, more);
  gpsLetters = gpsLines = 0;
  Serial.println(" Press each button to test it. Type b for the buzzer.");
}
