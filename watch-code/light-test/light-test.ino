// light-test.ino - only blinks the XIAO's own light: red, green, blue, one second each.
// Uses no sensors. If this works and board-test stays dark, the problem is in board-test or a sensor.
#include <Adafruit_TinyUSB.h>

const int LEDS[] = {LED_RED, LED_GREEN, LED_BLUE};

void setup() {
  for (int led : LEDS) { pinMode(led, OUTPUT); digitalWrite(led, HIGH); }  // high is off
  Serial.begin(115200);
}

void loop() {
  for (int led : LEDS) {
    digitalWrite(led, LOW);
    delay(1000);
    digitalWrite(led, HIGH);
  }
}
