#include "ui.h"
#include "fb.h"
#include "apps.h"
#include "input.h"
#include "config.h"

#include <stdio.h>
#include <string.h>
#include <time.h>

MTheme theme;
MUi ui;

static int SB = 52, DOCK = 66, SIDE = 280, GAP = 12, PAD = 12, ITEM = 58;
static int W = 0, H = 0;
static int touched_index = -1, touched_zone = 0;
static char toast_msg[160];
static time_t toast_until = 0;
static char modal_title[96], modal_body[256], modal_actions[128];
static int modal_open = 0;
static const char *wallpaper = "standart";

void ui_set_theme(const char *name)
{
  if (!name) name = "standart";
  cfg_set("theme", name);
  cfg_save();
  if (strcmp(name, "light") == 0) {
    theme = (MTheme){ fb_rgb(238,242,248), fb_rgb(255,255,255), fb_rgb(244,247,251),
      fb_rgb(16,137,168), fb_rgb(11,111,137), fb_rgb(23,32,47), fb_rgb(90,106,132),
      fb_rgb(207,217,232), fb_rgb(200,60,60), fb_rgb(40,160,90) };
  } else if (strcmp(name, "draw1") == 0 || strcmp(name, "draw2") == 0) {
    MColor ac = strcmp(name, "draw2") == 0 ? fb_rgb(180,71,47) : fb_rgb(43,111,138);
    theme = (MTheme){ fb_rgb(253,246,227), fb_rgb(255,250,240), fb_rgb(251,237,207),
      ac, fb_rgb(23,63,82), fb_rgb(43,43,43), fb_rgb(107,100,85),
      fb_rgb(216,201,163), fb_rgb(190,60,50), fb_rgb(50,140,80) };
  } else if (strcmp(name, "minimal") == 0) {
    theme = (MTheme){ fb_rgb(11,11,13), fb_rgb(23,23,27), fb_rgb(32,32,39),
      fb_rgb(242,242,242), fb_rgb(154,154,154), fb_rgb(242,242,242), fb_rgb(140,140,140),
      fb_rgb(43,43,49), fb_rgb(255,107,107), fb_rgb(76,217,123) };
  } else if (strcmp(name, "lost_in_space") == 0) {
    theme = (MTheme){ fb_rgb(8,6,24), fb_rgb(18,14,44), fb_rgb(30,22,66),
      fb_rgb(190,150,255), fb_rgb(110,80,200), fb_rgb(235,230,255), fb_rgb(145,135,180),
      fb_rgb(55,42,105), fb_rgb(255,107,107), fb_rgb(120,220,180) };
  } else if (strcmp(name, "efht") == 0) {
    theme = (MTheme){ fb_rgb(14,10,16), fb_rgb(28,18,28), fb_rgb(42,26,38),
      fb_rgb(255,140,120), fb_rgb(190,70,70), fb_rgb(245,235,235), fb_rgb(160,140,145),
      fb_rgb(70,45,55), fb_rgb(255,107,107), fb_rgb(76,217,123) };
  } else {
    theme = (MTheme){ fb_rgb(10,14,23), fb_rgb(20,27,43), fb_rgb(26,36,56),
      fb_rgb(109,213,237), fb_rgb(33,147,176), fb_rgb(230,236,243), fb_rgb(143,155,179),
      fb_rgb(34,48,73), fb_rgb(255,107,107), fb_rgb(76,217,123) };
  }
}

void ui_set_wallpaper(const char *name)
{
  wallpaper = name ? name : "standart";
  cfg_set("wallpaper", wallpaper);
  cfg_save();
}

void ui_toast(const char *msg)
{
  snprintf(toast_msg, sizeof(toast_msg), "%s", msg ? msg : "");
  toast_until = time(NULL) + 3;
}

void ui_modal(const char *title, const char *body, const char *actions)
{
  snprintf(modal_title, sizeof(modal_title), "%s", title ? title : "");
  snprintf(modal_body, sizeof(modal_body), "%s", body ? body : "");
  snprintf(modal_actions, sizeof(modal_actions), "%s", actions ? actions : "OK");
  modal_open = 1;
}

void ui_hide_modal(void) { modal_open = 0; }

void ui_init(void)
{
  W = fb_width(); H = fb_height();
  SB = H >= 560 ? 56 : 48;
  DOCK = H >= 560 ? 68 : 58;
  SIDE = W >= 900 ? 300 : 240;
  ITEM = H >= 560 ? 62 : 54;
  ui.app = 0; ui.sub = 0; ui.focus = 0; ui.scroll = 0;
  ui.overlay = 0; ui.running = 1; ui.need_draw = 1;
  ui_set_theme(cfg_get("theme", "standart"));
  wallpaper = cfg_get("wallpaper", "standart");
}

/* ── Отрисовка ────────────────────────────────────────────── */
static void draw_wallpaper(void)
{
  int i;
  fb_clear(theme.bg);
  if (strcmp(wallpaper, "standart") == 0) {
    fb_fill((MRect){ W - 280, 0, 280, H - DOCK }, fb_rgb(18, 38, 60));
  } else if (strcmp(wallpaper, "lost_in_space") == 0) {
    for (i = 0; i < 40; i++) {
      int x = (i * 173 + 37) % W, y = (i * 89 + 11) % (H - DOCK);
      fb_fill((MRect){ x, y, 2, 2 }, fb_rgb(200, 200, 230));
    }
  } else if (strcmp(wallpaper, "efht") == 0) {
    fb_fill((MRect){ 0, 0, W / 3, H - DOCK }, fb_rgb(28, 14, 20));
    fb_fill((MRect){ W - W / 3, 0, W / 3, H - DOCK }, fb_rgb(12, 28, 22));
  } else if (strcmp(wallpaper, "minimal") == 0) {
    /* чистый фон */
  } else {
    for (i = 0; i < H - DOCK; i += 16)
      fb_fill((MRect){ 0, i, W, 1 }, fb_rgb((uint8_t)(theme.bg.r + 8), (uint8_t)(theme.bg.g + 6), theme.bg.b));
  }
}

static void draw_statusbar(void)
{
  char buf[80];
  time_t t = time(NULL);
  struct tm *tm = localtime(&t);
  fb_fill((MRect){ 0, 0, W, SB }, theme.panel);
  fb_fill((MRect){ 0, SB - 2, W, 2 }, theme.accent);
  fb_text(PAD, 12, "MaFe", 2, theme.accent);
  snprintf(buf, sizeof(buf), "%02d:%02d", tm->tm_hour, tm->tm_min);
  fb_text(PAD + 100, 14, buf, 2, theme.text);
  fb_text(W / 2 - (int)strlen(apps[ui.app].title) * 6, 16, apps[ui.app].title, 2, theme.accent);
  snprintf(buf, sizeof(buf), "TOUCH %d/5", ui.touch_points);
  fb_text(W - 300, 16, buf, 1, theme.dim);
  fb_text(W - 170, 16, "PAD", 1, theme.dim);
  fb_fill((MRect){ W - 60, 10, 40, 32 }, theme.panel2);
  fb_text(W - 50, 16, "=", 2, theme.text);
}

static void draw_side(void)
{
  int i, n = apps[ui.app].count ? apps[ui.app].count() : 0;
  MRect p = { PAD, SB + GAP, SIDE, H - SB - DOCK - GAP * 2 };
  int top = p.y + 34, visible = (p.h - 40) / ITEM;
  fb_fill(p, theme.panel);
  fb_border(p, theme.border, 2);
  fb_text(p.x + 12, p.y + 10, apps[ui.app].title, 1, theme.dim);
  if (ui.focus < ui.scroll) ui.scroll = ui.focus;
  if (ui.focus >= ui.scroll + visible) ui.scroll = ui.focus - visible + 1;
  if (ui.scroll < 0) ui.scroll = 0;
  for (i = 0; i < n - ui.scroll && i < visible; i++) {
    MItem *it = apps[ui.app].at(ui.scroll + i);
    MRect row = { p.x + 8, top + i * ITEM, p.w - 16, ITEM - 6 };
    if (!it) break;
    fb_fill(row, ui.focus == ui.scroll + i ? theme.accent2 : theme.panel2);
    if (ui.focus == ui.scroll + i) fb_border(row, theme.accent, 2);
    fb_text(row.x + 10, row.y + 6, it->icon, 2, theme.accent);
    fb_text(row.x + 48, row.y + 5, it->title, 1, theme.text);
    if (it->subtitle[0]) fb_text(row.x + 48, row.y + 24, it->subtitle, 1, theme.dim);
    if (it->badge == 1) fb_text(row.x + row.w - 56, row.y + 8, "ON", 1, theme.success);
  }
}

static void draw_dock(void)
{
  int i, n = app_count();
  int dw = (W - PAD * 2) / n;
  fb_fill((MRect){ 0, H - DOCK, W, DOCK }, theme.panel);
  fb_fill((MRect){ 0, H - DOCK, W, 2 }, theme.border);
  for (i = 0; i < n; i++) {
    MRect r = { PAD + i * dw + 4, H - DOCK + 8, dw - 8, DOCK - 16 };
    fb_fill(r, ui.app == i ? theme.accent2 : theme.panel2);
    if (ui.app == i) fb_border(r, theme.accent, 2);
    fb_text(r.x + 12, r.y + 14, app_short(i), 1, ui.app == i ? theme.accent : theme.text);
  }
}

static void draw_overlay(void)
{
  int i;
  const char *items[8] = {0};
  int n = 0;
  fb_fill((MRect){ 0, 0, W, H }, fb_rgb(0, 0, 0));
  if (ui.overlay == 1) {
    const char *a[] = { "A  Confirm", "B  Back", "Y  Micro menu",
      "X  Quick actions", "HOME  B.Home", "5 touches  Main menu" };
    for (i = 0; i < 6; i++) items[i] = a[i];
    n = 6;
  } else if (ui.overlay == 2) {
    const char *a[] = { "Main", "Library", "Friends", "Music", "Games",
      "Settings", "Steam", "Turn off", "Theme: Standart", "Theme: Light",
      "Theme: Draw 1", "Theme: Draw 2", "Theme: Minimal", "WP: Lost in Space", "WP: EFHT" };
    for (i = 0; i < 15 && i < 8; i++) items[i] = a[i];
    n = 8;
    fb_text(40, 30, "B.HOME MENU", 3, theme.accent);
    fb_text(40, 90, "Wallpapers / themes in Settings", 1, theme.dim);
  }
  MRect box = { W / 2 - 280, H / 2 - 200, 560, 400 };
  fb_fill(box, theme.panel);
  fb_border(box, theme.accent, 3);
  for (i = 0; i < n; i++) {
    MRect r = { box.x + 16, box.y + 40 + i * 44, box.w - 32, 38 };
    fb_fill(r, ui.focus == i ? theme.accent2 : theme.panel2);
    fb_text(r.x + 12, r.y + 10, items[i], 2, theme.text);
  }
}

static void draw_modal(void)
{
  MRect box = { W / 2 - 320, H / 2 - 140, 640, 280 };
  fb_fill((MRect){ 0, 0, W, H }, fb_rgb(0, 0, 0));
  fb_fill(box, theme.panel);
  fb_border(box, theme.accent, 3);
  fb_text(box.x + 20, box.y + 18, modal_title, 2, theme.accent);
  fb_text(box.x + 20, box.y + 70, modal_body, 1, theme.text);
  fb_text(box.x + 20, box.y + box.h - 50, modal_actions, 2, theme.success);
}

void ui_draw(void)
{
  MRect content;
  if (!W) return;
  draw_wallpaper();
  draw_statusbar();
  draw_side();
  content = (MRect){ PAD + SIDE + GAP, SB + GAP, W - SIDE - GAP * 2 - PAD * 2, H - SB - DOCK - GAP * 2 };
  fb_fill(content, theme.panel);
  fb_border(content, theme.border, 2);
  if (apps[ui.app].draw_detail) apps[ui.app].draw_detail(content);
  draw_dock();
  if (ui.overlay) draw_overlay();
  if (modal_open) draw_modal();
  if (toast_msg[0] && time(NULL) < toast_until) {
    int tw = fb_text_width(toast_msg, 1) + 24;
    MRect t = { W - tw - 16, H - DOCK - 44, tw, 34 };
    fb_fill(t, theme.panel2);
    fb_border(t, theme.accent, 2);
    fb_text(t.x + 12, t.y + 9, toast_msg, 1, theme.text);
  }
  /* точки касаний */
  {
    int i;
    for (i = 0; i < MAFE_MAX_TOUCH; i++) {
      if (touches[i].down)
        fb_fill((MRect){ touches[i].x - 8, touches[i].y - 8, 16, 16 }, theme.accent);
    }
  }
  fb_present();
}

/* ── Ввод ─────────────────────────────────────────────────── */
static void activate_overlay(int idx)
{
  if (ui.overlay == 1) {
    if (idx == 0) { MItem it = {0}; if (apps[ui.app].activate) apps[ui.app].activate(&it); }
    else if (idx == 1) ui.overlay = 0;
    else if (idx == 4) ui.overlay = 2;
    else if (idx == 5) app_switch(0);
  } else {
    const int map[] = { 0, 1, 2, 3, 4, 6, -1 };
    if (idx >= 0 && idx < 6) app_switch(map[idx]);
    if (idx == 6) ui_modal("Turn off", "Use poweroff / reboot in terminal", "B = close");
  }
  ui.overlay = 0;
  ui.focus = 0;
  ui.need_draw = 1;
}

static void activate_current(void)
{
  MItem *it;
  if (modal_open) { ui_hide_modal(); return; }
  if (ui.overlay) { activate_overlay(ui.focus); return; }
  if (!apps[ui.app].count || !apps[ui.app].at) return;
  it = apps[ui.app].at(ui.focus);
  if (it && apps[ui.app].activate) apps[ui.app].activate(it);
  ui.need_draw = 1;
}

static void move_focus(int d)
{
  int n = ui.overlay ? (ui.overlay == 1 ? 6 : 8) : (apps[ui.app].count ? apps[ui.app].count() : 0);
  if (n <= 0) return;
  ui.focus = mafe_clamp(ui.focus + d, 0, n - 1);
  ui.need_draw = 1;
}

void ui_handle(MEvent *e)
{
  int n, i;
  if (e->type == EV_TOUCH_DOWN) {
    touched_zone = 0; touched_index = -1;
    if (modal_open) { touched_zone = 4; return; }
    if (ui.overlay) {
      MRect box = { W / 2 - 280, H / 2 - 200, 560, 400 };
      if (e->x >= box.x && e->x < box.x + box.w && e->y >= box.y + 40 && e->y < box.y + box.h) {
        touched_zone = 3;
        touched_index = (e->y - box.y - 40) / 44;
        ui.focus = mafe_clamp(touched_index, 0, ui.overlay == 1 ? 5 : 7);
        ui.need_draw = 1;
      }
      return;
    }
    if (e->y < SB) { if (e->x > W - 80) { ui.overlay = 2; ui.focus = 0; ui.need_draw = 1; } return; }
    if (e->y >= H - DOCK) {
      n = app_count();
      i = (e->x - PAD) / ((W - PAD * 2) / n);
      if (i >= 0 && i < n) app_switch(i);
      return;
    }
    if (e->x < PAD + SIDE) {
      touched_zone = 1;
      i = (e->y - (SB + GAP) - 34) / ITEM + ui.scroll;
      n = apps[ui.app].count ? apps[ui.app].count() : 0;
      if (i >= 0 && i < n) { touched_index = i; ui.focus = i; ui.need_draw = 1; }
      return;
    }
    touched_zone = 2;   /* содержание — приложение решит само */
  }

  if (e->type == EV_TOUCH_UP) {
    if (touched_zone == 1 && touched_index >= 0 && ui.focus == touched_index) activate_current();
    else if (touched_zone == 3) activate_overlay(ui.focus);
    else if (touched_zone == 4) ui_hide_modal();
    else if (touched_zone == 2 && apps[ui.app].event) apps[ui.app].event(e);
    touched_zone = 0; touched_index = -1;
    return;
  }

  if (e->type == EV_TOUCH_MOVE) return;

  /* Сначала приложение, потом общая навигация */
  if (apps[ui.app].event && apps[ui.app].event(e)) { ui.need_draw = 1; return; }

  switch (e->type) {
    case EV_BTN_UP: move_focus(-1); break;
    case EV_BTN_DOWN: move_focus(1); break;
    case EV_BTN_A: activate_current(); break;
    case EV_BTN_B:
      if (modal_open) ui_hide_modal();
      else if (ui.overlay) ui.overlay = 0;
      else if (ui.app != 0) app_switch(0);
      ui.need_draw = 1;
      break;
    case EV_BTN_X:
      if (ui.overlay) ui.overlay = 0;
      else { ui.overlay = 1; ui.focus = 0; }
      ui.need_draw = 1;
      break;
    case EV_BTN_Y:
      ui.overlay = ui.overlay ? 0 : 1; ui.focus = 0; ui.need_draw = 1;
      break;
    case EV_BTN_HOME:
      ui.overlay = ui.overlay == 2 ? 0 : 2; ui.focus = 0; ui.need_draw = 1;
      break;
    case EV_GESTURE_2_BACK:
      if (ui.overlay) ui.overlay = 0; else if (ui.app != 0) app_switch(0);
      ui.need_draw = 1;
      break;
    case EV_GESTURE_3_HOME: ui.overlay = 2; ui.focus = 0; ui.need_draw = 1; break;
    case EV_GESTURE_4_MICRO: ui.overlay = 1; ui.focus = 0; ui.need_draw = 1; break;
    case EV_GESTURE_5_MAIN: app_switch(0); ui.overlay = 0; ui.need_draw = 1; break;
    case EV_QUIT: ui.running = 0; break;
    default: break;
  }
}
