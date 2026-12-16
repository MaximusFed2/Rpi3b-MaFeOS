/* MaFe OS — общие типы и объявления */
#ifndef MAFE_H
#define MAFE_H

#include <stdint.h>
#include <stddef.h>

#define MAFE_VERSION "1.0"

/* ── Цвет / геометрия ─────────────────────────────────────── */
typedef struct { uint8_t r, g, b; } MColor;
typedef struct { int x, y, w, h; } MRect;

/* ── События ввода ────────────────────────────────────────── */
typedef enum {
  EV_NONE = 0,
  EV_TOUCH_DOWN, EV_TOUCH_UP, EV_TOUCH_MOVE,
  EV_BTN_A, EV_BTN_B, EV_BTN_X, EV_BTN_Y, EV_BTN_HOME,
  EV_BTN_UP, EV_BTN_DOWN, EV_BTN_LEFT, EV_BTN_RIGHT,
  EV_BTN_L1, EV_BTN_R1,
  EV_KEY_ESC, EV_KEY_F1, EV_KEY_F2,
  EV_GESTURE_2_BACK, EV_GESTURE_3_HOME,
  EV_GESTURE_4_MICRO, EV_GESTURE_5_MAIN,
  EV_QUIT
} MEventType;

typedef struct {
  MEventType type;
  int slot;            /* слот касания 0..4 */
  int x, y;            /* координаты касания */
} MEvent;

/* ── Пункт меню ───────────────────────────────────────────── */
typedef struct {
  char id[64];
  char title[64];
  char subtitle[96];
  char icon[12];       /* ASCII-иконка (1–2 символа) */
  int  badge;          /* 0 — нет, 1 — «online», 2 — число */
  int  value;
} MItem;

/* ── Приложение ───────────────────────────────────────────── */
typedef struct MApp {
  int id;
  const char *title;
  int  (*count)(void);
  MItem* (*at)(int);
  void (*activate)(MItem *item);
  void (*draw_detail)(MRect area);   /* правая панель */
  void (*enter)(int sub);
  void (*leave)(void);
  int  (*event)(MEvent *e);          /* 1 — событие обработано */
} MApp;

/* ── Глобальное состояние UI ──────────────────────────────── */
typedef struct {
  int app;             /* индекс в таблице приложений */
  int sub;             /* подэкран приложения */
  int focus;           /* выбранный пункт */
  int scroll;          /* прокрутка списка */
  int overlay;         /* 0 — нет, 1 — микро, 2 — B.Home */
  int running;
  int need_draw;
  int value;           /* контекстное значение приложения (например, трек) */
  int touch_points;    /* активные касания */
  int last_touch_count;
} MUi;

extern MUi ui;

/* ── Конфигурация ─────────────────────────────────────────── */
const char *cfg_get(const char *key, const char *def);
void cfg_set(const char *key, const char *val);
void cfg_set_int(const char *key, int val);
int  cfg_get_int(const char *key, int def);
void cfg_load(void);
void cfg_save(void);
void cfg_list_set(const char *key, const char *id, int add);
int  cfg_list_has(const char *key, const char *id);
void cfg_list_remove(const char *key, const char *id);

/* ── Утилиты ──────────────────────────────────────────────── */
void  mafe_log(const char *fmt, ...);
int   mafe_clamp(int v, int lo, int hi);
void  mafe_sleep_ms(int ms);

#endif /* MAFE_H */
