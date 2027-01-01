// condor.ino - the desk build: Seeed XIAO nRF52840 Sense, L76K GPS, 0.66 inch
// 64 x 48 OLED, two buttons and a buzzer. The golf rules are in core.cpp.
//
//   Screen   SDA D4, SCL D5, 3V3, GND
//   GPS      its TX to D7, its RX to D6, 3V3, GND
//   Top pusher      a button between D1 and GND: mark a shot
//   Bottom pusher   a button between D2 and GND: the next page
//   Pocket version  the GPS plugs straight onto the XIAO, which puts its RESET on D2 and its WAKEUP on D0.
//                   So there the bottom pusher goes to D8 instead. This program works with either
//   Buzzer   D3, through the resistors and transistor
//   Steps    counted by the motion sensor already on the board
//   Battery  read by the board itself, from the pads underneath
//
// In the Serial Monitor (115200): r lists the saved rounds
// (the website's Round Replay asks for them the same way), g shows the raw GPS text,
// s shows how strongly each satellite is heard (antenna-test/ uses it), g and s again to stop,
// h tells which parts answer.
#include <Adafruit_LittleFS.h>
#include <InternalFileSystem.h>
#include <Wire.h>
#include <initializer_list>
#include "core.h"
#include "courses_data.h"
#include "heights_data.h"
#include "screen.h"

using namespace Adafruit_LittleFS_Namespace;

const int TOP = D1, BOTTOM = D2, BOTTOM_POCKET = D8, BUZZER = D3, GPS_WAKE = D0;
const int CHARGING = 23;  // the charger chip holds this low while it charges
const uint32_t HOLD_MS = 1000, DEBOUNCE_MS = 25, KEEP_AFTER_MS = 2000, BATTERY_MS = 10000;
const int SAVED_ROUNDS = 8;
const char *NOW_FILE = "/now", *CAR_FILE = "/car";

// ------------------------------------------------------------- the screen

const uint8_t OLED = 0x3C;
bool lit = false;

// Both wires of a bus must rest high. If one is held low, the Wire library waits forever.
bool busFree(int sda, int scl) { return digitalRead(sda) == HIGH && digitalRead(scl) == HIGH; }

void oledCommand(std::initializer_list<uint8_t> bytes) {
  if (!busFree(SDA, SCL)) return;
  Wire.beginTransmission(OLED);
  Wire.write(uint8_t(0));
  for (uint8_t b : bytes) Wire.write(b);
  Wire.endTransmission();
}

void oledStart() {
  oledCommand({0xAE, 0xD5, 0x80, 0xA8, 47, 0xD3, 0, 0x40, 0x8D, 0x14, 0x20, 0x00, 0xA1, 0xC8,
    0xDA, 0x12, 0x81, 0xCF, 0xD9, 0xF1, 0xDB, 0x40, 0xA4, 0xA6});
}

// The picture is 36 rows tall and the glass has 48, so it sits 6 rows down.
void oledShow(const Screen &screen) {
  if (!busFree(SDA, SCL)) return;
  oledCommand({0x21, 32, 95, 0x22, 0, 5});  // this glass starts at column 32
  for (int part = 0; part < 6 * SCREEN_W; part += 16) {
    Wire.beginTransmission(OLED);
    Wire.write(uint8_t(0x40));
    for (int i = part; i < part + 16; i++) {
      uint8_t bits = 0;
      for (int k = 0; k < 8; k++) {
        int y = i / SCREEN_W * 8 + k - 6;
        if (y >= 0 && y < SCREEN_H && screen.pixels[y][i % SCREEN_W]) bits |= 1 << k;
      }
      Wire.write(bits);
    }
    Wire.endTransmission();
  }
}

// ------------------------------------------------- buzzer and saved rounds

uint32_t buzzUntil = 0;

void roundName(int i, char *out) { sprintf(out, "/r%d", i); }
size_t roundSize(const Round &r) { return sizeof(Round) - sizeof(Shot) * (MAX_SHOTS - r.count); }

void writeRound(const char *name, const Round &r) {
  InternalFS.remove(name);
  File f(InternalFS);
  if (!f.open(name, FILE_O_WRITE)) { Serial.println("Could not save the round"); return; }
  f.write(reinterpret_cast<const uint8_t *>(&r), roundSize(r));
  f.close();
}

bool readRound(const char *name, Round *r) {
  File f(InternalFS);
  if (!f.open(name, FILE_O_READ)) return false;
  memset(r, 0, sizeof *r);
  int size = f.read(reinterpret_cast<uint8_t *>(r), sizeof *r);
  f.close();
  return size >= int(sizeof(Round) - sizeof(Shot) * MAX_SHOTS) && r->count <= MAX_SHOTS && size == int(roundSize(*r));
}

class DeskBoard : public Board {
 public:
  void buzz(int ms) override { digitalWrite(BUZZER, HIGH); buzzUntil = millis() + ms; }
  // Saving stops the chip for a moment, and a quick press would be missed. So it waits for quiet.
  void keepRound(const Round &r) override { waiting = r; mustKeep = true; keepAt = millis() + KEEP_AFTER_MS; }
  void keepWhenQuiet(uint32_t now) {
    if (!mustKeep || int32_t(now - keepAt) < 0) return;
    mustKeep = false;
    writeRound(NOW_FILE, waiting);
  }
  void finishRound(const Round &r) override {  // newest is r0, and the oldest drops off
    mustKeep = false;
    char from[8], to[8];
    roundName(SAVED_ROUNDS - 1, to);
    InternalFS.remove(to);
    for (int i = SAVED_ROUNDS - 2; i >= 0; i--) {
      roundName(i, from);
      roundName(i + 1, to);
      if (InternalFS.exists(from)) InternalFS.rename(from, to);
    }
    writeRound("/r0", r);
    InternalFS.remove(NOW_FILE);
  }
  void keepCar(Point car) override {
    InternalFS.remove(CAR_FILE);
    File f(InternalFS);
    if (!f.open(CAR_FILE, FILE_O_WRITE)) return;
    f.write(reinterpret_cast<const uint8_t *>(&car), sizeof car);
    f.close();
  }

 private:
  Round waiting;
  bool mustKeep = false;
  uint32_t keepAt = 0;
} board;

// The website reads this, so keep the last line: it means nothing was cut off.
void listRounds() {
  static Round r;
  char name[8];
  int found = 0;
  for (int i = 0; i < SAVED_ROUNDS; i++) {
    roundName(i, name);
    if (!readRound(name, &r)) continue;
    found++;
    writeOut(r, [](const char *text) { Serial.println(text); });
  }
  Serial.print("END ");
  Serial.println(found);
}

// ------------------------------------------------ the built-in step counter

const uint8_t MOTION = 0x6A;  // LSM6DS3TR-C
volatile bool motionWorks = false;
volatile int stepsCounted = -1;  // -1: nothing new

void motionWrite(uint8_t where, uint8_t value) {
  Wire1.beginTransmission(MOTION);
  Wire1.write(where);
  Wire1.write(value);
  Wire1.endTransmission();
}

bool motionRead(uint8_t where, uint8_t *out, int count) {
  Wire1.beginTransmission(MOTION);
  Wire1.write(where);
  if (Wire1.endTransmission(false) || Wire1.requestFrom(MOTION, count) != count) return false;
  for (int i = 0; i < count; i++) out[i] = Wire1.read();
  return true;
}

// Runs beside the main loop, at a lower priority. The first real board stopped while its sensors
// started, so a sensor that gets stuck here can't stop the screen and buttons.
void sensorTask(void *) {
  delay(500);
  pinMode(PIN_LSM6DS3TR_C_POWER, OUTPUT_H0H1);  // strong drive: this pin powers the sensor
  digitalWrite(PIN_LSM6DS3TR_C_POWER, HIGH);
  delay(100);
  pinMode(PIN_WIRE1_SDA, INPUT_PULLUP);
  pinMode(PIN_WIRE1_SCL, INPUT_PULLUP);
  delay(5);
  if (busFree(PIN_WIRE1_SDA, PIN_WIRE1_SCL)) {
    Wire1.begin();
    uint8_t id = 0;
    if (motionRead(0x0F, &id, 1) && id == 0x6A) {
      motionWrite(0x10, 0x20);  // 26 readings a second, the slowest that counts steps
      motionWrite(0x19, 0x14);  // turn on its step counter
      motionWorks = true;
    }
  }
  for (;;) {
    uint8_t steps[2];
    if (motionWorks && motionRead(0x4B, steps, 2)) stepsCounted = steps[0] | steps[1] << 8;
    delay(1000);
  }
}

// --------------------------------------------------------------- the rest

Watch watch(board, COURSES, COURSE_COUNT, COURSE_DATA, GROUND_AT, GROUND_DATA);
GpsReader gps;
Screen screen;
bool echoGps = false, showSignal = false;
uint32_t gpsLetters = 0;

struct Button {
  Button(int pin, void (Watch::*press)(uint32_t), bool (*hold)(uint32_t)) : pin(pin), press(press), hold(hold) {}
  int pin;
  void (Watch::*press)(uint32_t);
  bool (*hold)(uint32_t);  // true: call countUp until it is let go
  bool down = false, held = false, repeats = false;
  uint32_t since = 0, repeatedAt = 0;

  bool check(uint32_t now) {  // true when it did something
    bool isDown = digitalRead(pin) == LOW;
    if (isDown != down && now - since >= DEBOUNCE_MS) {
      down = isDown;
      since = now;
      if (down) { held = repeats = false; return false; }
      if (!held) { (watch.*press)(now); return true; }
    } else if (down && !held && now - since >= HOLD_MS) {
      held = true;
      repeats = hold(now);
      repeatedAt = now;
      return true;
    } else if (down && repeats && now - repeatedAt >= 100) {
      repeatedAt = now;
      watch.countUp(now);
      return true;
    }
    return false;
  }
};
Button bottom(BOTTOM, &Watch::pressBottom, [](uint32_t now) { watch.holdBottom(now); return false; });
Button bottomPocket(BOTTOM_POCKET, bottom.press, bottom.hold);
Button top(TOP, &Watch::pressTop, [](uint32_t now) { return watch.holdTop(now); });

// ------------------------------------------------- battery and power saving

bool onUsb() { return NRF_POWER->USBREGSTATUS & POWER_USBREGSTATUS_VBUSDETECT_Msk; }

// The board divides the battery's voltage by about 3 (1 M over 510 k ohms) before the chip reads it.
int batteryMillivolts() {
  uint32_t sum = 0;
  for (int i = 0; i < 16; i++) sum += analogRead(PIN_VBAT);
  return sum * 2400 / 4096 * 1510 / 510 / 16;
}

void checkPower(uint32_t now) {
  static uint32_t checkedAt = 0;
  static bool wasUsb = false;
  bool usb = onUsb();
  if (checkedAt && usb == wasUsb && now - checkedAt < BATTERY_MS) return;
  checkedAt = now;
  wasUsb = usb;
  watch.setPower(batteryPercent(batteryMillivolts()), usb, digitalRead(CHARGING) == LOW, now);
}

// This GPS ignores sleep commands, and nothing on the breadboard can cut its power. So there the chip only
// stops listening to it. In the pocket version its WAKEUP pin sits on D0: low puts it to sleep.
// The finished watch's board has a switch (GPS_OFF) that turns the GPS off for real.
bool listening = true;
void listenToGps(bool on) {
  if (on == listening) return;
  listening = on;
  if (on) pinMode(GPS_WAKE, INPUT_PULLUP);
  else { pinMode(GPS_WAKE, OUTPUT); digitalWrite(GPS_WAKE, LOW); }
  if (on) Serial1.begin(9600);
  else Serial1.end();
  pinMode(PIN_SERIAL1_RX, INPUT_PULLUP);
}

TaskHandle_t loopTask;
void buttonMoved() {
  BaseType_t switchNow = pdFALSE;
  vTaskNotifyGiveFromISR(loopTask, &switchNow);
  portYIELD_FROM_ISR(switchNow);
}

// The chip sleeps between looks. A button wakes it at once.
void rest(uint32_t now) {
  bool busy = lit || buzzUntil || onUsb() || bottom.down || bottomPocket.down || top.down || now - bottom.since < 200 || now - bottomPocket.since < 200 || now - top.since < 200;
  ulTaskNotifyTake(pdTRUE, pdMS_TO_TICKS(busy ? 5 : watch.wantsGps() ? 20 : 250));
}

void setup() {
  pinMode(VBAT_ENABLE, OUTPUT);
  digitalWrite(VBAT_ENABLE, LOW);  // Seeed: high can harm the battery pin while charging
  pinMode(BUZZER, OUTPUT);
  digitalWrite(BUZZER, LOW);
  pinMode(BOTTOM, INPUT_PULLUP);
  pinMode(BOTTOM_POCKET, INPUT_PULLUP);
  pinMode(TOP, INPUT_PULLUP);
  pinMode(GPS_WAKE, INPUT_PULLUP);
  loopTask = xTaskGetCurrentTaskHandle();
  attachInterrupt(BOTTOM, buttonMoved, CHANGE);
  attachInterrupt(BOTTOM_POCKET, buttonMoved, CHANGE);
  attachInterrupt(TOP, buttonMoved, CHANGE);
  pinMode(CHARGING, INPUT_PULLUP);
  analogReference(AR_INTERNAL_2_4);
  analogReadResolution(12);
  Serial.begin(115200);
  Serial1.begin(9600);
  pinMode(PIN_SERIAL1_RX, INPUT_PULLUP);  // quiet until a GPS is wired up
  Wire.begin();
  Wire.setClock(400000);
  oledStart();
  InternalFS.begin();
  static Round left;  // the battery died, or the cable came out, during a round
  if (readRound(NOW_FILE, &left) && left.count) board.finishRound(left);
  File f(InternalFS);
  Point car;
  if (f.open(CAR_FILE, FILE_O_READ)) {
    if (f.read(reinterpret_cast<uint8_t *>(&car), sizeof car) == int(sizeof car)) watch.setCar(car);
    f.close();
  }
  watch.pressBottom(millis());
  vTaskPrioritySet(NULL, TASK_PRIO_NORMAL);  // above the sensor task
  xTaskCreate(sensorTask, "sensors", 512, NULL, TASK_PRIO_LOW, NULL);
}

void loop() {
  uint32_t now = millis();
  static uint32_t drawnAt = 0;
  bool changed = false;
  listenToGps(watch.wantsGps() || showSignal || echoGps);  // a signal test needs it on the whole time
  while (listening && Serial1.available()) {
    char c = Serial1.read();
    gpsLetters++;
    if (echoGps) Serial.write(c);
    if (gps.feed(c)) {
      watch.setFix(gps.fix, now);
      changed = true;
      gps.writeSignal([](const char *text) { if (showSignal) Serial.print(text); });
    }
  }
  changed |= bottom.check(now);
  changed |= bottomPocket.check(now);
  changed |= top.check(now);
  checkPower(now);
  if (!bottom.down && !bottomPocket.down && !top.down) board.keepWhenQuiet(now);
  int steps = stepsCounted;
  if (steps >= 0) { stepsCounted = -1; watch.setSteps(steps, now); }
  watch.tick(now);
  if (buzzUntil && int32_t(now - buzzUntil) >= 0) { digitalWrite(BUZZER, LOW); buzzUntil = 0; }
  if (Serial.available()) {
    char c = Serial.read();
    if (c == 'r') listRounds();
    if (c == 'g') echoGps = !echoGps;
    if (c == 'h') {
      Wire.beginTransmission(OLED);
      bool screenWorks = busFree(SDA, SCL) && Wire.endTransmission() == 0;
      Serial.printf("CONDOR screen %s, motion %s, GPS letters %lu, courses %d, battery %d mV%s\n", screenWorks ? "OK" : "missing",
        motionWorks ? "OK" : "missing", (unsigned long)gpsLetters, COURSE_COUNT,
        batteryMillivolts(), onUsb() ? digitalRead(CHARGING) == LOW ? ", charging" : ", on USB" : "");
    }
    if (c == 's') showSignal = !showSignal;
  }

  bool on = watch.screenOn(now);
  if (on && (changed || !lit || now - drawnAt >= 250)) {
    screen.draw(watch, COURSES, now);
    oledShow(screen);
    drawnAt = now;
  }
  if (on != lit) {
    oledCommand({uint8_t(on ? 0xAF : 0xAE)});
    lit = on;
  }
  rest(now);
}
