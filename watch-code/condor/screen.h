// screen.h - draws the pages into a 64 x 36 picture, the same as the simulator.
#pragma once
#include "core.h"

const int SCREEN_W = 64, SCREEN_H = 36;

class Screen {
 public:
  bool pixels[SCREEN_H][SCREEN_W];
  // Draws whatever the watch should show now. names: the course list.
  void draw(const Watch &watch, const CourseInfo *courses, uint32_t now);

 private:
  struct Style { float w, h, t, gap; };
  static const Style BIG, BIG_4, BIG_5, MEDIUM, ROW, ROW_4;
  void dot(int x, int y);
  void text(const char *s, int x, int y);
  void label(const char *s, float cx, int y);
  float width(const char *s, const Style &style);
  void number(const char *s, float x, int y, const Style &style);
  void numberCenter(const char *s, float cx, int y, const Style &style);
  void bigYards(const char *title, int yards);
  void row(const char *title, const char *value, int y);
  void arrow(float cx, float cy, float size, float angle);
  void message(const char *a, const char *b = nullptr);
  void timer(const Watch &watch, uint32_t now);
  void moon(float phase);
  void battery(const Watch &watch);
  void page(const Watch &watch, uint32_t now);
};
