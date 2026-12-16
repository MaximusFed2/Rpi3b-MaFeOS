#ifndef MAFE_UI_H
#define MAFE_UI_H

#include "mafe.h"

typedef struct {
  MColor bg, panel, panel2, accent, accent2, text, dim, border, danger, success;
} MTheme;

extern MTheme theme;

void ui_init(void);
void ui_draw(void);
void ui_handle(MEvent *e);
void ui_set_theme(const char *name);
void ui_set_wallpaper(const char *name);
void ui_toast(const char *msg);
void ui_modal(const char *title, const char *body, const char *actions);
void ui_hide_modal(void);

#endif
